import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheck, Blocks, Download, ShieldAlert } from "lucide-react";
import { z } from "zod";
import { CertificateArtwork } from "@/components/enigma/CertificateArtwork";
import { Button } from "@/components/ui/button";
import { downloadCertificatePng } from "@/lib/enigma/certificate-download";
import { certificateDigest } from "@/lib/enigma/certificate-hash";
import { labs } from "@/lib/enigma/labs";
import { pageHead } from "@/lib/enigma/meta";
import {
  polygonNetworkInfo,
  polygonTransactionUrl,
  verifyCertificateOnPolygon,
} from "@/lib/enigma/polygon";
import { publicCertificate } from "@/lib/enigma/server";

const verificationSearch = z.object({
  network: z.enum(["sepolia", "amoy", "polygon"]).optional(),
  contract: z.string().optional(),
  tx: z
    .string()
    .regex(/^0x[a-fA-F0-9]{64}$/)
    .optional(),
});

export const Route = createFileRoute("/verify/$code")({
  validateSearch: verificationSearch,
  loaderDeps: ({ search }) => ({
    network: search.network,
    contract: search.contract,
    tx: search.tx,
  }),
  loader: ({ params, deps }) =>
    deps.network || deps.contract || deps.tx
      ? null
      : publicCertificate({ data: { code: params.code } }),
  head: () =>
    pageHead(
      "Verifikimi i certifikatës",
      "Verifiko certifikatën e kursit Blockchain Fundamentals.",
    ),
  component: VerifyCertificate,
});

type OnChainCertificate = Awaited<ReturnType<typeof verifyCertificateOnPolygon>>;
type ChainState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "verified"; certificate: OnChainCertificate }
  | { status: "error"; message: string };

