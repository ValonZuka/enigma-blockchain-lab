import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { id, verifyMessage, Wallet } from "ethers";
import {
  Blocks,
  Check,
  CheckCircle2,
  CircleDollarSign,
  Code2,
  Cpu,
  Fingerprint,
  GitBranch,
  Hash,
  LockKeyhole,
  Pickaxe,
  Play,
  Square,
  Truck,
  WalletCards,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { merkleHashes, sha256 } from "@/lib/enigma/crypto";
import { labs } from "@/lib/enigma/labs";
import { useLab } from "@/lib/enigma/store";

function LockedTool({
  labId,
  title,
  children,
}: {
  labId: string;
  title: ReactNode;
  children: ReactNode;
}) {
  const { profile } = useLab();
  const lab = labs.find((item) => item.id === labId);
  const unlocked = profile.done.includes(labId);

  return (
    <section className={`tool-card playground-tool ${unlocked ? "" : "playground-locked"}`}>
      <h2>{title}</h2>
      {unlocked ? (
        children
      ) : (
        <div className="playground-lock-panel">
          <LockKeyhole aria-hidden="true" />
          <p>
            Mbyllur deri sa të përfundosh Seancën {lab?.s}: {lab?.t}.
          </p>
          <Button asChild variant="outline">
            <Link to="/lab/$labId" params={{ labId }}>
              Shko te laboratori
            </Link>
          </Button>
        </div>
      )}
    </section>
  );
}

function HashPlayground() {
  const [text, setText] = useState("Aquilynx Blockchain Lab");
  const hash = sha256(text);

  return (
    <>
      <label htmlFor="hash-text">Teksti yt</label>
      <textarea id="hash-text" value={text} onChange={(event) => setText(event.target.value)} />
      <div className="field-row">
        <span className="eyebrow">HASH OUTPUT</span>
        <span className="eyebrow">256 BIT · 64 HEX</span>
      </div>
      <div className="hash-output" aria-live="polite">
        {hash}
      </div>
    </>
  );
}

function MiningPlayground() {
  const [text, setText] = useState("blockchain");
  const [difficulty, setDifficulty] = useState(2);
  const [mining, setMining] = useState(false);
  const [result, setResult] = useState<{ nonce: number; hash: string } | null>(null);
  const [error, setError] = useState("");
  const runId = useRef(0);

  useEffect(
    () => () => {
      runId.current += 1;
    },
    [],
  );

  async function mine() {
    const currentRun = ++runId.current;
    setMining(true);
    setError("");
    setResult(null);
    let nonce = 0;
    try {
      const target = "0".repeat(difficulty);
      while (runId.current === currentRun) {
        for (let batch = 0; batch < 512; batch += 1) {
          const hash = sha256(text + nonce);
          if (hash.startsWith(target)) {
            setResult({ nonce, hash });
            return;
          }
          nonce += 1;
        }
        setResult({ nonce, hash: sha256(text + (nonce - 1)) });
        await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Mining-u nuk mund të vazhdonte.");
    } finally {
      if (runId.current === currentRun) setMining(false);
    }
  }

  return (
    <>
      <label htmlFor="mining-text">Të dhënat e bllokut</label>
      <input id="mining-text" value={text} onChange={(event) => setText(event.target.value)} />
      <div className="field-row">
        <label htmlFor="difficulty">Vështirësia</label>
        <span className="level-chip">{difficulty} zero në fillim</span>
      </div>
      <input
        id="difficulty"
        type="range"
        min="1"
        max="4"
        value={difficulty}
        disabled={mining}
        onChange={(event) => setDifficulty(Number(event.target.value))}
      />
      <Button
        onClick={() => {
          if (mining) {
            runId.current += 1;
            setMining(false);
          } else {
            void mine();
          }
        }}
      >
        {mining ? <Square /> : <Play />}
        {mining ? "Ndalo" : "Nis mining"}
      </Button>
      {mining && (
        <div className="mining-pixels" aria-hidden="true">
          {Array.from({ length: 20 }, (_, index) => (
            <i
              key={index}
              style={
                {
                  "--pixel-index": index,
                  "--pixel-x": `${(index * 37) % 100}%`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}
      <div className="mining-result" aria-live="polite">
        {error ? (
          <p className="form-error">{error}</p>
        ) : result ? (
          <>
            <div className="field-row">
              <span className="eyebrow">NONCE: {result.nonce}</span>
              <span className="accent-text">
                {!mining && result.hash.startsWith("0".repeat(difficulty))
                  ? "Blloku u gjet ✓"
                  : "Duke kërkuar…"}
              </span>
            </div>
            <div className="hash-output">{result.hash}</div>
          </>
        ) : (
          <div className="notice">Proof of Work · SHA-256(të dhënat + nonce)</div>
        )}
      </div>
    </>
  );
}

const initialMerkleTransactions = ["Tx1", "Tx2", "Tx3", "Tx4"] as const;

export function MerklePlayground() {
  const [transactions, setTransactions] = useState<string[]>([...initialMerkleTransactions]);
  const [nodes, setNodes] = useState<string[]>([]);
  const [burstNodes, setBurstNodes] = useState<number[]>([]);
  const previous = useRef<string[]>([]);
  const changedTransactions = transactions.map(
    (transaction, index) => transaction !== initialMerkleTransactions[index],
  );
  const changedTreeNodes = [
    ...changedTransactions,
    changedTransactions[0] || changedTransactions[1],
    changedTransactions[2] || changedTransactions[3],
    changedTransactions.some(Boolean),
  ];

  useEffect(() => {
    const next = merkleHashes(transactions);
    const changed = previous.current.flatMap((value, index) =>
      value && value !== next[index] ? [index] : [],
    );
    previous.current = next;
    setNodes(next);
    let timeout: number | undefined;
    if (changed.length) {
      setBurstNodes(changed);
      timeout = window.setTimeout(() => {
        setBurstNodes([]);
      }, 700);
    }

    return () => {
      if (timeout !== undefined) window.clearTimeout(timeout);
    };
  }, [transactions]);

  function node(index: number) {
    const labels = ["H1", "H2", "H3", "H4", "H12", "H34", "MERKLE ROOT"];
    return (
      <div
        className={`merkle-node ${burstNodes.includes(index) ? "boom" : ""} ${changedTreeNodes[index] ? "tampered" : ""}`}
        key={index}
      >
        {labels[index]}
        <code>{nodes[index]?.slice(0, 16) || "..."}…</code>
      </div>
    );
  }

  return (
    <>
      <div className="transaction-row">
        {transactions.map((transaction, index) => (
          <label key={index}>
            Transaksioni {index + 1}
            <input
              aria-label={`Transaksioni ${index + 1}`}
              className={changedTransactions[index] ? "transaction-modified" : ""}
              value={transaction}
              onChange={(event) =>
                setTransactions((current) =>
                  current.map((value, item) => (item === index ? event.target.value : value)),
                )
              }
            />
          </label>
        ))}
      </div>
      <div className="merkle-row">{[0, 1, 2, 3].map(node)}</div>
      <div className="merkle-row two">{[4, 5].map(node)}</div>
      <div className="merkle-row root">{node(6)}</div>
      <div className="merkle-legend" aria-label="Shpjegimi i ngjyrave të Pemës Merkle">
        <span>
          <i className="is-original" /> Ngjyra e karakterit: vlera fillestare
        </span>
        <span>
          <i className="is-modified" /> Ngjyra e alarmit: transaksioni ose dega e ndryshuar
        </span>
      </div>
      <p className="muted-text">
        Ndrysho një transaksion dhe ndiq si ndryshimi përhapet deri te Merkle root.
      </p>
    </>
  );
}

function UtxoPlayground() {
  const [selected, setSelected] = useState([true, true]);
  const [amount, setAmount] = useState("0.0200");
  const utxos = [0.015, 0.008];
  const total = utxos.reduce((sum, value, index) => sum + (selected[index] ? value : 0), 0);
  const recipient = Number(amount);
  const fee = 0.0001;
  const valid = Number.isFinite(recipient) && recipient > 0 && total >= recipient + fee;

  return (
    <>
      <p className="muted-text">
        Zgjidh inputet UTXO dhe cakto shumën për marrësin. Vlerat janë simulim testimi.
      </p>
      {utxos.map((value, index) => (
        <label className="utxo-input" key={index}>
          <input
            type="checkbox"
            checked={selected[index]}
            onChange={(event) =>
              setSelected((current) =>
                current.map((isSelected, item) =>
                  item === index ? event.target.checked : isSelected,
                ),
              )
            }
          />
          UTXO #{index + 1} · {value.toFixed(4)} BTC
        </label>
      ))}
      <label htmlFor="utxo-recipient">Shuma te marrësi (BTC)</label>
      <input
        id="utxo-recipient"
        type="number"
        min="0.0001"
        step="0.0001"
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
      />
      <div className="playground-ledger">
        <span>Inpute: {total.toFixed(4)} BTC</span>
        <span>Marrësi: {Number.isFinite(recipient) ? recipient.toFixed(4) : "0.0000"} BTC</span>
        <span>Tarifa: {fee.toFixed(4)} BTC</span>
        <strong>Kusuri: {valid ? (total - recipient - fee).toFixed(4) : "—"} BTC</strong>
      </div>
      <p className={valid ? "feedback" : "form-error"} role="status">
        {valid
          ? "Bilanci përputhet: inputet = dalja + tarifa + kusuri."
          : "Inputet nuk mjaftojnë për shumën dhe tarifën."}
      </p>
    </>
  );
}

function EcdsaPlayground() {
  const [message, setMessage] = useState("Enigma test transaction");
  const [signing, setSigning] = useState(false);
  const [scrambledAddress, setScrambledAddress] = useState("");
  const [scrambledSignature, setScrambledSignature] = useState("");
  const [signature, setSignature] = useState<{
    address: string;
    signature: string;
    verified: boolean;
  } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!signing) return;
    const scramble = (length: number) =>
      `0x${Array.from({ length }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("")}`;
    const updateScramble = () => {
      setScrambledAddress(scramble(40));
      setScrambledSignature(scramble(130));
    };
    updateScramble();
    const timer = window.setInterval(updateScramble, 45);
    return () => window.clearInterval(timer);
  }, [signing]);

  async function sign() {
    setError("");
    setSignature(null);
    setSigning(true);
    try {
      const temporaryWallet = Wallet.createRandom();
      const [, signed] = await Promise.all([
        new Promise<void>((resolve) => window.setTimeout(resolve, 600)),
        temporaryWallet.signMessage(message),
      ]);
      const recoveredAddress = verifyMessage(message, signed);
      setSignature({
        address: temporaryWallet.address,
        signature: signed,
        verified: recoveredAddress === temporaryWallet.address,
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Nënshkrimi nuk mund të krijohej.");
    } finally {
      setSigning(false);
    }
  }

  return (
    <>
      <label htmlFor="ecdsa-message">Mesazhi i testimit</label>
      <textarea
        id="ecdsa-message"
        value={message}
        disabled={signing}
        onChange={(event) => setMessage(event.target.value)}
      />
      <Button disabled={!message.trim() || signing} onClick={() => void sign()}>
        <Fingerprint /> {signing ? "Duke nënshkruar…" : "Nënshkruaj dhe verifiko"}
      </Button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {(signing || signature) && (
        <div className="playground-ledger ecdsa-output" aria-live="polite" aria-busy={signing}>
          <div className="ecdsa-output-row">
            <span>Adresa publike:</span>
            <code className={signing ? "ecdsa-scrambled" : ""}>
              {signing ? scrambledAddress : (signature?.address ?? "")}
            </code>
          </div>
          <div className="ecdsa-output-row">
            <span>Nënshkrimi:</span>
            <code className={signing ? "ecdsa-scrambled" : ""}>
              {signing ? scrambledSignature : (signature?.signature ?? "")}
            </code>
          </div>
          <strong className="ecdsa-verified">
            {signing ? (
              "Duke gjeneruar dhe verifikuar nënshkrimin…"
            ) : signature?.verified ? (
              <>
                <CheckCircle2 /> Nënshkrimi u verifikua ✓
              </>
            ) : (
              "Verifikimi dështoi"
            )}
          </strong>
        </div>
      )}
      <p className="notice">
        Çelësi krijohet vetëm në kujtesë dhe nuk shfaqet ose ruhet. Ushtrim edukativ, jo për
        përdorim me fonde.
      </p>
    </>
  );
}

function GasPlayground() {
  const [gas, setGas] = useState(21_000);
  const [baseFee, setBaseFee] = useState(30);
  const [priorityFee, setPriorityFee] = useState(2);
  const [maxFee, setMaxFee] = useState(70);
  const effective = Math.min(maxFee, baseFee + priorityFee);
  const valid = maxFee >= baseFee && gas > 0;
  const totalEth = (gas * effective) / 1_000_000_000;

  return (
    <>
      <div className="playground-form-grid">
        <label>
          Gas units
          <input
            type="number"
            min="1"
            value={gas}
            onChange={(event) => setGas(Number(event.target.value))}
          />
        </label>
        <label>
          Base fee (gwei)
          <input
            type="number"
            min="0"
            step="0.1"
            value={baseFee}
            onChange={(event) => setBaseFee(Number(event.target.value))}
          />
        </label>
        <label>
          Priority fee (gwei)
          <input
            type="number"
            min="0"
            step="0.1"
            value={priorityFee}
            onChange={(event) => setPriorityFee(Number(event.target.value))}
          />
        </label>
        <label>
          Max fee (gwei)
          <input
            type="number"
            min="0"
            step="0.1"
            value={maxFee}
            onChange={(event) => setMaxFee(Number(event.target.value))}
          />
        </label>
      </div>
      <div className="playground-ledger">
        <span>Tarifa efektive: {valid ? effective : "—"} gwei</span>
        <strong>Kosto e përafërt: {valid ? totalEth.toFixed(8) : "—"} ETH</strong>
      </div>
      <p className="muted-text">
        EIP-1559: tarifa efektive = min(max fee, base fee + priority fee).
      </p>
      {!valid && <p className="form-error">Max fee duhet të jetë së paku sa base fee.</p>}
    </>
  );
}

function MnemonicPlayground() {
  const [confirmed, setConfirmed] = useState(false);
  const [phrase, setPhrase] = useState("");
  const [error, setError] = useState("");

  function generate() {
    setError("");
    try {
      const wallet = Wallet.createRandom();
      if (!wallet.mnemonic) throw new Error("Gjenerimi i mnemonic nuk u kthye.");
      setPhrase(wallet.mnemonic.phrase);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Seed phrase nuk mund të krijohej.");
    }
  }

  return (
    <>
      <p className="notice">
        Vetëm për testnet. Kjo është një seed phrase e vlefshme: mos e ndaj, mos e ruaj në kod dhe
        mos i dërgo kurrë fonde reale.
      </p>
      <label className="seed-phrase-confirm">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(event) => setConfirmed(event.target.checked)}
        />
        E kuptoj që nuk duhet ta përdor me fonde reale.
      </label>
      <Button disabled={!confirmed} onClick={generate}>
        <WalletCards /> Gjenero seed phrase testimi
      </Button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {phrase && (
        <output className="mnemonic-output" aria-label="Seed phrase testimi">
          {phrase}
        </output>
      )}
    </>
  );
}

function AbiPlayground() {
  const [value, setValue] = useState("42");
  const parsed = Number(value);
  const calldata =
    Number.isSafeInteger(parsed) && parsed >= 0
      ? `${id("set(uint256)").slice(0, 10)}${BigInt(parsed).toString(16).padStart(64, "0")}`
      : "";

  return (
    <>
      <p className="muted-text">
        Majtas është funksioni; djathtas shfaqen selector-i Keccak-256 dhe calldata e koduar.
      </p>
      <div className="abi-columns">
        <pre>
          <code>function set(uint256 value)</code>
        </pre>
        <div>
          <span className="eyebrow">FUNCTION SELECTOR</span>
          <code className="hash-output">
            {calldata ? calldata.slice(0, 10) : "Vlerë e pavlefshme"}
          </code>
          <span className="eyebrow">CALLDATA · HEX</span>
          <code className="hash-output">
            {calldata || "Vlera duhet të jetë numër i plotë jo-negativ."}
          </code>
        </div>
      </div>
      <label htmlFor="abi-value">Parametri uint256</label>
      <input
        id="abi-value"
        type="number"
        min="0"
        step="1"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
    </>
  );
}

type EscrowState = "empty" | "funded" | "delivered" | "released" | "refunded";
type EscrowRole = "Blerësi" | "Shitësi" | "Arbitri";

function EscrowPlayground() {
  const [role, setRole] = useState<EscrowRole>("Blerësi");
  const [state, setState] = useState<EscrowState>("empty");
  const [message, setMessage] = useState("Escrow pret depozitën e blerësit.");
  const actions: Record<
    EscrowRole,
    { label: string; next: EscrowState; allowed: EscrowState[] }[]
  > = {
    Blerësi: [
      { label: "Depozito (simulim)", next: "funded", allowed: ["empty"] },
      { label: "Liro pagesën", next: "released", allowed: ["delivered"] },
    ],
    Shitësi: [{ label: "Shëno si dorëzuar", next: "delivered", allowed: ["funded"] }],
    Arbitri: [
      { label: "Zgjidh: lësho pagesën", next: "released", allowed: ["funded", "delivered"] },
      { label: "Zgjidh: kthe pagesën", next: "refunded", allowed: ["funded", "delivered"] },
    ],
  };
  const stateNames: Record<EscrowState, string> = {
    empty: "Pret depozitën",
    funded: "Fondet në Escrow",
    delivered: "Dorëzimi u shënua",
    released: "Pagesa u lirua",
    refunded: "Pagesa u kthye",
  };
  const stateOrder: EscrowState[] = ["empty", "funded", "delivered", "released"];
  const stateIndex = stateOrder.indexOf(state);
  const StateIcon =
    state === "released" ? CheckCircle2 : state === "delivered" ? Truck : CircleDollarSign;

  return (
    <div className={`escrow-machine escrow-${state}`}>
      <p className="muted-text">
        Simulim pa transaksione ose fonde reale. Zgjidh rolin dhe provo kalimet e lejuara.
      </p>
      <div className="escrow-roles" role="group" aria-label="Roli në Escrow">
        {(["Blerësi", "Shitësi", "Arbitri"] as const).map((item) => (
          <Button
            key={item}
            variant={role === item ? "default" : "outline"}
            onClick={() => setRole(item)}
          >
            {item}
          </Button>
        ))}
      </div>
      <ol className="escrow-states">
        {(Object.keys(stateNames) as EscrowState[]).map((item) => (
          <li
            className={`${state === item ? "active" : ""} ${stateOrder.indexOf(item) !== -1 && stateOrder.indexOf(item) < stateIndex ? "passed" : ""}`}
            aria-current={state === item ? "step" : undefined}
            key={item}
          >
            {stateOrder.indexOf(item) !== -1 && stateOrder.indexOf(item) < stateIndex ? (
              <Check aria-hidden="true" />
            ) : null}
            {stateNames[item]}
          </li>
        ))}
      </ol>
      <div className="escrow-state-summary" key={state} role="status">
        <StateIcon aria-hidden="true" />
        <div>
          <span className="eyebrow">GJENDJA AKTUALE</span>
          <strong>{stateNames[state]}</strong>
          <p>{message}</p>
        </div>
      </div>
      <div className="escrow-actions">
        {actions[role].map((action) => {
          const enabled = action.allowed.includes(state);
          return (
            <Button
              key={action.label}
              variant="outline"
              disabled={!enabled}
              onClick={() => {
                setState(action.next);
                setMessage(`${role} kreu veprimin: ${action.label}.`);
                const nextRole: Partial<Record<EscrowState, EscrowRole>> = {
                  funded: "Shitësi",
                  delivered: "Arbitri",
                  released: "Blerësi",
                  refunded: "Blerësi",
                };
                const roleAfterTransition = nextRole[action.next];
                if (roleAfterTransition) setRole(roleAfterTransition);
              }}
            >
              {action.label}
            </Button>
          );
        })}
      </div>
      {state === "released" || state === "refunded" ? (
        <Button
          variant="ghost"
          className="escrow-reset-button"
          onClick={() => {
            setState("empty");
            setMessage("Escrow pret depozitën e blerësit.");
          }}
        >
          Rifillo simulimin
        </Button>
      ) : null}
    </div>
  );
}

export function Playground() {
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>
            Playground <span className="accent-text">↗</span>
          </h1>
          <p>Eksperimentet hapen pasi të përfundosh seancën përkatëse.</p>
        </div>
        <span className="level-chip">● LABORATORË INTERAKTIVË</span>
      </div>
      <div className="tool-grid playground-grid">
        <LockedTool
          labId="lab-6"
          title={
            <>
              <Hash /> SHA-256 · Hash live
            </>
          }
        >
          <HashPlayground />
        </LockedTool>
        <LockedTool
          labId="lab-6"
          title={
            <>
              <Pickaxe /> Mini mining
            </>
          }
        >
          <MiningPlayground />
        </LockedTool>
        <LockedTool
          labId="lab-6"
          title={
            <>
              <GitBranch /> Pema Merkle
            </>
          }
        >
          <MerklePlayground />
        </LockedTool>
        <LockedTool
          labId="lab-8"
          title={
            <>
              <Blocks /> Simulator i modelit UTXO
            </>
          }
        >
          <UtxoPlayground />
        </LockedTool>
        <LockedTool
          labId="lab-8"
          title={
            <>
              <Fingerprint /> Laboratori i nënshkrimit digjital ECDSA
            </>
          }
        >
          <EcdsaPlayground />
        </LockedTool>
        <LockedTool
          labId="lab-10"
          title={
            <>
              <Cpu /> Llogaritësi vizual i Gas-it · EIP-1559
            </>
          }
        >
          <GasPlayground />
        </LockedTool>
        <LockedTool
          labId="lab-10"
          title={
            <>
              <WalletCards /> Gjeneratori i seed phrase · BIP-39
            </>
          }
        >
          <MnemonicPlayground />
        </LockedTool>
        <LockedTool
          labId="lab-12"
          title={
            <>
              <Code2 /> Simulatori ABI dhe Bytecode · EVM
            </>
          }
        >
          <AbiPlayground />
        </LockedTool>
        <LockedTool
          labId="lab-14"
          title={
            <>
              <Blocks /> Makina e gjendjeve Escrow
            </>
          }
        >
          <EscrowPlayground />
        </LockedTool>
      </div>
    </>
  );
}
