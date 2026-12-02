import { useEffect, useRef, useState } from "react";
import { Award, Download, FileJson, FileType, Printer } from "lucide-react";
import { certificateDigest } from "@/lib/enigma/certificate-hash";
import { certificateMetadata, certificateVerificationUrl } from "@/lib/enigma/certificate-metadata";
import { downloadCertificatePng, downloadCertificateSvg } from "@/lib/enigma/certificate-download";
import { polygonNetworkInfo, polygonTransactionUrl } from "@/lib/enigma/polygon";
import { CertificateArtwork } from "@/components/enigma/CertificateArtwork";
import { Button } from "@/components/ui/button";
import { labs } from "@/lib/enigma/labs";
import { useLab } from "@/lib/enigma/store";

export function CertificatePage() {
  const { profile, ready } = useLab();
  const [verificationUrl, setVerificationUrl] = useState("");
  const [downloadError, setDownloadError] = useState("");
  const artworkRef = useRef<SVGSVGElement>(null);
  const verificationCode = profile.verificationCode ?? "";
  const complete = labs.every((lab) => profile.done.includes(lab.id));
  const approved = Boolean(profile.approvedAt);
  const chainPublished = Boolean(
    profile.txHash && profile.tokenId && profile.polygonContractAddress && profile.polygonNetwork,
  );
  const chainName = profile.polygonNetwork
    ? polygonNetworkInfo(profile.polygonNetwork).name
    : "blockchain";
  const digest =
    profile.completedAt && verificationCode
      ? certificateDigest({
          first: profile.first,
          last: profile.last,
          completedAt: profile.completedAt,
          verificationCode,
        })
      : "";

  useEffect(() => {
    if (!verificationCode) return;
    setVerificationUrl(
      certificateVerificationUrl({
        baseUrl: window.location.origin,
        verificationCode,
        network: profile.polygonNetwork,
        contractAddress: profile.polygonContractAddress,
        txHash: chainPublished ? profile.txHash : undefined,
      }),
    );
  }, [
    verificationCode,
    profile.polygonNetwork,
    profile.polygonContractAddress,
    profile.txHash,
    chainPublished,
  ]);

  if (!ready)
    return (
      <div className="tool-card" aria-busy="true">
        Po ngarkohet progresi…
      </div>
    );
  if (!complete || !approved)
    return (
      <>
        <div className="page-heading">
          <div>
            <span className="eyebrow">CERTIFIKATA JOTE</span>
            <h1>Një hap larg</h1>
            <p>Përfundo laboratorët dhe prit miratimin e ligjëruesit.</p>
          </div>
        </div>
        <section className="tool-card certificate-progress">
          <div className="certificate-progress-icon">
            <Award />
          </div>
          <div>
            <span className="eyebrow">PROGRESI I KURSIT</span>
            <h2>
              {profile.done.filter((id) => labs.some((lab) => lab.id === id)).length}/7 laboratorë
            </h2>
            <div className="progress-track">
              <span
                style={{
                  width: `${Math.min(100, (profile.done.filter((id) => labs.some((lab) => lab.id === id)).length / 7) * 100)}%`,
                }}
              />
            </div>
            <p>
              {approved
                ? "Të gjithë laboratorët janë përfunduar."
                : "Në pritje të miratimit nga ligjëruesi"}
            </p>
          </div>
        </section>
      </>
    );

  const approvedDate = new Date(profile.approvedAt ?? "").toLocaleDateString("sq-AL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const certificateDate = profile.issuedAt
    ? new Date(Number(profile.issuedAt) * 1000).toLocaleDateString("sq-AL", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : approvedDate;

  function downloadMetadata() {
    if (
      !profile.polygonNetwork ||
      !profile.polygonContractAddress ||
      !profile.tokenId ||
      !profile.txHash
    )
      return;
    const metadata = {
      ...certificateMetadata({
        studentName: `${profile.first} ${profile.last}`,
        program: "Blockchain Fundamentals",
        verificationCode,
        network: profile.polygonNetwork,
        contractAddress: profile.polygonContractAddress,
        verificationUrl,
      }),
      verificationCode,
      tokenId: profile.tokenId,
      txHash: profile.txHash,
      contractAddress: profile.polygonContractAddress,
      network: profile.polygonNetwork,
      issuedAt: profile.issuedAt
        ? new Date(Number(profile.issuedAt) * 1000).toISOString()
        : (profile.approvedAt ?? profile.completedAt),
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(metadata, null, 2)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `enigma-certificate-${verificationCode}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function downloadPng() {
    setDownloadError("");
    try {
      await downloadCertificatePng(
        artworkRef.current,
        `enigma-certificate-${verificationCode}.png`,
      );
    } catch (cause) {
      setDownloadError(cause instanceof Error ? cause.message : "PNG-ja nuk mund të shkarkohej.");
    }
  }

  function downloadSvg() {
    setDownloadError("");
    try {
      downloadCertificateSvg(artworkRef.current, `enigma-certificate-${verificationCode}.svg`);
    } catch (cause) {
      setDownloadError(cause instanceof Error ? cause.message : "SVG-ja nuk mund të shkarkohej.");
    }
  }

  return (
    <>
      <div className="page-heading certificate-toolbar">
        <div>
          <span className="eyebrow">CERTIFIKATA JOTE</span>
          <h1>Arritje e merituar</h1>
          <p>
            {chainPublished
              ? `Certifikata jote është publikuar dhe verifikohet në ${chainName}.`
              : "Certifikata jote e përfundimit të kursit."}
          </p>
        </div>
        <div className="certificate-download-actions">
          <Button variant="outline" onClick={downloadSvg}>
            <FileType />
            SVG
          </Button>
          <Button variant="outline" onClick={() => void downloadPng()}>
            <Download />
            PNG
          </Button>
          <Button variant="outline" onClick={downloadMetadata} disabled={!chainPublished}>
            <FileJson />
            JSON
          </Button>
          <Button onClick={() => window.print()}>
            <Printer />
            Printo
          </Button>
        </div>
      </div>
      {downloadError && (
        <p className="instructor-notice" role="alert">
          {downloadError}
        </p>
      )}
      <article className="certificate" aria-label="Certifikatë e përfundimit">
        <CertificateArtwork
          ref={artworkRef}
          studentName={`${profile.first} ${profile.last}`}
          program="Blockchain Fundamentals"
          issuedAt={certificateDate}
          verificationCode={verificationCode}
          verificationUrl={verificationUrl}
          txHash={chainPublished ? profile.txHash : undefined}
          tokenId={chainPublished ? profile.tokenId : undefined}
        />
        {digest && (
          <p className="certificate-digest">
            <span className="eyebrow">HASH SHA-256 I CERTIFIKATËS</span>
            <code>{digest}</code>
          </p>
        )}
        {chainPublished && profile.txHash && profile.polygonNetwork && (
          <a
            className="chain-proof-link"
            href={polygonTransactionUrl(profile.polygonNetwork, profile.txHash)}
            target="_blank"
            rel="noreferrer"
          >
            Shiko transaksionin në {polygonNetworkInfo(profile.polygonNetwork).name}
          </a>
        )}
      </article>
    </>
  );
}
