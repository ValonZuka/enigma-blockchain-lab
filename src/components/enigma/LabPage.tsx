import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Check,
  Copy,
  Clock3,
  LockKeyhole,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { canOpen, canResetLabSession, labs } from "@/lib/enigma/labs";
import { hintForStep } from "@/lib/enigma/hints";
import { useLab } from "@/lib/enigma/store";
import { Quiz } from "./Quiz";
import { Character } from "./Character";
export function LabPage({ labId }: { labId: string }) {
  const { profile, updateProfile, completeStep, pauseLabTimer, resetLab } = useLab();
  const index = labs.findIndex((l) => l.id === labId);
  const lab = labs[index];
  const done = profile.done.includes(labId);
  const started = profile.started[labId];
  const [os, setOs] = useState("win");
  const [now, setNow] = useState(0);
  const [pop, setPop] = useState(false);
  const [popStep, setPopStep] = useState<number | null>(null);
  const [skipPrompt, setSkipPrompt] = useState<number | null>(null);
  const [mosStep, setMosStep] = useState<number | null>(null);
  const [dodgeStep, setDodgeStep] = useState<number | null>(null);
  const [dodgeShift, setDodgeShift] = useState(0);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [companionMood, setCompanionMood] = useState<"neutral" | "happy" | "sad" | "thinking">(
    "neutral",
  );
  const [companionSpeech, setCompanionSpeech] = useState(
    `Gati për bllokun tënd të radhës, ${profile.first}? Unë jam këtu të të ndihmoj: provo, mëso nga gabimet dhe ndërto hap pas hapi.`,
  );
  const companionTimer = useRef<number | null>(null);
  const skipHoverCounts = useRef(new Map<number, number>());
  const skipTimers = useRef<number[]>([]);
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState("");
  const [celebrate, setCelebrate] = useState(false);
  const [copied, setCopied] = useState(-1);
  const [resumeCountdown, setResumeCountdown] = useState<number | null>(null);
  const [timerRestoreChecked, setTimerRestoreChecked] = useState(false);
  const [timerRestoreError, setTimerRestoreError] = useState("");
  const pauseMarkerKey = `enigma-lab-pause:${profile.id}:${labId}`;
  const showCompanionMessage = useCallback(
    (mood: "neutral" | "happy" | "sad" | "thinking", message: string, returnToIdle = false) => {
      if (companionTimer.current !== null) window.clearTimeout(companionTimer.current);
      setCompanionMood(mood);
      setCompanionSpeech(message);
      companionTimer.current = returnToIdle
        ? window.setTimeout(() => {
            setCompanionMood("neutral");
            setCompanionSpeech(
              `Jam këtu për ty, ${profile.first}. Merr kohën tënde, kontrollo rezultatin dhe vazhdo kur të ndihesh gati.`,
            );
            companionTimer.current = null;
          }, 5000)
        : null;
    },
    [profile.first],
  );
  const startTimer = useCallback(() => {
    updateProfile((current) => ({
      ...current,
      started: { ...current.started, [labId]: Date.now() },
      elapsed: { ...(current.elapsed ?? {}), [labId]: current.elapsed?.[labId] ?? 0 },
    }));
  }, [labId, updateProfile]);
  useEffect(() => {
    let active = true;
    const restorePauseMarker = async () => {
      try {
        const rawMarker = window.localStorage.getItem(pauseMarkerKey);
        if (rawMarker) {
          const marker: unknown = JSON.parse(rawMarker);
          if (typeof marker === "object" && marker !== null) {
            const saved = marker as Record<string, unknown>;
            if (
              typeof started === "number" &&
              saved["profileId"] === profile.id &&
              saved["labId"] === labId &&
              saved["startedAt"] === started &&
              typeof saved["elapsedMs"] === "number" &&
              Number.isSafeInteger(saved["elapsedMs"]) &&
              saved["elapsedMs"] >= 0
            ) {
              await pauseLabTimer(labId, started, saved["elapsedMs"]);
            }
          }
          window.localStorage.removeItem(pauseMarkerKey);
        }
      } catch (error) {
        console.error("Could not restore the paused lab timer.", error);
        if (active)
          setTimerRestoreError(
            "Koha e seancës nuk u rikthye. Kontrollo lidhjen dhe rifresko faqen për të provuar përsëri.",
          );
      } finally {
        if (active) setTimerRestoreChecked(true);
      }
    };
    void restorePauseMarker();
    return () => {
      active = false;
    };
  }, [labId, pauseLabTimer, pauseMarkerKey, profile.id, started]);
  useEffect(() => {
    if (!timerRestoreChecked || timerRestoreError) return;
    setNow(Date.now());
    if (!started || done) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [done, started, timerRestoreChecked, timerRestoreError]);
  useEffect(() => {
    if (!started || done || !timerRestoreChecked) return;
    const savePauseMarker = () => {
      try {
        window.localStorage.setItem(
          pauseMarkerKey,
          JSON.stringify({
            profileId: profile.id,
            labId,
            startedAt: started,
            elapsedMs: (profile.elapsed?.[labId] ?? 0) + Math.max(0, Date.now() - started),
          }),
        );
      } catch (error) {
        console.error("Could not save the lab timer pause marker.", error);
      }
    };
    window.addEventListener("pagehide", savePauseMarker);
    return () => window.removeEventListener("pagehide", savePauseMarker);
  }, [done, labId, pauseMarkerKey, profile.elapsed, profile.id, started, timerRestoreChecked]);
  useEffect(() => {
    if (!started || done) return;
    const confirmLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", confirmLeave);
    return () => window.removeEventListener("beforeunload", confirmLeave);
  }, [done, started]);
  useEffect(
    () => () => {
      skipTimers.current.forEach((timer) => window.clearTimeout(timer));
      if (companionTimer.current !== null) window.clearTimeout(companionTimer.current);
    },
    [],
  );
  const isPaused =
    timerRestoreChecked && !started && !done && typeof profile.elapsed?.[labId] === "number";
  useEffect(() => {
    if (!isPaused) return;
    let countdown = 3;
    setResumeCountdown(countdown);
    showCompanionMessage(
      "thinking",
      `Çka ndodhi, ${profile.first}? Seanca jote është ruajtur në pauzë. Po kthehemi bashkë — ${countdown}…`,
    );
    const timer = window.setInterval(() => {
      countdown -= 1;
      if (countdown <= 0) {
        window.clearInterval(timer);
        setResumeCountdown(null);
        startTimer();
        showCompanionMessage(
          "happy",
          `Sidoqoftë, ${profile.first} — 3, 2, 1, fillo! Progresi yt është ruajtur; vazhdo pikërisht nga aty ku ndalove.`,
          true,
        );
        return;
      }
      setResumeCountdown(countdown);
      showCompanionMessage(
        "thinking",
        `Çka ndodhi, ${profile.first}? Seanca është ruajtur. ${countdown}…`,
      );
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPaused, profile.first, showCompanionMessage, startTimer]);
  if (!lab)
    return (
      <div className="tool-card">
        <h1>Laboratori nuk u gjet</h1>
        <Link to="/">Kthehu te paneli</Link>
      </div>
    );
  const activeLab = lab;
  if (!canOpen(index, profile.done, profile.unlocked))
    return (
      <div className="tool-card">
        <h1>
          <LockKeyhole className="inline" /> Mbyllur
        </h1>
        <p className="notice">Përfundo laboratorin e mëparshëm ose kërko hapjen nga ligjëruesi.</p>
        <Button asChild>
          <Link to="/">Kthehu te paneli</Link>
        </Button>
      </div>
    );
  const statuses = profile.steps[labId] ?? {};
  const completedSteps = Object.keys(statuses).length;
  const current = activeLab.steps.findIndex((_, i) => !statuses[i]);
  const elapsed = Math.max(
    0,
    Math.floor(((profile.elapsed?.[labId] ?? 0) + (started ? now - started : 0)) / 1000),
  );
  const canReset = canResetLabSession(started, done, completedSteps);
  const lostXp = Object.values(statuses).filter((status) => status === "done").length * 2;
  const replace = (s: string) =>
    s
      .replaceAll("{py}", os === "win" ? "python" : "python3")
      .replaceAll("{term}", os === "win" ? "PowerShell" : "Terminal")
      .replaceAll("{gitmac}", os === "mac" ? " Në Mac, prano instalimin e Command Line Tools." : "")
      .replaceAll(
        "{pynote}",
        os === "win" ? " Aktivizo Add Python to PATH." : " Përdor python3 në terminal.",
      );
  function finishStep(i: number, skipped: boolean) {
    completeStep(labId, i, skipped);
    setSkipPrompt(null);
    setDodgeStep(null);
    const stepTitle = activeLab.steps[i]?.[0] ?? `hapi ${i + 1}`;
    const reactions = [
      `Bukur e kape, ${profile.first}!`,
      `Ja ku po bëhesh më i/e sigurt, ${profile.first}!`,
      `Kjo ishte punë e mirë, ${profile.first}!`,
      `Po e ndërton njohurinë hap pas hapi, ${profile.first}!`,
      `Saktë, ${profile.first} — çdo provë po të afron!`,
    ];
    const skippedReactions = [
      `E lëmë për më vonë, ${profile.first}.`,
      `S'ka problem, ${profile.first}; kthehemi te ky hap kur të jesh gati.`,
      `Hapi ${i + 1} u kalua për tani — vazhdojmë pa u ndalur.`,
      `Edhe kjo është pjesë e të mësuarit, ${profile.first}.`,
      `E ruajta si të kaluar; mund ta shqyrtosh përsëri me ligjëruesin.`,
    ];
    showCompanionMessage(
      skipped ? "sad" : "happy",
      skipped
        ? `${skippedReactions[(i + activeLab.s) % skippedReactions.length]} ${stepTitle} mbetet pjesë e progresit tënd.`
        : i + 1 === activeLab.steps.length
          ? `Bravo, ${profile.first}! I përfundove të gjithë hapat e seancës. Shiko progresin tënd dhe bëhu gati për sfidën e radhës!`
          : `${reactions[(i + activeLab.s) % reactions.length]} “${stepTitle}” u ruajt. Kontrollo rezultatin — tani vjen hapi ${i + 2}, ku do të përdorësh çka sapo mësove.`,
      true,
    );
    if (!skipped) {
      setPopStep(i);
      setPop(true);
      setTimeout(() => {
        setPop(false);
        setPopStep(null);
      }, 1500);
    }
    if (Object.keys(statuses).length + 1 === activeLab.steps.length) {
      setCelebrate(true);
      setTimeout(() => setCelebrate(false), 4000);
    }
  }
  function dodgeSkipButton(stepIndex: number, button: HTMLButtonElement) {
    const attempts = skipHoverCounts.current.get(stepIndex) ?? 0;
    if (attempts === 0) {
      skipHoverCounts.current.set(stepIndex, 1);
      const actions = button.closest(".step-actions");
      const buttonRect = button.getBoundingClientRect();
      const actionsRect = actions?.getBoundingClientRect();
      setDodgeShift(Math.max(0, (actionsRect?.right ?? buttonRect.right) - buttonRect.right));
      setDodgeStep(stepIndex);
      const timer = window.setTimeout(
        () => setDodgeStep((currentStep) => (currentStep === stepIndex ? null : currentStep)),
        620,
      );
      skipTimers.current.push(timer);
      return;
    }
    if (attempts === 1) {
      skipHoverCounts.current.set(stepIndex, 2);
      const timer = window.setTimeout(() => {
        setMosStep(stepIndex);
        const hideTimer = window.setTimeout(
          () => setMosStep((currentStep) => (currentStep === stepIndex ? null : currentStep)),
          1400,
        );
        skipTimers.current.push(hideTimer);
      }, 500);
      skipTimers.current.push(timer);
    }
  }
  async function handleReset() {
    if (!canReset || resetting) return;
    setResetting(true);
    setResetError("");
    try {
      await resetLab(labId);
      setResetConfirmOpen(false);
    } catch (cause) {
      setResetError(cause instanceof Error ? cause.message : "Seanca nuk mund të rifillohej.");
    } finally {
      setResetting(false);
    }
  }
  return (
    <>
      <Link to="/" className="back-link">
        <ArrowLeft />
        Laboratorët e mi
      </Link>
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            SEANCA {activeLab.s} · {activeLab.m} MINUTA
          </span>
          <h1>{activeLab.t}</h1>
          <p>{activeLab.g}</p>
        </div>
        <div className="role-switch">
          <Button
            variant="ghost"
            size="sm"
            className={os === "win" ? "selected" : ""}
            onClick={() => setOs("win")}
          >
            Windows
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className={os === "mac" ? "selected" : ""}
            onClick={() => setOs("mac")}
          >
            Mac
          </Button>
        </div>
      </div>
      {activeLab.w && (
        <div className="notice">
          Përdor vetëm wallet testimi pa para reale. Seed phrase nuk ndahet me askënd.
        </div>
      )}
      <div className={`lab-layout character-theme-${profile.character}`}>
        <div>
          {activeLab.steps.map((step, i) => {
            const revealed = done || Boolean(statuses[i]) || Boolean(started && i === current);
            return (
              <section
                className={`step-card ${!revealed ? "step-locked" : ""} ${i === current && started ? "step-active" : ""}`}
                key={i}
                style={{ "--step-index": i } as CSSProperties}
              >
                {!revealed && (
                  <div className="locked-overlay">
                    <LockKeyhole size={15} />
                    {!started
                      ? "Nis kohëmatësin për të zbuluar hapat"
                      : "Përfundo hapin e mëparshëm"}
                  </div>
                )}
                <div
                  className={!revealed ? "blurred" : ""}
                  inert={!revealed}
                  aria-hidden={!revealed}
                >
                  <div className="step-label">
                    <span>
                      HAPI {String(i + 1).padStart(2, "0")} / {activeLab.steps.length}
                    </span>
                    <span>
                      {statuses[i] === "done"
                        ? "✓ Përfunduar"
                        : statuses[i] === "skipped"
                          ? "⚠ Kaluar"
                          : "+2 XP"}
                    </span>
                  </div>
                  <h3>{step[0]}</h3>
                  <p>{replace(step[1] ?? "")}</p>
                  {step
                    .slice(2)
                    .filter((code): code is string => Boolean(code))
                    .map((code, k) => (
                      <div className="code-box" key={k}>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Kopjo kodin"
                          title="Kopjo kodin"
                          onClick={async () => {
                            await navigator.clipboard.writeText(replace(code));
                            setCopied(i);
                            setTimeout(() => setCopied(-1), 1500);
                          }}
                        >
                          {copied === i ? <Check /> : <Copy />}
                        </Button>
                        <pre>
                          <code>{replace(code)}</code>
                        </pre>
                      </div>
                    ))}
                  {revealed && (
                    <details
                      className="step-hint"
                      onToggle={(event) => {
                        if (event.currentTarget.open) {
                          showCompanionMessage(
                            "thinking",
                            `Psst, ${profile.first}… kërko modelin te udhëzimi dhe provoje vetë edhe një herë. Nëse ngec, hape hintin për një shtysë të vogël.`,
                          );
                        } else {
                          showCompanionMessage(
                            "neutral",
                            `Jam këtu, ${profile.first}. Provoje hapin me njohuritë e tua; nëse të duhet ndihmë, mund të kthehesh te hinti.`,
                          );
                        }
                      }}
                    >
                      <summary>Ke nevojë për ndihmë të fshehtë?</summary>
                      <p>
                        {hintForStep(
                          labId,
                          i,
                          activeLab.fail[i % activeLab.fail.length] ??
                            "Krahaso udhëzimin me rezultatin e pritur dhe provo përsëri.",
                        )}
                      </p>
                    </details>
                  )}
                  {revealed && step[3] && (
                    <details className="step-hint">
                      <summary>Trego zgjidhjen</summary>
                      <pre>{replace(step[3])}</pre>
                    </details>
                  )}
                  {revealed && (!statuses[i] || (pop && popStep === i)) && (
                    <div className="step-actions">
                      <div className="complete-action-wrap">
                        <Button
                          disabled={Boolean(statuses[i])}
                          onClick={() => finishStep(i, false)}
                        >
                          <Check />U krye
                        </Button>
                        {pop && popStep === i && (
                          <span className="xp-pop xp-pop-inline" role="status">
                            <Sparkles aria-hidden="true" />
                            <strong>+2</strong> XP
                            <Zap aria-hidden="true" />
                          </span>
                        )}
                        {!statuses[i] && (
                          <Button
                            disabled={dodgeStep === i}
                            variant="outline"
                            className={`skip-dodge ${dodgeStep === i ? "skip-running" : ""} ${mosStep === i ? "skip-alerted" : ""}`}
                            style={
                              {
                                "--skip-shift": `${dodgeShift}px`,
                              } as CSSProperties
                            }
                            onMouseEnter={(event) => dodgeSkipButton(i, event.currentTarget)}
                            onClick={() => {
                              setSkipPrompt(i);
                              setDodgeStep(null);
                              setMosStep(i);
                              const timer = window.setTimeout(
                                () =>
                                  setMosStep((currentStep) =>
                                    currentStep === i ? null : currentStep,
                                  ),
                                1400,
                              );
                              skipTimers.current.push(timer);
                            }}
                          >
                            Kam problem · kalo
                          </Button>
                        )}
                        {mosStep === i && (
                          <span className="skip-mos-pop" role="status">
                            Mos!
                          </span>
                        )}
                      </div>
                      {skipPrompt === i && !statuses[i] && (
                        <div className="skip-warning" role="alert">
                          <p>
                            Mos e kalo ende — provo hapin edhe një herë ose kërko ndihmë nga
                            ligjëruesi.
                          </p>
                          <div>
                            <Button variant="outline" onClick={() => finishStep(i, true)}>
                              Po, kaloje · 0 XP
                            </Button>
                            <Button variant="ghost" onClick={() => setSkipPrompt(null)}>
                              Vazhdo përpjekjen
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </section>
            );
          })}
          {done && (
            <>
              <div className="tool-card mb-5">
                <h2>
                  <Trophy />
                  Laboratori u përfundua!
                </h2>
                <p className="muted-text">{activeLab.res}</p>
                <Button className="mt-4" asChild>
                  <Link to="/">Kthehu te paneli</Link>
                </Button>
              </div>
              <Quiz labId={labId} />
            </>
          )}
        </div>
        <aside className="tool-card timer-card">
          <h2>
            <Clock3 />
            Kohëmatësi
          </h2>
          <div className="timer-digits">
            {String(Math.floor(elapsed / 60)).padStart(2, "0")}:
            {String(elapsed % 60).padStart(2, "0")}
          </div>
          <Button
            disabled={
              !timerRestoreChecked ||
              Boolean(started) ||
              done ||
              resumeCountdown !== null ||
              Boolean(timerRestoreError)
            }
            onClick={startTimer}
          >
            {done ? <Check /> : <Play />}
            {done
              ? "Përfunduar"
              : started
                ? "Seanca është aktive"
                : resumeCountdown !== null
                  ? `Rifillimi në ${resumeCountdown}…`
                  : isPaused
                    ? "Seanca është në pauzë"
                    : "Nis kohëmatësin"}
          </Button>
          {timerRestoreError && (
            <p className="form-error" role="alert">
              {timerRestoreError}
            </p>
          )}
          {started && !done && (
            <div className="timer-reset">
              <Button
                variant="outline"
                className="timer-reset-button"
                disabled={!canReset || resetting}
                onClick={() => {
                  setResetError("");
                  setResetConfirmOpen(true);
                }}
              >
                <RotateCcw />
                {resetting ? "Duke rifilluar…" : "Rifillo · humb XP"}
              </Button>
              <p>
                {canReset
                  ? "Fshin progresin dhe XP e kësaj seance; rifillimi është i mundur deri para përfundimit të hapit 3."
                  : "Rifillimi i kohëmatësit nuk lejohet pas përfundimit të hapit 3."}
              </p>
              {resetError && (
                <p className="form-error" role="alert">
                  {resetError}
                </p>
              )}
            </div>
          )}
          <div className="field-row mt-5">
            <span className="eyebrow">PROGRESI</span>
            <span className="accent-text">
              {Object.keys(statuses).length}/{activeLab.steps.length}
            </span>
          </div>
          <div className="progress-track">
            <span
              style={{ width: `${(Object.keys(statuses).length / activeLab.steps.length) * 100}%` }}
            />
          </div>
          <div className="mt-5">
            <span className="eyebrow">ÇFARË TË DUHET</span>
            <ul>
              {activeLab.need.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
          <div className="companion-widget">
            <p className="companion-speech" role="status" aria-live="polite">
              {companionSpeech}
            </p>
            <div className="flex justify-center">
              <Character kind={profile.character} mood={companionMood} />
            </div>
          </div>
          <details>
            <summary>Ke nevojë për ndihmë?</summary>
            {activeLab.fail.map((f) => (
              <p key={f}>{f}</p>
            ))}
          </details>
          {statuses && Object.values(statuses).includes("skipped") && (
            <p className="notice">Hapat e kaluar janë të dukshëm për ligjëruesin.</p>
          )}
        </aside>
      </div>
      {celebrate && (
        <div className="confetti" aria-hidden="true">
          {Array.from({ length: 48 }, (_, i) => (
            <i
              key={i}
              style={
                {
                  "--confetti-left": `${i * 2.1}%`,
                  "--confetti-delay": `${(i % 7) * 0.1}s`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
      <AlertDialog
        open={resetConfirmOpen}
        onOpenChange={(open) => {
          if (!resetting) setResetConfirmOpen(open);
          if (open) setResetError("");
        }}
      >
        <AlertDialogContent className="reset-confirm-dialog">
          <div className="reset-confirm-icon" aria-hidden="true">
            <RotateCcw />
          </div>
          <AlertDialogHeader>
            <AlertDialogTitle>Rifillo këtë seancë?</AlertDialogTitle>
            <AlertDialogDescription>
              Progresi i kësaj seance dhe koha e kaluar do të fshihen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="reset-confirm-summary">
            <span>
              {completedSteps} {completedSteps === 1 ? "hap do" : "hapa do"} të rifillojnë
            </span>
            <strong>−{lostXp} XP</strong>
          </div>
          {resetError && (
            <p className="form-error" role="alert">
              {resetError}
            </p>
          )}
          <AlertDialogFooter className="reset-confirm-actions">
            <AlertDialogCancel disabled={resetting}>Vazhdo laboratorin</AlertDialogCancel>
            <AlertDialogAction
              disabled={resetting}
              onClick={(event) => {
                event.preventDefault();
                void handleReset();
              }}
            >
              {resetting ? "Duke rifilluar…" : "Po, rifillo"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
