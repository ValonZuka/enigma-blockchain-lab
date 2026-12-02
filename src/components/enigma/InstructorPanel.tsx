import { useState } from "react";
import { Check, Download, KeyRound, Plus, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLab, skippedCount, type Question } from "@/lib/enigma/store";
import { labs } from "@/lib/enigma/labs";
import {
  approveStudentCertificate,
  exportClassroomBackup,
  publishStudentCertificate,
  resetStudentPin,
  unlockStudentSession,
} from "@/lib/enigma/server";
import {
  DEFAULT_CERTIFICATE_CONTRACT_ADDRESS,
  DEFAULT_CERTIFICATE_NETWORK,
  issueCertificateOnPolygon,
  polygonNetworkInfo,
  polygonTransactionUrl,
  type PolygonNetwork,
} from "@/lib/enigma/polygon";
import {
  certificateMetadataUri,
  certificateVerificationUrl,
} from "@/lib/enigma/certificate-metadata";

type PendingPublication = {
  txHash: string;
  tokenId: string;
  issuedAt: string;
  tokenURI: string;
  contractAddress: string;
  network: PolygonNetwork;
};

function isPendingPublication(value: unknown): value is PendingPublication {
  if (!value || typeof value !== "object") return false;
  const pending = value as Record<string, unknown>;
  return (
    typeof pending["txHash"] === "string" &&
    /^0x[a-fA-F0-9]{64}$/.test(pending["txHash"]) &&
    typeof pending["tokenId"] === "string" &&
    /^\d{1,78}$/.test(pending["tokenId"]) &&
    typeof pending["issuedAt"] === "string" &&
    /^\d{1,20}$/.test(pending["issuedAt"]) &&
    typeof pending["tokenURI"] === "string" &&
    typeof pending["contractAddress"] === "string" &&
    /^0x[a-fA-F0-9]{40}$/.test(pending["contractAddress"]) &&
    (pending["network"] === "sepolia" ||
      pending["network"] === "amoy" ||
      pending["network"] === "polygon")
  );
}
export function InstructorPanel() {
  const { data, update, updateProfile } = useLab();
  const [sessions, setSessions] = useState<Record<string, string>>({});
  const [lab, setLab] = useState(labs[0]?.id ?? "");
  const [questionText, setQuestionText] = useState("");
  const [answers, setAnswers] = useState(["", ""]);
  const [notice, setNotice] = useState("");
  const [contractAddresses, setContractAddresses] = useState<Partial<Record<PolygonNetwork, string>>>({
    sepolia: DEFAULT_CERTIFICATE_CONTRACT_ADDRESS,
  });
  const [studentWallets, setStudentWallets] = useState<Record<string, string>>({});
  const [network, setNetwork] = useState<PolygonNetwork>(DEFAULT_CERTIFICATE_NETWORK);
  const [anchoringId, setAnchoringId] = useState("");
  const [pendingPublications, setPendingPublications] = useState<
    Record<string, PendingPublication>
  >({});
  const contractAddress = contractAddresses[network] ?? "";

  if (data.role !== "instructor") {
    return (
      <section className="tool-card">
        <h2>Paneli i ligjëruesit</h2>
        <p>Ky panel është i disponueshëm vetëm për ligjëruesit.</p>
      </section>
    );
  }

  async function openSession(studentId: string) {
    const labId = sessions[studentId] ?? labs[0]?.id;
    if (!labId) return;
    try {
      const updated = await unlockStudentSession({ data: { id: studentId, labId } });
      updateProfile(() => updated, studentId);
      const student = data.profiles.find((p) => p.id === studentId);
      setNotice(
        `Seanca ${labs.find((item) => item.id === labId)?.s ?? ""} u hap për ${student?.first ?? "studentin"}.`,
      );
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : "Seanca nuk mund të hapej.");
    }
  }

  async function resetPin(id: string) {
    try {
      const { pin } = await resetStudentPin({ data: { id } });
      const student = data.profiles.find((p) => p.id === id);
      setNotice(`PIN-i i ri për ${student?.first ?? "studentin"}: ${pin}`);
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : "PIN-i nuk mund të rivendosej.");
    }
  }

  async function approveAndPublish(studentId: string) {
    const student = data.profiles.find((profile) => profile.id === studentId);
    if (!student) return;
    setAnchoringId(studentId);
    try {
      let approved = student;
      if (!approved.approvedAt || !approved.verificationCode || !approved.completedAt) {
        approved = await approveStudentCertificate({ data: { id: studentId } });
        updateProfile(() => approved, studentId);
      }
      if (!approved.verificationCode || !approved.completedAt)
        throw new Error("Certifikata nuk ka kod unik ose datë përfundimi.");
      if (!labs.every((item) => approved.done.includes(item.id)))
        throw new Error("Studenti duhet t’i përfundojë të gjithë laboratorët.");

      let publication = pendingPublications[studentId];
      const pendingKey = `enigma-pending-certificate:${studentId}`;
      if (!publication) {
        const stored = sessionStorage.getItem(pendingKey);
        if (stored) {
          const parsed: unknown = JSON.parse(stored);
          if (!isPendingPublication(parsed))
            throw new Error("Publikimi në pritje është i dëmtuar; kontakto administratorin.");
          publication = parsed;
          setPendingPublications((current) => ({ ...current, [studentId]: parsed }));
        }
      }
      if (!publication) {
        const studentWallet = studentWallets[studentId]?.trim() ?? "";
        if (!studentWallet) throw new Error("Shkruaj adresën e wallet-it Polygon të studentit.");
        if (!contractAddress.trim())
          throw new Error("Shkruaj adresën e kontratës EnigmaCertificate.");
        const verificationUrl = certificateVerificationUrl({
          baseUrl: window.location.origin,
          verificationCode: approved.verificationCode,
          network,
          contractAddress: contractAddress.trim(),
        });
        const tokenURI = certificateMetadataUri({
          studentName: `${approved.first} ${approved.last}`,
          program: "Blockchain Fundamentals",
          verificationCode: approved.verificationCode,
          network,
          contractAddress: contractAddress.trim(),
          verificationUrl,
        });
        const issued = await issueCertificateOnPolygon({
          network,
          contractAddress: contractAddress.trim(),
          studentWallet,
          studentName: `${approved.first} ${approved.last}`,
          program: "Blockchain Fundamentals",
          verificationCode: approved.verificationCode,
          tokenURI,
        });
        publication = {
          ...issued,
          tokenURI,
          contractAddress: contractAddress.trim(),
          network,
        };
        setPendingPublications((current) => ({ ...current, [studentId]: publication }));
        try {
          sessionStorage.setItem(pendingKey, JSON.stringify(publication));
        } catch {
          setNotice("Publikimi u krye; ruajtja lokale dështoi, po ruhet rezultati në server.");
        }
      }
      const updated = await publishStudentCertificate({
        data: {
          id: studentId,
          ...publication,
        },
      });
      updateProfile(() => updated, studentId);
      setPendingPublications((current) => {
        const next = { ...current };
        delete next[studentId];
        return next;
      });
      try {
        sessionStorage.removeItem(pendingKey);
      } catch {
        setNotice("Publikimi u ruajt në server, por kopja lokale nuk mund të fshihej.");
      }
      setNotice(
        `Certifikata e ${approved.first} u publikua në ${polygonNetworkInfo(publication.network).name} · token #${updated.tokenId}.`,
      );
    } catch (cause) {
      setNotice(
        cause instanceof Error
          ? cause.message
          : "Publikimi i certifikatës nuk mund të përfundohej.",
      );
    } finally {
      setAnchoringId("");
    }
  }

  async function exportBackup() {
    try {
      const backup = await exportClassroomBackup();
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `enigma-classroom-backup-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setNotice("Kopja rezervë u shkarkua.");
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : "Kopja rezervë nuk mund të eksportohej.");
    }
  }

  function addQuestion() {
    const text = questionText.trim();
    const options = answers.map((answer) => answer.trim()).filter(Boolean);
    if (!text || options.length < 2 || options.length > 4 || !lab) return;
    const question: Question = { id: crypto.randomUUID(), lab, text, options, answer: 0 };
    update((d) => ({ ...d, questions: [...d.questions, question] }));
    setQuestionText("");
    setAnswers(["", ""]);
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">MENAXHIMI I KURSIT</span>
          <h1>Paneli i ligjëruesit</h1>
          <p>Mbështet studentët, hap seanca dhe menaxho pyetjet e kuizeve.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="cohort">
            <Users /> {data.profiles.length} studentë
          </div>
          <Button variant="outline" size="sm" onClick={() => void exportBackup()}>
            <Download data-icon="inline-start" /> Eksporto JSON
          </Button>
        </div>
      </div>
      {notice && (
        <p className="instructor-notice" role="status">
          {notice}
        </p>
      )}
      <section className="tool-card instructor-students">
        <div className="section-heading">
          <div>
            <h2>
              <Users />
              Studentët
            </h2>
            <p>Progresi, hapat e kaluar dhe miratimet e certifikatave.</p>
          </div>
        </div>
        <div className="question-editor">
          <label htmlFor="polygon-network">Rrjeti i kontratës</label>
          <select
            id="polygon-network"
            value={network}
            onChange={(event) => setNetwork(event.target.value as PolygonNetwork)}
          >
            <option value="sepolia">Ethereum Sepolia · Testnet</option>
            <option value="amoy">Polygon Amoy · Testnet</option>
            <option value="polygon">Polygon · Mainnet</option>
          </select>
          <label htmlFor="polygon-contract-address">
            Adresa e kontratës{" "}
            {network === "sepolia" ? "EnigmaAcademyCertificate" : "EnigmaCertificate"} ·{" "}
            {polygonNetworkInfo(network).name}
          </label>
          <input
            id="polygon-contract-address"
            value={contractAddress}
            onChange={(event) =>
              setContractAddresses((current) => ({
                ...current,
                [network]: event.target.value.trim(),
              }))
            }
            placeholder="0x…"
            inputMode="text"
            autoComplete="off"
          />
          <p className="notice">
            Wallet-i i MetaMask duhet të jetë pronari i kontratës. Studentët duhet të kenë wallet në
            rrjetin e zgjedhur; vizitorët verifikojnë certifikatën pa MetaMask.
          </p>
        </div>
        <div className="instructor-table-wrap">
          <table className="instructor-table">
            <thead>
              <tr>
                <th>Studenti</th>
                <th>XP</th>
                <th>Laboratorë</th>
                <th>Hapa të kaluar</th>
                <th>Seanca</th>
                <th>Veprimet</th>
              </tr>
            </thead>
            <tbody>
              {data.profiles.map((student) => (
                <tr key={student.id}>
                  <td>
                    <strong>
                      {student.first} {student.last}
                    </strong>
                    <small>@{student.nickname}</small>
                  </td>
                  <td>{student.xp} XP</td>
                  <td>
                    {student.done.length}/{labs.length}
                  </td>
                  <td>
                    <span className="skipped-count">{skippedCount(student)}</span>
                  </td>
                  <td>
                    <div className="instructor-session-row">
                      <label className="sr-only" htmlFor={`session-${student.id}`}>
                        Seanca për {student.first} {student.last}
                      </label>
                      <select
                        id={`session-${student.id}`}
                        value={sessions[student.id] ?? labs[0]?.id ?? ""}
                        onChange={(event) =>
                          setSessions((current) => ({
                            ...current,
                            [student.id]: event.target.value,
                          }))
                        }
                      >
                        {labs.map((item) => (
                          <option key={item.id} value={item.id}>
                            Seanca {item.s} · {item.t}
                          </option>
                        ))}
                      </select>
                      <Button size="sm" onClick={() => openSession(student.id)}>
                        Hap seancën
                      </Button>
                    </div>
                  </td>
                  <td>
                    <div className="instructor-actions">
                      <Button size="sm" variant="outline" onClick={() => resetPin(student.id)}>
                        <KeyRound />
                        Reset PIN
                      </Button>
                      <label className="sr-only" htmlFor={`wallet-${student.id}`}>
                        Wallet Polygon për {student.first} {student.last}
                      </label>
                      <input
                        id={`wallet-${student.id}`}
                        className="instructor-wallet-input"
                        value={studentWallets[student.id] ?? ""}
                        onChange={(event) =>
                          setStudentWallets((current) => ({
                            ...current,
                            [student.id]: event.target.value,
                          }))
                        }
                        placeholder="Wallet-i i studentit · 0x…"
                        autoComplete="off"
                      />
                      <Button
                        size="sm"
                        onClick={() => void approveAndPublish(student.id)}
                        disabled={
                          !labs.every((item) => student.done.includes(item.id)) ||
                          Boolean(student.tokenId && student.txHash) ||
                          anchoringId === student.id
                        }
                      >
                        {anchoringId === student.id ? (
                          "Në pritje të Polygon…"
                        ) : student.tokenId && student.txHash ? (
                          <Check />
                        ) : null}
                        {anchoringId === student.id
                          ? "Duke publikuar…"
                          : student.tokenId && student.txHash
                            ? `Publikuar · #${student.tokenId}`
                            : `Aprovo & Publiko në ${polygonNetworkInfo(network).name}`}
                      </Button>
                      {student.tokenId && student.txHash && (
                        <a
                          className="chain-proof-link"
                          href={polygonTransactionUrl(
                            student.polygonNetwork ?? DEFAULT_CERTIFICATE_NETWORK,
                            student.txHash,
                          )}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Transaksioni
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="tool-card instructor-questions">
        <div className="section-heading">
          <div>
            <h2>
              <Plus />
              Redaktori i pyetjeve
            </h2>
            <p>Përgjigjja e parë ruhet si përgjigjja e saktë.</p>
          </div>
        </div>
        <div className="question-editor">
          <label>
            Laboratori
            <select value={lab} onChange={(event) => setLab(event.target.value)}>
              {labs.map((item) => (
                <option key={item.id} value={item.id}>
                  Seanca {item.s} · {item.t}
                </option>
              ))}
            </select>
          </label>
          <label>
            Teksti i pyetjes
            <input
              value={questionText}
              onChange={(event) => setQuestionText(event.target.value)}
              placeholder="Shkruaj pyetjen"
            />
          </label>
          <div className="question-answer-fields">
            <span className="eyebrow">PËRGJIGJET · E PARA ËSHTË E SAKTË</span>
            {answers.map((answer, index) => (
              <div className="question-answer-row" key={index}>
                <label className="sr-only" htmlFor={`answer-${index}`}>
                  Përgjigjja {index + 1}
                  {index === 0 ? " (e saktë)" : ""}
                </label>
                <input
                  id={`answer-${index}`}
                  value={answer}
                  onChange={(event) =>
                    setAnswers((current) =>
                      current.map((value, answerIndex) =>
                        answerIndex === index ? event.target.value : value,
                      ),
                    )
                  }
                  placeholder={`Përgjigjja ${index + 1}${index === 0 ? " · e saktë" : ""}`}
                />
                {answers.length > 2 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Hiq përgjigjen ${index + 1}`}
                    onClick={() =>
                      setAnswers((current) =>
                        current.filter((_, answerIndex) => answerIndex !== index),
                      )
                    }
                  >
                    <Trash2 />
                  </Button>
                )}
              </div>
            ))}
            {answers.length < 4 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAnswers((current) => [...current, ""])}
              >
                <Plus />
                Shto përgjigje
              </Button>
            )}
          </div>
          <Button
            onClick={addQuestion}
            disabled={!questionText.trim() || answers.filter((value) => value.trim()).length < 2}
          >
            Shto pyetjen
          </Button>
        </div>
        <div className="question-list">
          {data.questions.map((question) => (
            <article className="question-list-item" key={question.id}>
              <div>
                <span className="eyebrow">
                  {labs.find((item) => item.id === question.lab)?.t ?? "Laborator"}
                </span>
                <h3>{question.text}</h3>
                <p>
                  {question.options.map((option, index) => (
                    <span
                      className={index === 0 ? "correct-answer" : ""}
                      key={`${question.id}-${option}`}
                    >
                      {index === 0 ? "✓ " : ""}
                      {option}
                    </span>
                  ))}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Fshi pyetjen: ${question.text}`}
                onClick={() =>
                  update((d) => ({
                    ...d,
                    questions: d.questions.filter((item) => item.id !== question.id),
                  }))
                }
              >
                <Trash2 />
              </Button>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