function VerifyCertificate() {
  const certificate = Route.useLoaderData();
  const { code } = Route.useParams();
  const search = Route.useSearch();
  const artworkRef = useRef<SVGSVGElement>(null);
  const [chainState, setChainState] = useState<ChainState>({ status: "idle" });
  const [verificationUrl, setVerificationUrl] = useState("");
  const [downloadError, setDownloadError] = useState("");
  const onChainRequested = Boolean(search.network || search.contract || search.tx);

  useEffect(() => {
    if (!search.network || !search.contract) {
      if (onChainRequested)
        setChainState({
          status: "error",
          message: "QR-së i mungon rrjeti ose adresa e kontratës.",
        });
      return;
    }
    let active = true;
    setChainState({ status: "loading" });
    verifyCertificateOnPolygon({
      network: search.network,
      contractAddress: search.contract,
      verificationCode: code,
    })
      .then((result) => {
        if (active) setChainState({ status: "verified", certificate: result });
      })
      .catch((cause: unknown) => {
        if (active)
          setChainState({
            status: "error",
            message:
              cause instanceof Error
                ? cause.message
                : "Certifikata nuk mund të verifikohej në Polygon.",
          });
      });
    return () => {
      active = false;
    };
  }, [code, search.network, search.contract, search.tx, onChainRequested]);

  useEffect(() => {
    setVerificationUrl(window.location.href);
  }, []);

  async function downloadPng() {
    setDownloadError("");
    try {
      await downloadCertificatePng(artworkRef.current, `enigma-certificate-${code}.png`);
    } catch (cause) {
      setDownloadError(cause instanceof Error ? cause.message : "PNG-ja nuk mund të shkarkohej.");
    }
  }

  if (onChainRequested) {
    if (chainState.status === "idle" || chainState.status === "loading")
      return (
        <section className="tool-card certificate-progress" role="status" aria-busy="true">
          <Blocks aria-hidden="true" />
          <div>
            <h1>Po verifikohet në Polygon…</h1>
            <p>Po lexohet kontrata përmes RPC-së publike. Nuk nevojitet MetaMask.</p>
          </div>
        </section>
      );
    if (chainState.status === "error")
      return (
        <section className="tool-card certificate-progress" role="alert">
          <ShieldAlert aria-hidden="true" />
          <div>
            <h1>Certifikata nuk u verifikua në Polygon</h1>
            <p>{chainState.message}</p>
          </div>
        </section>
      );

    const chain = chainState.certificate;
    const chainName = search.network ? polygonNetworkInfo(search.network).name : "blockchain";
    const issuedAt =
      chain.issuedAt === null
        ? "Nuk figuron në metadata"
        : new Date(chain.issuedAt * 1000).toLocaleDateString("sq-AL", {
            day: "numeric",
            month: "long",
            year: "numeric",
          });
    const explorerUrl =
      search.tx && search.network ? polygonTransactionUrl(search.network, search.tx) : "";

    return (
      <>
        <section className={`certificate-chain-status ${chain.valid ? "is-valid" : "is-invalid"}`}>
          {chain.valid ? <BadgeCheck aria-hidden="true" /> : <ShieldAlert aria-hidden="true" />}
          <div>
            <span className="eyebrow">VERIFIKIM PUBLIK · {chainName.toUpperCase()}</span>
            <h1>
              {chain.valid
                ? `E VERIFIKUAR NË ${chainName.toUpperCase()}`
                : "CERTIFIKATA ËSHTË REVOKUAR"}
            </h1>
            <p>
              {chain.valid
                ? "Token-i u gjet nga metadata ERC-721 dhe pronësia u konfirmua në kontratë."
                : "Kontrata konfirmon se kjo certifikatë nuk është më e vlefshme."}
            </p>
          </div>
        </section>
        {downloadError && (
          <p className="instructor-notice" role="alert">
            {downloadError}
          </p>
        )}
        <article className="certificate" aria-label={`Certifikatë e verifikuar në ${chainName}`}>
          <CertificateArtwork
            ref={artworkRef}
            studentName={chain.studentName}
            program={chain.program}
            issuedAt={issuedAt}
            verificationCode={chain.verificationCode}
            verificationUrl={verificationUrl}
            {...(search.tx ? { txHash: search.tx } : {})}
            tokenId={chain.tokenId}
          />
          <p className="certificate-chain-wallet">
            Wallet-i i studentit: <code>{chain.studentWallet}</code>
          </p>
          <div className="certificate-public-actions">
            {explorerUrl && (
              <a className="chain-proof-link" href={explorerUrl} target="_blank" rel="noreferrer">
                <Blocks aria-hidden="true" /> Shiko transaksionin në {chainName}
              </a>
            )}
            <Button onClick={() => void downloadPng()}>
              <Download />
              Shkarko certifikatën PNG
            </Button>
          </div>
        </article>
      </>
    );
  }

  if (!certificate) {
    return (
      <section className="tool-card certificate-progress" role="status">
        <ShieldAlert aria-hidden="true" />
        <div>
          <h1>Certifikata nuk u gjet</h1>
          <p>Kodi i verifikimit është i pasaktë ose certifikata nuk është miratuar.</p>
        </div>
      </section>
    );
  }

  const digest = certificateDigest({
    first: certificate.first,
    last: certificate.last,
    completedAt: certificate.completedAt,
    verificationCode: certificate.verificationCode,
  });
  const completedLabs = labs.filter((lab) => certificate.done.includes(lab.id));
  const approvedDate = new Date(certificate.approvedAt).toLocaleDateString("sq-AL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const legacyExplorerUrl =
    certificate.txHash && certificate.polygonNetwork
      ? polygonTransactionUrl(certificate.polygonNetwork, certificate.txHash)
      : "";

  return (
    <>
      <section className="certificate-chain-status is-valid">
        <BadgeCheck aria-hidden="true" />
        <div>
          <span className="eyebrow">VERIFIKIM ZYRTAR · AQUILYNX BLOCKCHAIN LAB</span>
          <h1>Certifikata është e vlefshme</h1>
          <p>U gjet në regjistrin publik të Aquilynx Blockchain Lab.</p>
        </div>
      </section>
      <article className="certificate" aria-label="Certifikatë e verifikuar">
        <CertificateArtwork
          ref={artworkRef}
          studentName={`${certificate.first} ${certificate.last}`}
          program={certificate.program}
          issuedAt={approvedDate}
          verificationCode={certificate.verificationCode}
          verificationUrl={verificationUrl}
          {...(certificate.tokenId && certificate.txHash ? { txHash: certificate.txHash } : {})}
          {...(certificate.tokenId ? { tokenId: certificate.tokenId } : {})}
        />
        <section className="certificate-labs" aria-label="Laboratorët e përfunduar">
          <h2>
            {completedLabs.length}/{labs.length} laboratorë të përfunduar
          </h2>
          <ul>
            {completedLabs.map((lab) => (
              <li key={lab.id}>{lab.t}</li>
            ))}
          </ul>
        </section>
        <div className="certificate-digest">
          <span className="eyebrow">HASH SHA-256 I CERTIFIKATËS</span>
          <code>{digest}</code>
        </div>
        <div className="certificate-public-actions">
          {legacyExplorerUrl && (
            <a
              className="chain-proof-link"
              href={legacyExplorerUrl}
              target="_blank"
              rel="noreferrer"
            >
              <Blocks aria-hidden="true" /> Shiko transaksionin në{" "}
              {certificate.polygonNetwork
                ? polygonNetworkInfo(certificate.polygonNetwork).name
                : "blockchain"}
            </a>
          )}
          <Button onClick={() => void downloadPng()}>
            <Download />
            Shkarko certifikatën PNG
          </Button>
        </div>
      </article>
    </>
  );
}
