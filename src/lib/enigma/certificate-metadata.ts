import { polygonNetworkInfo, type PolygonNetwork } from "@/lib/enigma/polygon";

export type CertificateMetadataInput = {
  studentName: string;
  program: string;
  verificationCode: string;
  network: PolygonNetwork;
  contractAddress: string;
  verificationUrl: string;
};

export function certificateVerificationUrl({
  baseUrl,
  verificationCode,
  network,
  contractAddress,
  txHash,
}: {
  baseUrl: string;
  verificationCode: string;
  network?: PolygonNetwork;
  contractAddress?: string;
  txHash?: string;
}) {
  const url = new URL(`/verify/${encodeURIComponent(verificationCode)}`, baseUrl);
  if (network) url.searchParams.set("network", network);
  if (contractAddress) url.searchParams.set("contract", contractAddress);
  if (txHash) url.searchParams.set("tx", txHash);
  return url.toString();
}

export function certificateMetadata(input: CertificateMetadataInput) {
  return {
    name: `Certifikatë Aquilynx Blockchain Lab — ${input.studentName}`,
    description: `Certifikatë e përfundimit të programit ${input.program}. Verifikimi kryhet publikisht në ${polygonNetworkInfo(input.network).name}.`,
    external_url: input.verificationUrl,
    attributes: [
      { trait_type: "Studenti", value: input.studentName },
      { trait_type: "Programi", value: input.program },
      { trait_type: "Kodi i verifikimit", value: input.verificationCode },
      { trait_type: "Rrjeti", value: input.network },
      { trait_type: "Adresa e kontratës", value: input.contractAddress },
    ],
  };
}

export function certificateMetadataUri(input: CertificateMetadataInput) {
  return `data:application/json,${encodeURIComponent(JSON.stringify(certificateMetadata(input)))}`;
}
