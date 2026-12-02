import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Blocks,
  Check,
  CheckCheck,
  ChevronRight,
  Clock3,
  Code2,
  Coins,
  Flame,
  FlaskConical,
  GitBranch,
  Hash,
  Link2,
  LockKeyhole,
  Pickaxe,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trophy,
  Wallet,
  Zap,
} from "lucide-react";
import { useLab } from "@/lib/enigma/store";
import { canOpen, labs, levelFor, levels, levelThresholds } from "@/lib/enigma/labs";
import { Character } from "./Character";
const icons = [Terminal, Hash, Coins, Wallet, Code2, ShieldCheck, Blocks];
const descriptions = [
  "Përgatit mjedisin tënd për aventurën blockchain.",
  "Zbulo fuqinë e hash-it dhe ndërto një Merkle tree.",
  "Transaksioni yt i parë në rrjetin Bitcoin.",
  "Krijo wallet-in tënd dhe eksploro Ethereum.",
  "Shkruaj dhe publiko smart contract-in tënd.",
  "Siguria dhe kontrolli i smart contract-eve.",
  "Krijo tokenin tënd në rrjetin Ethereum.",
];
export function Dashboard() {
  const { profile } = useLab();
  const level = levelFor(profile.xp);
  const next = levelThresholds[level + 1] ?? 300;
  const base = levelThresholds[level] ?? 0;
  const courseComplete = labs.every((lab) => profile.done.includes(lab.id));
  const percent = courseComplete ? 100 : Math.min(100, ((profile.xp - base) / (next - base)) * 100);
  const weekStart = new Date();
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const weeklyActivity = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(weekStart);
    day.setDate(weekStart.getDate() + index);
    const count = (profile.activity ?? []).filter((entry) => {
      const date = new Date(entry);
      return (
        !Number.isNaN(date.getTime()) &&
        date.getFullYear() === day.getFullYear() &&
        date.getMonth() === day.getMonth() &&
        date.getDate() === day.getDate()
      );
    }).length;
    return { label: ["H", "M", "M", "E", "P", "S", "D"][index], count };
  });
  const weeklyTotal = weeklyActivity.reduce((sum, day) => sum + day.count, 0);
  const weeklyMax = Math.max(1, ...weeklyActivity.map((day) => day.count));
  const achievements = [
    {
      icon: Zap,
      text: "Hapi i parë",
      tone: "gold",
      active: profile.xp > 0,
    },
    {
      icon: Hash,
      text: "Hash Explorer",
      tone: "violet",
      active: profile.done.includes("lab-6"),
    },
    {
      icon: Coins,
      text: "Bitcoin Pioneer",
      tone: "orange",
      active: profile.done.includes("lab-8"),
    },
    {
      icon: Code2,
      text: "Contract Creator",
      tone: "blue",
      active: profile.done.includes("lab-12"),
    },
    {
      icon: Trophy,
      text: "Blockchain Master",
      tone: "green",
      active: courseComplete,
    },
  ];
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>
            Mirë se erdhe, {profile.first} <span className="greeting-wave">✌️</span>
          </h1>
          <p>Një hap më afër botës së blockchain. Gati për bllokun e radhës?</p>
        </div>
        <div className="cohort">
          <span />
          Blockchain Fundamentals <span className="muted-text">·</span> Grupi 2026
        </div>
      </div>
      <div className="dashboard-top">
        <section
          className={`profile-card level-${level} ${courseComplete ? "course-complete" : ""}`}
          aria-label="Profili dhe progresi"
        >
          <div className="profile-character">
            <div className="character-stage">
              <Character kind={profile.character} mastered={courseComplete} />
            </div>
            <span className="character-label">
              <span>✦</span> Partneri yt i dijes
            </span>
          </div>
          <div className="profile-info">
            <div className="profile-name-row">
              <h2>
                {profile.first} {profile.last}
              </h2>
              <span className="level-chip">
                <Sparkles size={12} />
                {levels[level]} · LVL {level + 1}
              </span>
            </div>
            <p className="profile-handle">@{profile.nickname}</p>
            <div className="xp-row">
              <span className="xp-number">
                <Zap />
                {profile.xp} <small>XP total</small>
              </span>
              <span className={`xp-target ${courseComplete ? "xp-complete" : ""}`}>
                {courseComplete
                  ? "Të gjitha seancat u përfunduan"
                  : `${next - profile.xp} XP për nivelin tjetër`}
              </span>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-valuenow={Math.round(percent)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={courseComplete ? "Kursi u përfundua" : "Progresi i nivelit"}
            >
              <span style={{ width: `${percent}%` }} />
            </div>
            <div className="level-row">
              <span>
                Niveli {level + 1} · {levels[level]}
              </span>
              <span>
                {courseComplete ? (
                  "Mjeshtër i Blockchain-it"
                ) : (
                  <>
                    {levels[Math.min(5, level + 1)]} <ChevronRight size={9} className="inline" />
                  </>
                )}
              </span>
            </div>
            <div className="motivation">
              <Flame />
              <span>
                {courseComplete
                  ? `Urime ${profile.first}! U bëre mjeshtër i Blockchain-it.`
                  : profile.done.length < 3
                    ? `Lets go ${profile.first}!`
                    : profile.done.length < 5
                      ? `Keep it up ${profile.first}!`
                      : `Is that all you got ${profile.first}?`}{" "}
                <span className="muted-text">Blloku tjetër të pret.</span>
              </span>
            </div>
          </div>
        </section>
        <section className="weekly-card">
          <div className="weekly-top">
            <span>Ritmi yt i të mësuarit</span>
            <Flame />
          </div>
          <div className="weekly-number">
            {weeklyTotal} <small>aktivitete këtë javë</small>
          </div>
          <div className="weekly-bars" aria-label="Aktiviteti për ditët e javës">
            {weeklyActivity.map(({ label, count }, i) => (
              <div className="day-col" key={i} title={`${count} aktivitet(e)`}>
                <div
                  className={`day-bar ${count ? "has-activity" : ""}`}
                  style={{ height: count ? `${Math.max(14, (count / weeklyMax) * 100)}%` : "0%" }}
                />
                <small>{label}</small>
              </div>
            ))}
          </div>
          <div className="weekly-bottom">
            <Zap />
            Të dhënat bazohen në hapat dhe përgjigjet e tua
          </div>
        </section>
      </div>
      <section className="badges-section" aria-labelledby="achievements-heading">
        <div className="achievements-header">
          <h2 id="achievements-heading">Arritjet e tua</h2>
          <span className="achievement-rule" aria-hidden="true" />
          <Sparkles className="achievement-sparkle" aria-hidden="true" />
        </div>
        <div className="achievement-grid" role="list">
          {achievements.map(({ icon: Icon, text, tone, active }) => (
            <div
              key={text}
              className={`achievement-card achievement-${tone} ${active ? "is-earned" : "is-locked"}`}
              role="listitem"
              title={`${text} · ${active ? "E fituar" : "E pafituar"}`}
              aria-label={`${text}, ${active ? "e fituar" : "e pafituar"}`}
            >
              <span className="medal-wrap">
                <span className="medal-frame">
                  <span className="badge-medal">
                    <Icon aria-hidden="true" />
                  </span>
                </span>
                <span className="medal-status" aria-hidden="true">
                  {active ? <Check /> : <LockKeyhole />}
                </span>
              </span>
              <span className="achievement-name">{text}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="blockchain-section">
        <div className="section-heading">
          <div>
            <h2>
              <GitBranch />
              Blockchain-i yt personal
            </h2>
            <p>Çdo laborator i përfunduar bëhet pjesë e historisë tënde.</p>
          </div>
          <span>{profile.done.length} blloqe të konfirmuara</span>
        </div>
        <div className="chain-strip">
          <div className="hash-block">
            <div className="hash-block-header">
              <span>#000 · GENESIS</span>
              <Check size={11} />
            </div>
            <code>0x0000...0000</code>
            <small>Udhëtimi fillon këtu</small>
          </div>
          {profile.done.map((id, i) => (
            <div className="contents" key={id}>
              <span className="chain-link">
                <Link2 size={13} className="inline" />
              </span>
              <div className="hash-block">
                <div className="hash-block-header">
                  <span>
                    #{String(i + 1).padStart(3, "0")} · SEANCA {labs.find((l) => l.id === id)?.s}
                  </span>
                  <Check size={11} />
                </div>
                <code>
                  0x
                  {[...(id + profile.id)]
                    .reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 0)
                    .toString(16)
                    .replace("-", "")
                    .padStart(8, "0")}
                  ...{i ? "9f2e" : "a7c1"}
                </code>
                <small>{labs.find((l) => l.id === id)?.t}</small>
              </div>
            </div>
          ))}
          {courseComplete ? (
            <>
              <span className="chain-link chain-final-link">
                <Link2 size={13} className="inline" />
              </span>
              <div className="chain-trail chain-final">
                <span>GENESIS</span>
                <ArrowRight aria-hidden="true" />
                <strong>FINAL · ONCHAIN COMPLETE</strong>
              </div>
            </>
          ) : (
            <>
              <span className="chain-link">
                <Link2 size={13} className="inline" />
              </span>
              <div className="hash-block future-block">
                <LockKeyhole /> Blloku i radhës
              </div>
              <div className="chain-trail">
                <Sparkles />
                Historia jote po ndërtohet...
              </div>
            </>
          )}
        </div>
      </section>
      <section className="labs-section">
        <div className="section-heading">
          <div>
            <h2>
              Laboratorët e tu <span className="level-chip">{profile.done.length} / 7</span>
            </h2>
            <p>Mëso duke bërë. Ndërto duke eksploruar.</p>
          </div>
          <span>
            <span className="accent-text">●</span> Progresi ruhet automatikisht
          </span>
        </div>
        <div className="labs-grid">
          {labs.map((lab, i) => {
            const done = profile.done.includes(lab.id);
            const available = canOpen(i, profile.done, profile.unlocked);
            const current = !done && available;
            const Icon = icons[i] ?? Terminal;
            const steps = Object.keys(profile.steps[lab.id] ?? {}).length;
            return (
              <article
                key={lab.id}
                className={`lab-card ${done ? "done" : current ? "current" : "locked"}`}
              >
                <div className="lab-card-top">
                  <div className="lab-icon">
                    <Icon />
                  </div>
                  <span className="status-chip">
                    {done ? <CheckCheck /> : current ? <span>●</span> : <LockKeyhole />}
                    {done ? "Përfunduar" : current ? "Në progres" : "Mbyllur"}
                  </span>
                </div>
                <div className="session-number">SEANCA {String(lab.s).padStart(2, "0")}</div>
                <h3>{lab.t}</h3>
                <p>{descriptions[i]}</p>
                {current && steps > 0 && (
                  <div className="progress-track">
                    <span style={{ width: `${(steps / lab.steps.length) * 100}%` }} />
                  </div>
                )}
                <div className="lab-card-bottom">
                  <div className="lab-stats">
                    <span>
                      <Clock3 />
                      {lab.m} min
                    </span>
                    <span>
                      <Zap />+{lab.steps.length * 2} XP
                    </span>
                  </div>
                  {available ? (
                    <Link to="/lab/$labId" params={{ labId: lab.id }}>
                      {done ? "Rishiko" : "Vazhdo"}
                      <ArrowRight />
                    </Link>
                  ) : (
                    <LockKeyhole />
                  )}
                </div>
              </article>
            );
          })}
          <div className="final-card">
            <div className="final-illustration">
              <Award />
            </div>
            <div>
              <span className="eyebrow">SYNIMI YT I RADHËS</span>
              <h3>Njohuri që meritojnë një certifikatë.</h3>
              <p>
                Përfundo të 7 laboratorët dhe fito certifikatën
                <br className="hidden lg:block" /> tënde në Blockchain Fundamentals.
              </p>
              <Link to="/certificate">
                Shiko certifikatën <ArrowUpRight />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
