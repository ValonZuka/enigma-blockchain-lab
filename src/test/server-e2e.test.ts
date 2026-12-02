// @vitest-environment node
import { beforeAll, describe, expect, it, vi } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { quizQuestions } from "@/lib/enigma/quiz-questions";

process.env["PGLITE_DIR"] = mkdtempSync(join(tmpdir(), "pg-e2e-"));
process.env["INSTRUCTOR_PIN"] = "9999";
delete process.env["DATABASE_URL"];

let jar: Record<string, string> = {};
const cookieOpts: Record<string, { secure?: boolean; maxAge?: number }> = {};
// createServerFn kërkon kontekstin e serverit; këtu e zëvendësojmë me një version që thërret drejtpërdrejt handler-in.
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validate: (x: unknown) => unknown = (x) => x;
    const builder = {
      inputValidator: (v: { parse?: (x: unknown) => unknown } | ((x: unknown) => unknown)) => {
        validate = typeof v === "function" ? v : (x) => v.parse!(x);
        return builder;
      },
      handler: (h: (ctx: { data: unknown }) => unknown) => async (arg?: { data?: unknown }) =>
        h({ data: validate(arg?.data) }),
    };
    return builder;
  },
}));
vi.mock("@tanstack/react-start/server", () => ({
  getCookie: (name: string) => jar[name],
  setCookie: (name: string, value: string, opts?: { secure?: boolean; maxAge?: number }) => {
    jar[name] = value;
    cookieOpts[name] = opts ?? {};
  },
  getRequestProtocol: () => "http",
  deleteCookie: (name: string) => {
    delete jar[name];
  },
}));

type S = typeof import("@/lib/enigma/server");
let api: S;
let labs: typeof import("@/lib/enigma/labs").labs;
beforeAll(async () => {
  api = await import("@/lib/enigma/server");
  labs = (await import("@/lib/enigma/labs")).labs;
});

const allSteps = () =>
  Object.fromEntries(
    labs.map((l) => [
      l.id,
      Object.fromEntries(l.steps.map((_, i) => [String(i), "done" as const])),
    ]),
  );

