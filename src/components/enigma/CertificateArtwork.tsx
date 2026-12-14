import { forwardRef, useEffect, useState } from "react";
import QRCode from "qrcode";
import logoUrl from "../main/png-crops/aquilynx-app-icon.png";
import signatureUrl from "../../../cert/signature (1).png";

type CertificateArtworkProps = {
  studentName: string;
  program: string;
  issuedAt: string;
  verificationCode: string;
  verificationUrl: string;
  txHash?: string;
  tokenId?: string;
};

async function loadAsset(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Një nga asetet e certifikatës nuk u ngarkua.");
  const asset = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Aseti i certifikatës nuk mund të lexohej."));
    };
    reader.onerror = () => reject(new Error("Aseti i certifikatës nuk mund të lexohej."));
    reader.readAsDataURL(asset);
  });
}

export const CertificateArtwork = forwardRef<SVGSVGElement, CertificateArtworkProps>(
  function CertificateArtwork(
    { studentName, program, issuedAt, verificationCode, verificationUrl, txHash, tokenId },
    ref,
  ) {
    const [images, setImages] = useState<{ logo: string; signature: string }>({
      logo: "",
      signature: "",
    });
    const [qrCode, setQrCode] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
      let active = true;
      Promise.all([loadAsset(logoUrl), loadAsset(signatureUrl)])
        .then(([logo, signature]) => {
          if (active) setImages({ logo, signature });
        })
        .catch((cause: unknown) => {
          if (active)
            setError(
              cause instanceof Error ? cause.message : "Asetet e certifikatës nuk u ngarkuan.",
            );
        });
      return () => {
        active = false;
      };
    }, []);

    useEffect(() => {
      let active = true;
      if (!verificationUrl) {
        setQrCode("");
        return () => {
          active = false;
        };
      }
      QRCode.toDataURL(verificationUrl, { width: 360, margin: 1, errorCorrectionLevel: "H" })
        .then((dataUrl) => {
          if (active) setQrCode(dataUrl);
        })
        .catch((cause: unknown) => {
          if (active)
            setError(cause instanceof Error ? cause.message : "QR kodi nuk mund të krijohej.");
        });
      return () => {
        active = false;
      };
    }, [verificationUrl]);

    return (
      <div className="certificate-artwork-wrap">
        <svg
          ref={ref}
          className="certificate-artwork"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 1200 850"
          role="img"
          aria-label={`Certifikatë për ${studentName}`}
        >
          <defs>
            <linearGradient id="certificateFrame" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="50%" stopColor="#7c5cff" />
              <stop offset="100%" stopColor="#f4b740" />
            </linearGradient>
            <linearGradient id="certificateName" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f4b740" />
              <stop offset="100%" stopColor="#ffe7a3" />
            </linearGradient>
            <pattern id="certificateGrid" width="38" height="38" patternUnits="userSpaceOnUse">
              <path
                d="M 38 0 L 0 0 0 38"
                fill="none"
                stroke="#fff"
                strokeOpacity=".055"
                strokeWidth="1"
              />
            </pattern>
            <filter id="certificateLogoGlow" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="10" />
            </filter>
          </defs>
          <rect width="1200" height="850" fill="#101722" />
          <rect width="1200" height="850" fill="url(#certificateGrid)" />
          <path
            d="M56 30h1088l26 26v738l-26 26H56l-26-26V56z"
            fill="none"
            stroke="url(#certificateFrame)"
            strokeWidth="3"
          />
          <path
            d="M68 43h1064l25 25v714l-25 25H68l-25-25V68z"
            fill="none"
            stroke="#415064"
            strokeWidth="1.5"
          />
          <rect x="554" y="52" width="92" height="92" rx="22" fill="#202c39" />
          <circle
            cx="600"
            cy="98"
            r="23"
            fill="#fff"
            fillOpacity=".75"
            filter="url(#certificateLogoGlow)"
          />
          <image
            href={images.logo}
            x="558"
            y="56"
            width="84"
            height="84"
            preserveAspectRatio="xMidYMid meet"
          />
          <text
            x="600"
            y="174"
            textAnchor="middle"
            fontFamily="monospace"
            fontSize="14"
            fontWeight="700"
            letterSpacing="4"
            fill="#55dfb0"
          >
            AQUILYNX BLOCKCHAIN LAB · CERTIFIKATË E PËRFUNDIMIT
          </text>
          <text
            x="600"
            y="240"
            textAnchor="middle"
            fontFamily="Georgia, serif"
            fontSize="55"
            fontWeight="700"
            fill="#fff"
          >
            Certifikatë
          </text>
          <path d="M328 277h544l12 13-12 13H328l-12-13z" fill="#202c39" stroke="#7c5cff" />
          <text
            x="600"
            y="294"
            textAnchor="middle"
            fontFamily="monospace"
            fontSize="12"
            letterSpacing="2"
            fill="#e4dcff"
          >
            {txHash
              ? "E PUBLIKUAR DHE E VERIFIKUESHME NË POLYGON"
              : "E LËSHUAR NGA AQUILYNX BLOCKCHAIN LAB"}
          </text>
          <text
            x="600"
            y="354"
            textAnchor="middle"
            fontFamily="Georgia, serif"
            fontSize="19"
            fill="#b9c3cf"
          >
            Kjo certifikatë i jepet me nderim
          </text>
          <text
            x="600"
            y="423"
            textAnchor="middle"
            fontFamily="Georgia, serif"
            fontSize="50"
            fontWeight="700"
            fill="url(#certificateName)"
          >
            {studentName}
          </text>
          <path d="M260 450h680" stroke="#415064" />
          <path d="m594 450 6-6 6 6-6 6z" fill="#55dfb0" />
          <text
            x="600"
            y="489"
            textAnchor="middle"
            fontFamily="Georgia, serif"
            fontSize="17"
            fill="#b9c3cf"
          >
            për përfundimin me sukses të programit
          </text>
          <text
            x="600"
            y="526"
            textAnchor="middle"
            fontFamily="Georgia, serif"
            fontSize="26"
            fontWeight="700"
            fill="#fff"
          >
            {program}
          </text>
          <image
            href={images.signature}
            x="105"
            y="566"
            width="230"
            height="76"
            preserveAspectRatio="xMidYMid meet"
          />
          <path d="M100 652h250" stroke="#64748b" strokeWidth="1.5" />
          <text
            x="100"
            y="679"
            fontFamily="Georgia, serif"
            fontSize="17"
            fontWeight="700"
            fill="#fff"
          >
            Ligjëruesi
          </text>
          <text x="100" y="701" fontFamily="monospace" fontSize="13" fill="#55dfb0">
            Aquilynx Blockchain Lab
          </text>
          <text
            x="440"
            y="578"
            fontFamily="monospace"
            fontSize="11"
            fontWeight="700"
            letterSpacing="2"
            fill="#b89cff"
          >
            DATA E LËSHIMIT
          </text>
          <text
            x="440"
            y="604"
            fontFamily="Georgia, serif"
            fontSize="17"
            fontWeight="700"
            fill="#fff"
          >
            {issuedAt}
          </text>
          <text
            x="440"
            y="640"
            fontFamily="monospace"
            fontSize="11"
            fontWeight="700"
            letterSpacing="2"
            fill="#b89cff"
          >
            KODI I VERIFIKIMIT
          </text>
          <text
            x="440"
            y="666"
            fontFamily="monospace"
            fontSize="16"
            fontWeight="700"
            letterSpacing="2"
            fill="#55dfb0"
          >
            {verificationCode}
          </text>
          <text x="440" y="699" fontFamily="monospace" fontSize="12" fill="#e1c66b">
            {tokenId ? `TOKEN ID #${tokenId}` : ""}
          </text>
          <rect
            x="922"
            y="548"
            width="154"
            height="154"
            rx="8"
            fill="#fff"
            stroke="#55dfb0"
            strokeWidth="2"
          />
          {qrCode && <image href={qrCode} x="934" y="560" width="130" height="130" />}
          <text
            x="999"
            y="725"
            textAnchor="middle"
            fontFamily="monospace"
            fontSize="11"
            fontWeight="700"
            letterSpacing="2"
            fill="#55dfb0"
          >
            SKANO PËR VERIFIKIM
          </text>
          {txHash && (
            <>
              <text
                x="100"
                y="756"
                fontFamily="monospace"
                fontSize="10"
                fontWeight="700"
                letterSpacing="2"
                fill="#b89cff"
              >
                TRANSAKSIONI POLYGON
              </text>
              <text x="100" y="778" fontFamily="monospace" fontSize="11" fill="#9ddcff">
                {txHash}
              </text>
            </>
          )}
        </svg>
        {error && (
          <p className="certificate-artwork-error" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  },
);
