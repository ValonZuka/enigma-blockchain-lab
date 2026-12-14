import { describe, expect, it, vi } from "vitest";
import QRCode from "qrcode";
import {
  certificateMetadata,
  certificateMetadataUri,
  certificateVerificationUrl,
} from "@/lib/enigma/certificate-metadata";
import {
  DEFAULT_CERTIFICATE_CONTRACT_ADDRESS,
  DEFAULT_CERTIFICATE_NETWORK,
  polygonNetworkInfo,
  polygonTransactionUrl,
  readCertificateTokenMetadata,
} from "@/lib/enigma/polygon";

const details = {
  studentName: "Ana Berisha",
  program: "Blockchain Fundamentals",
  verificationCode: "0123456789ABCDEF",
  network: "sepolia" as const,
  contractAddress: "0x5730db4767c9f328a6eb362e14cd053eadd4cf8a",
  verificationUrl:
    "https://academy.example/verify/0123456789ABCDEF?network=sepolia&contract=0x5730db4767c9f328a6eb362e14cd053eadd4cf8a",
};

describe("Blockchain certificate metadata", () => {
  it("uses the supplied Sepolia deployment as the default chain configuration", () => {
    expect(DEFAULT_CERTIFICATE_NETWORK).toBe("sepolia");
    expect(DEFAULT_CERTIFICATE_CONTRACT_ADDRESS).toBe(details.contractAddress);
    expect(polygonNetworkInfo("sepolia")).toMatchObject({
      chainId: 11_155_111n,
      chainHex: "0xaa36a7",
      rpcUrl: "https://1rpc.io/sepolia",
      rpcUrls: ["https://1rpc.io/sepolia", "https://ethereum-sepolia-rpc.publicnode.com"],
      explorerUrl: "https://sepolia.etherscan.io",
    });
    expect(polygonTransactionUrl("sepolia", `0x${"b".repeat(64)}`)).toBe(
      `https://sepolia.etherscan.io/tx/0x${"b".repeat(64)}`,
    );
  });

  it("encodes the certificate details in an on-chain JSON token URI", () => {
    const uri = certificateMetadataUri(details);
    const metadata = JSON.parse(
      decodeURIComponent(uri.replace("data:application/json,", "")),
    ) as ReturnType<typeof certificateMetadata>;

    expect(uri).toMatch(/^data:application\/json,/);
    expect(metadata.name).toBe("Certifikatë Aquilynx Blockchain Lab — Ana Berisha");
    expect(metadata.name).toContain(details.studentName);
    expect(metadata.external_url).toBe(details.verificationUrl);
    expect(metadata.attributes).toContainEqual({
      trait_type: "Kodi i verifikimit",
      value: details.verificationCode,
    });
  });

  it("reads certificate fields from the ERC-721 token metadata attributes", async () => {
    await expect(
      readCertificateTokenMetadata(certificateMetadataUri(details)),
    ).resolves.toMatchObject({
      studentName: details.studentName,
      program: details.program,
      verificationCode: details.verificationCode,
    });
  });

  it("fetches JSON metadata from an HTTP token URI", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ verificationCode: details.verificationCode }),
    }));
    vi.stubGlobal("fetch", fetchMock);
    try {
      await expect(
        readCertificateTokenMetadata("https://metadata.example/certificate.json"),
      ).resolves.toMatchObject({ verificationCode: details.verificationCode });
      expect(fetchMock).toHaveBeenCalledWith("https://metadata.example/certificate.json");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("builds a verifiable QR destination with chain and transaction details", () => {
    const url = new URL(
      certificateVerificationUrl({
        baseUrl: "https://academy.example",
        verificationCode: details.verificationCode,
        network: details.network,
        contractAddress: details.contractAddress,
        txHash: `0x${"b".repeat(64)}`,
      }),
    );

    expect(url.pathname).toBe(`/verify/${details.verificationCode}`);
    expect(url.searchParams.get("network")).toBe("sepolia");
    expect(url.searchParams.get("contract")).toBe(details.contractAddress);
    expect(url.searchParams.get("tx")).toBe(`0x${"b".repeat(64)}`);
  });

  it("creates an actual QR SVG for the public verification URL", async () => {
    const svg = await QRCode.toString(details.verificationUrl, {
      type: "svg",
      errorCorrectionLevel: "H",
    });

    expect(svg).toContain("<svg");
    expect(svg).toContain("</svg>");
  });
});