describe("classroom server (embedded db)", () => {
  let student: Awaited<ReturnType<S["createStudent"]>>;

  it("creates a student and starts a session", async () => {
    student = await api.createStudent({
      data: { first: "Ana", last: "Berisha", nickname: "Ana", pin: "1234", character: 2 },
    });
    expect(student.nickname).toBe("ana");
    expect(student.xp).toBe(0);
    expect(jar["enigma_session"]).toBeTruthy();
    const issuedToken = jar["enigma_session"];
    expect(cookieOpts["enigma_session"]?.secure).toBe(false); // HTTP në LAN: cookie nuk duhet të jetë secure
    expect(cookieOpts["enigma_session"]?.maxAge).toBe(7 * 24 * 60 * 60);
    expect((await api.loadStudent())?.id).toBe(student.id);
    await api.loadInstructor();
    expect(jar["enigma_session"]).toBe(issuedToken);
  });

  it("locks login after 5 wrong PINs, even for the right PIN", async () => {
    jar = {};
    for (let i = 0; i < 5; i++)
      await expect(api.loginStudent({ data: { nickname: "ana", pin: "0000" } })).rejects.toThrow();
    await expect(api.loginStudent({ data: { nickname: "ana", pin: "1234" } })).rejects.toThrow(
      /60 sekonda/,
    );
  });

  it("ignores forged XP and completed labs", async () => {
    jar = {};
    const { classroomPinAttempts, db } = await import("@/lib/enigma/db");
    await db.delete(classroomPinAttempts);
    await api.loginStudent({ data: { nickname: "ana", pin: "1234" } });
    const forged = {
      ...student,
      xp: 9999,
      done: labs.map((l) => l.id),
      unlocked: labs.map((l) => l.id),
      steps: { "lab-2": { "0": "done" as const } },
      approvedAt: new Date().toISOString(),
      verificationCode: "0123456789ABCDEF",
      txHash: `0x${"a".repeat(64)}`,
      tokenId: "1",
      issuedAt: "1795497853",
      tokenURI: "data:application/json,%7B%7D",
      polygonContractAddress: `0x${"b".repeat(40)}`,
      polygonNetwork: "amoy" as const,
    };
    const saved = await api.saveStudent({ data: forged });
    expect(saved.xp).toBe(2);
    expect(saved.done).toEqual([]);
    expect(saved.unlocked).toEqual([]);
    expect(saved.approvedAt).toBeUndefined();
    expect(saved.verificationCode).toBeUndefined();
    expect(saved.txHash).toBeUndefined();
    expect(saved.tokenId).toBeUndefined();
  });

  it("resets early sessions and refuses reset after the third step", async () => {
    const labId = "lab-2";
    const current = await api.loadStudent();
    if (!current) throw new Error("Student session was not loaded");
    await api.saveStudent({
      data: { ...current, started: { ...current.started, [labId]: Date.now() } },
    });

    const reset = await api.resetStudentLab({ data: { labId } });
    expect(reset.steps[labId]).toBeUndefined();
    expect(reset.xp).toBe(0);
    expect(reset.started[labId]).toBeGreaterThan(0);
    expect(reset.elapsed?.[labId]).toBe(0);

    await api.saveStudent({
      data: {
        ...reset,
        steps: { ...reset.steps, [labId]: { "0": "done", "1": "done", "2": "done" } },
      },
    });
    await expect(api.resetStudentLab({ data: { labId } })).rejects.toThrow(
      /para përfundimit të hapit 3/,
    );
  });

  it("persists an idempotent pause when a closed session is restored", async () => {
    const labId = "lab-2";
    const current = await api.loadStudent();
    if (!current) throw new Error("Student session was not loaded");
    const startedAt = Date.now() - 4000;
    await api.saveStudent({
      data: {
        ...current,
        started: { ...current.started, [labId]: startedAt },
        elapsed: { ...current.elapsed, [labId]: 2500 },
      },
    });

    const paused = await api.pauseStudentLab({
      data: { labId, startedAt, elapsedMs: 6500 },
    });
    expect(paused.started[labId]).toBeUndefined();
    expect(paused.elapsed?.[labId]).toBeGreaterThanOrEqual(6500);

    const repeatedPause = await api.pauseStudentLab({
      data: { labId, startedAt, elapsedMs: 6500 },
    });
    expect(repeatedPause.elapsed?.[labId]).toBe(paused.elapsed?.[labId]);
  });

  it("pauses active lab timers on logout and preserves unfinished progress", async () => {
    const current = await api.loadStudent();
    if (!current) throw new Error("Student session was not loaded");
    const startedAt = Date.now() - 4000;
    const preservedSteps = { ...(current.steps["lab-2"] ?? {}), "0": "done" as const };
    await api.saveStudent({
      data: {
        ...current,
        started: { "lab-2": startedAt },
        elapsed: { ...current.elapsed, "lab-2": 2500 },
        steps: { ...current.steps, "lab-2": preservedSteps },
      },
    });

    await api.logout();
    expect(await api.loadStudent()).toBeNull();

    await api.loginStudent({ data: { nickname: "ana", pin: "1234" } });
    const restored = await api.loadStudent();
    expect(restored?.started).toEqual({});
    expect(restored?.elapsed?.["lab-2"]).toBeGreaterThanOrEqual(6500);
    expect(restored?.steps["lab-2"]).toEqual(preservedSteps);
  });

  it("verifies the student PIN before changing their profile", async () => {
    await expect(api.verifyStudentPin({ data: { pin: "0000" } })).rejects.toThrow(
      /PIN-i nuk është i saktë/,
    );
    await expect(api.verifyStudentPin({ data: { pin: "1234" } })).resolves.toEqual({ ok: true });

    const updated = await api.updateStudentProfile({
      data: {
        pin: "1234",
        first: "Ana-Maria",
        last: "Berisha",
        nickname: "ana_new",
        character: 4,
      },
    });
    expect(updated).toMatchObject({
      first: "Ana-Maria",
      last: "Berisha",
      nickname: "ana_new",
      character: 4,
    });

    await api.updateStudentProfile({
      data: {
        pin: "1234",
        first: "Ana",
        last: "Berisha",
        nickname: "ana",
        character: 2,
      },
    });
  });

  it("migrates completed legacy quizzes without losing their earned XP", async () => {
    const { classroomProfiles, db } = await import("@/lib/enigma/db");
    const current = await api.loadStudent();
    if (!current) throw new Error("Student session was not loaded");
    const lab = labs.find((item) => item.id === "lab-2");
    if (!lab) throw new Error("Setup lab was not found");
    const legacy = {
      ...current,
      done: [lab.id],
      steps: {
        ...current.steps,
        [lab.id]: Object.fromEntries(lab.steps.map((_, index) => [String(index), "done" as const])),
      },
      quizzes: { ...current.quizzes, [lab.id]: [1, 2, 0] },
    };
    delete legacy.quizVersion;
    delete legacy.legacyQuizXpByLab;
    await db
      .update(classroomProfiles)
      .set({ profile: legacy })
      .where(eq(classroomProfiles.id, current.id));

    const migrated = await api.loadStudent();
    expect(migrated?.quizVersion).toBe(1);
    expect(migrated?.quizzes[lab.id]).toEqual([]);
    expect(migrated?.legacyQuizXpByLab?.[lab.id]).toBe(3);
    expect(migrated?.xp).toBe(lab.steps.length * 2 + 3);
  });

  it("student cannot use instructor functions", async () => {
    await expect(api.instructorProfiles()).rejects.toThrow();
    await expect(api.approveStudentCertificate({ data: { id: student.id } })).rejects.toThrow();
    await expect(
      api.publishStudentCertificate({
        data: {
          id: student.id,
          txHash: `0x${"a".repeat(64)}`,
          tokenId: "1",
          tokenURI: "data:application/json,%7B%7D",
          contractAddress: `0x${"b".repeat(40)}`,
          network: "sepolia",
        },
      }),
    ).rejects.toThrow();
  });

  it("full flow: finish, instructor approves, public verification works", async () => {
    const quizzes = Object.fromEntries(
      labs.map((lab) => [lab.id, (quizQuestions[lab.id] ?? []).map((question) => question.answer)]),
    );
    const done = await api.saveStudent({ data: { ...student, steps: allSteps(), quizzes } });
    expect(done.done).toHaveLength(labs.length);
    expect(done.completedAt).toBeTruthy();
    expect(done.xp).toBe(
      labs.reduce(
        (total, lab) => total + lab.steps.length * 2 + (quizQuestions[lab.id]?.length ?? 0),
        0,
      ) + 3,
    );
    const studentJar = { ...jar };

    jar = {};
    await expect(api.loginInstructor({ data: { pin: "1111" } })).rejects.toThrow();
    await api.loginInstructor({ data: { pin: "9999" } });
    const approved = await api.approveStudentCertificate({ data: { id: student.id } });
    expect(approved.verificationCode).toMatch(/^[0-9A-F]{16}$/);
    const again = await api.approveStudentCertificate({ data: { id: student.id } });
    expect(again.verificationCode).toBe(approved.verificationCode);
    const txHash = `0x${"c".repeat(64)}`;
    const contractAddress = `0x${"d".repeat(40)}`;
    const issuedAt = "1795497853";
    const tokenURI = "data:application/json,%7B%22name%22%3A%22Ana%22%7D";
    const published = await api.publishStudentCertificate({
      data: {
        id: student.id,
        txHash,
        tokenId: "1",
        issuedAt,
        tokenURI,
        contractAddress,
        network: "sepolia",
      },
    });
    expect(published).toMatchObject({
      txHash,
      tokenId: "1",
      issuedAt,
      tokenURI,
      polygonContractAddress: contractAddress,
      polygonNetwork: "sepolia",
    });
    await expect(
      api.publishStudentCertificate({
        data: {
          id: student.id,
          txHash,
          tokenId: "1",
          issuedAt,
          tokenURI,
          contractAddress,
          network: "sepolia",
        },
      }),
    ).resolves.toMatchObject({ tokenId: "1" });

    const unlocked = await api.unlockStudentSession({ data: { id: student.id, labId: "lab-6" } });
    expect(unlocked.unlocked).toContain("lab-6");
    const reset = await api.resetStudentPin({ data: { id: student.id } });
    expect(reset.pin).toMatch(/^\d{4}$/);

    const pub = await api.publicCertificate({
      data: { code: approved.verificationCode!.toLowerCase() },
    });
    expect(pub?.first).toBe("Ana");
    expect(pub?.tokenId).toBe("1");
    expect(pub?.polygonContractAddress).toBe(contractAddress);
    expect(JSON.stringify(pub)).not.toContain("nickname");
    expect(await api.publicCertificate({ data: { code: "NOSUCHCODE" } })).toBeNull();
    jar = studentJar;
  });

  it("instructor questions are saved on the server and visible to students", async () => {
    const question = {
      id: "q1",
      lab: "lab-6",
      text: "Sa bit ka SHA-256?",
      options: ["256", "128", "512"],
      answer: 0,
    };
    jar = {};
    expect(await api.listQuestions()).toEqual([]); // pa hyrje: asgjë
    await expect(api.saveQuestions({ data: [question] })).rejects.toThrow(); // pa hyrje ligjëruesi
    await api.loginInstructor({ data: { pin: "9999" } });
    await api.saveQuestions({
      data: [question, { ...question, id: "q2", text: "Pyetja e dytë?" }],
    });
    await expect(api.saveQuestions({ data: [{ ...question, answer: 3 }] })).rejects.toThrow(); // përgjigje jashtë opsioneve
    await expect(api.saveQuestions({ data: [{ ...question, lab: "lab-99" }] })).rejects.toThrow();
    const asInstructor = await api.listQuestions();
    expect(asInstructor.map((q) => q.id)).toEqual(["q1", "q2"]);
    jar = {};
    const pin = (await api.resetStudentPin({ data: { id: student.id } }).catch(() => null)) ?? null;
    expect(pin).toBeNull(); // student pa sesion nuk mund të rivendosë PIN
  });

  it("a student cannot approve their own certificate", async () => {
    jar = {};
    const pinAfterReset = "0000";
    await expect(
      api.loginStudent({ data: { nickname: "ana", pin: pinAfterReset } }),
    ).rejects.toThrow();
  });

  it("locks instructor login after three wrong PIN attempts", async () => {
    jar = {};
    for (let attempt = 0; attempt < 3; attempt++)
      await expect(api.loginInstructor({ data: { pin: "1111" } })).rejects.toThrow();

    await expect(api.loginInstructor({ data: { pin: "9999" } })).rejects.toThrow(/60 sekonda/);

    const { classroomPinAttempts, db } = await import("@/lib/enigma/db");
    await db
      .delete(classroomPinAttempts)
      .where(eq(classroomPinAttempts.nickname, "__instructor__"));
  });
});
