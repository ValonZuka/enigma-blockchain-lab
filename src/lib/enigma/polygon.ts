import {
  BrowserProvider,
  Contract,
  FallbackProvider,
  JsonRpcProvider,
  isAddress,
  sha256,
  toUtf8Bytes,
} from "ethers";

export type PolygonNetwork = "sepolia" | "amoy" | "polygon";

const NETWORKS = {
  sepolia: {
    chainId: 11_155_111n,
    chainHex: "0xaa36a7",
    name: "Ethereum Sepolia",
    rpcUrl: "https://1rpc.io/sepolia",
    rpcUrls: ["https://1rpc.io/sepolia", "https://ethereum-sepolia-rpc.publicnode.com"],
    explorerUrl: "https://sepolia.etherscan.io",
    nativeCurrency: { name: "Sepolia Ether", symbol: "ETH", decimals: 18 },
  },
  amoy: {
    chainId: 80_002n,
    chainHex: "0x13882",
    name: "Polygon Amoy",
    rpcUrl: "https://polygon-amoy-bor-rpc.publicnode.com",
    explorerUrl: "https://amoy.polygonscan.com",
    nativeCurrency: { name: "POL", symbol: "POL", decimals: 18 },
  },
  polygon: {
    chainId: 137n,
    chainHex: "0x89",
    name: "Polygon Mainnet",
    rpcUrl: "https://polygon-bor-rpc.publicnode.com",
    explorerUrl: "https://polygonscan.com",
    nativeCurrency: { name: "POL", symbol: "POL", decimals: 18 },
  },
} satisfies Record<
  PolygonNetwork,
  {
    chainId: bigint;
    chainHex: string;
    name: string;
    rpcUrl: string;
    rpcUrls?: string[];
    explorerUrl: string;
    nativeCurrency: { name: string; symbol: string; decimals: number };
  }
>;

export const DEFAULT_CERTIFICATE_CONTRACT_ADDRESS = "0x5730db4767c9f328a6eb362e14cd053eadd4cf8a";
export const DEFAULT_CERTIFICATE_NETWORK: PolygonNetwork = "sepolia";

const REGISTRY_ABI = [
  "function anchorCertificate(bytes32 certificateId, bytes32 studentHash, uint64 completedAt)",
];

const CERTIFICATE_ABI = [
  "function owner() view returns (address)",
  "function codeExists(string verificationCode) view returns (bool)",
  "function issueCertificate(address studentWallet, string studentName, string program, string verificationCode, string tokenURI) returns (uint256 tokenId)",
  "function tokenIdForCode(string verificationCode) view returns (uint256 tokenId)",
  "function certificates(uint256 tokenId) view returns (string studentName, string program, uint64 issuedAt, string verificationCode, address studentWallet, bool valid)",
  "function tokenURI(uint256 tokenId) view returns (string)",
  "event CertificateIssued(uint256 indexed tokenId, address indexed studentWallet, string studentName, string verificationCode, uint64 issuedAt)",
];

const ACADEMY_CERTIFICATE_ABI = [
  "function owner() view returns (address)",
  "function codeExists(string verificationCode) view returns (bool)",
  "function issueCertificate(address studentWallet, string studentName, string program, string issueDate, string verificationCode, string uri) returns (uint256)",
  "function codeToTokenId(string verificationCode) view returns (uint256)",
  "function certificates(uint256 tokenId) view returns (string studentName, string program, string issueDate, string verificationCode, address studentWallet, bool valid)",
  "function tokenURI(uint256 tokenId) view returns (string)",
  "event CertificateIssued(uint256 indexed tokenId, address indexed studentWallet, string studentName, string verificationCode)",
];

const ERC721_READ_ABI = [
  "function ownerOf(uint256 tokenId) view returns (address)",
  "function tokenURI(uint256 tokenId) view returns (string)",
];

type ChainCertificate = {
  tokenId: string;
  studentWallet: string;
  studentName: string;
  program: string;
  issuedAt: number | null;
  verificationCode: string;
  valid: boolean;
  tokenURI: string;
};

type CertificateTokenMetadata = {
  verificationCode?: string;
  studentName?: string;
  program?: string;
  issuedAt?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizedKey(value: string) {
  return value
    .toLocaleLowerCase("sq-AL")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\s_-]+/g, "");
}

function stringField(record: Record<string, unknown>, names: string[]) {
  const keys = new Set(names.map(normalizedKey));
  const entry = Object.entries(record).find(
    ([key, value]) => keys.has(normalizedKey(key)) && typeof value === "string",
  );
  return typeof entry?.[1] === "string" ? entry[1] : undefined;
}

function metadataTimestamp(value?: string) {
  if (!value) return null;
  const numeric = Number(value);
  if (Number.isFinite(numeric) && numeric > 0)
    return Math.floor(numeric > 1_000_000_000_000 ? numeric / 1000 : numeric);
  const milliseconds = Date.parse(value);
  return Number.isFinite(milliseconds) && milliseconds > 0 ? Math.floor(milliseconds / 1000) : null;
}

export async function readCertificateTokenMetadata(
  tokenURI: string,
): Promise<CertificateTokenMetadata> {
  let json: string;
  if (tokenURI.startsWith("data:application/json")) {
    const commaIndex = tokenURI.indexOf(",");
    if (commaIndex < 0) throw new Error("Metadata e certifikatës ka një data URI të pavlefshme.");

    const header = tokenURI.slice(0, commaIndex).toLowerCase();
    const data = tokenURI.slice(commaIndex + 1);
    if (header.endsWith(";base64")) {
      const bytes = Uint8Array.from(atob(data), (character) => character.charCodeAt(0));
      json = new TextDecoder().decode(bytes);
    } else {
      json = decodeURIComponent(data);
    }
  } else if (tokenURI.startsWith("http://") || tokenURI.startsWith("https://")) {
    const response = await fetch(tokenURI);
    if (!response.ok) throw new Error(`Metadata e certifikatës nuk u lexua (${response.status}).`);
    json = await response.text();
  } else {
    throw new Error("Token URI i certifikatës nuk është data URI ose URL HTTP(S) e mbështetur.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error("Metadata e certifikatës nuk përmban JSON të vlefshëm.");
  }
  if (!isRecord(parsed)) throw new Error("Metadata e certifikatës nuk ka format JSON objekt.");

  const rawAttributes = parsed["attributes"];
  const attributes = Array.isArray(rawAttributes) ? rawAttributes.filter(isRecord) : [];
  const attributeValue = (labels: string[]) => {
    const acceptedLabels = new Set(labels.map(normalizedKey));
    const attribute = attributes.find((entry) => {
      const label =
        typeof entry["trait_type"] === "string"
          ? entry["trait_type"]
          : typeof entry["traitType"] === "string"
            ? entry["traitType"]
            : typeof entry["key"] === "string"
              ? entry["key"]
              : "";
      return acceptedLabels.has(normalizedKey(label));
    });
    return typeof attribute?.["value"] === "string" ? attribute["value"] : undefined;
  };

  const verificationCode =
    stringField(parsed, ["verificationCode"]) ??
    attributeValue(["verificationCode", "Kodi i verifikimit"]);
  const studentName =
    stringField(parsed, ["studentName"]) ?? attributeValue(["studentName", "Studenti"]);
  const program = stringField(parsed, ["program"]) ?? attributeValue(["program", "Programi"]);
  const issuedAt = stringField(parsed, ["issuedAt", "date"]) ?? attributeValue(["issuedAt"]);

  return {
    ...(verificationCode !== undefined ? { verificationCode } : {}),
    ...(studentName !== undefined ? { studentName } : {}),
    ...(program !== undefined ? { program } : {}),
    ...(issuedAt !== undefined ? { issuedAt } : {}),
  };
}

function certificateAbi(network: PolygonNetwork) {
  return network === "sepolia" ? ACADEMY_CERTIFICATE_ABI : CERTIFICATE_ABI;
}

function certificateReadProvider(network: PolygonNetwork) {
  const config = NETWORKS[network];
  const providerNetwork = { chainId: Number(config.chainId), name: config.name };
  if (network !== "sepolia")
    return new JsonRpcProvider(config.rpcUrl, providerNetwork, { staticNetwork: true });

  const providers = NETWORKS.sepolia.rpcUrls.map(
    (rpcUrl) => new JsonRpcProvider(rpcUrl, providerNetwork, { staticNetwork: true }),
  );
  return new FallbackProvider(
    providers.map((provider, index) => ({
      provider,
      priority: index + 1,
      stallTimeout: 1_000,
      weight: 1,
    })),
    providerNetwork,
    { quorum: 1 },
  );
}

async function readCertificate(
  contract: Contract,
  network: PolygonNetwork,
  verificationCode: string,
): Promise<ChainCertificate> {
  const tokenIdFunction = network === "sepolia" ? "codeToTokenId" : "tokenIdForCode";
  const tokenId = String(await contract.getFunction(tokenIdFunction)(verificationCode));
  const result = await contract.getFunction("certificates")(tokenId);
  const issueDate = String(result[2]);
  const issuedAt =
    network === "sepolia" ? Math.floor(new Date(issueDate).getTime() / 1000) : Number(issueDate);
  if (!Number.isFinite(issuedAt) || issuedAt <= 0)
    throw new Error("Data e lëshimit e ruajtur në kontratë nuk është valide.");
  const valid = result[5] === true;
  const tokenURI = valid ? String(await contract.getFunction("tokenURI")(tokenId)) : "";
  return {
    tokenId,
    studentWallet: String(result[4]),
    studentName: String(result[0]),
    program: String(result[1]),
    issuedAt,
    verificationCode: String(result[3]),
    valid,
    tokenURI,
  };
}

export function polygonNetworkInfo(network: PolygonNetwork) {
  return NETWORKS[network];
}

export function polygonTransactionUrl(network: PolygonNetwork, txHash: string) {
  return `${NETWORKS[network].explorerUrl}/tx/${txHash}`;
}

type EthereumProvider = {
  request: (request: { method: string; params?: unknown[] }) => Promise<unknown>;
};

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

async function switchToNetwork(provider: BrowserProvider, network: PolygonNetwork) {
  const config = NETWORKS[network];
  const chainParams = [
    {
      chainId: config.chainHex,
      chainName: config.name,
      nativeCurrency: config.nativeCurrency,
      rpcUrls: network === "sepolia" ? NETWORKS.sepolia.rpcUrls : [config.rpcUrl],
      blockExplorerUrls: [config.explorerUrl],
    },
  ];
  try {
    await provider.send("wallet_switchEthereumChain", [{ chainId: config.chainHex }]);
  } catch (error) {
    if ((error as { code?: number }).code !== 4902) throw error;
    await provider.send("wallet_addEthereumChain", chainParams);
    await provider.send("wallet_switchEthereumChain", [{ chainId: config.chainHex }]);
  }
}

export async function issueCertificateOnPolygon({
  network: selectedNetwork,
  contractAddress,
  studentWallet,
  studentName,
  program,
  verificationCode,
  tokenURI,
}: {
  network: PolygonNetwork;
  contractAddress: string;
  studentWallet: string;
  studentName: string;
  program: string;
  verificationCode: string;
  tokenURI: string;
}) {
  if (!window.ethereum) throw new Error("Instalo MetaMask për të publikuar certifikatën.");
  if (!isAddress(contractAddress)) throw new Error("Adresa e kontratës nuk është valide.");
  if (!isAddress(studentWallet))
    throw new Error("Adresa e wallet-it të studentit nuk është valide.");
  if (!studentName.trim() || !program.trim() || !verificationCode.trim() || !tokenURI.trim())
    throw new Error("Të dhënat e certifikatës janë të paplota.");

  const config = NETWORKS[selectedNetwork];
  let provider = new BrowserProvider(window.ethereum);
  let currentNetwork = await provider.getNetwork();
  if (currentNetwork.chainId !== config.chainId) {
    await switchToNetwork(provider, selectedNetwork);
    provider = new BrowserProvider(window.ethereum);
    currentNetwork = await provider.getNetwork();
  }
  if (currentNetwork.chainId !== config.chainId)
    throw new Error(`Zgjidh rrjetin ${config.name} në MetaMask.`);

  const signer = await provider.getSigner();
  const contract = new Contract(contractAddress, certificateAbi(selectedNetwork), signer);
  const owner = String(await contract.getFunction("owner")());
  if (owner.toLowerCase() !== (await signer.getAddress()).toLowerCase())
    throw new Error("Wallet-i i MetaMask nuk është pronari i kontratës së certifikatave.");
  if (await contract.getFunction("codeExists")(verificationCode))
    throw new Error("Ky kod verifikimi ekziston tashmë në kontratë.");

  const transaction =
    selectedNetwork === "sepolia"
      ? await contract.getFunction("issueCertificate")(
          studentWallet,
          studentName.trim(),
          program.trim(),
          new Date().toISOString(),
          verificationCode,
          tokenURI,
        )
      : await contract.getFunction("issueCertificate")(
          studentWallet,
          studentName.trim(),
          program.trim(),
          verificationCode,
          tokenURI,
        );
  const receipt = await transaction.wait();
  if (!receipt || receipt.status !== 1)
    throw new Error("Transaksioni i lëshimit nuk u konfirmua me sukses.");

  const issued = await readCertificate(contract, selectedNetwork, verificationCode);
  if (
    issued.studentWallet.toLowerCase() !== studentWallet.toLowerCase() ||
    issued.studentName !== studentName.trim() ||
    issued.program !== program.trim() ||
    issued.verificationCode !== verificationCode ||
    !issued.valid ||
    issued.tokenURI !== tokenURI
  )
    throw new Error("Të dhënat e kontratës nuk përputhen me certifikatën e aprovuar.");
  if (issued.issuedAt === null)
    throw new Error("Kontrata nuk ktheu datën e lëshimit të certifikatës.");

  return {
    txHash: String(transaction.hash),
    tokenId: issued.tokenId,
    issuedAt: String(issued.issuedAt),
  };
}

export async function verifyCertificateOnPolygon({
  network,
  contractAddress,
  verificationCode,
}: {
  network: PolygonNetwork;
  contractAddress: string;
  verificationCode: string;
}) {
  if (!isAddress(contractAddress)) throw new Error("Adresa e kontratës në QR nuk është valide.");
  if (!verificationCode.trim()) throw new Error("Kodi i verifikimit mungon.");

  const config = NETWORKS[network];
  const provider = certificateReadProvider(network);
  try {
    const actualNetwork = await provider.getNetwork();
    if (actualNetwork.chainId !== config.chainId)
      throw new Error(`RPC-ja nuk u lidh me rrjetin ${config.name}.`);
    if ((await provider.getCode(contractAddress)) === "0x")
      throw new Error(`Nuk ka kontratë të publikuar në adresën e dhënë në ${config.name}.`);
    const contract = new Contract(contractAddress, ERC721_READ_ABI, provider);
    const firstTokenId = network === "sepolia" ? 0 : 1;
    for (let tokenId = firstTokenId; tokenId <= 50; tokenId += 1) {
      let tokenURI: string;
      try {
        tokenURI = String(await contract.getFunction("tokenURI")(tokenId));
      } catch (cause) {
        if (
          typeof cause === "object" &&
          cause !== null &&
          "code" in cause &&
          cause.code === "CALL_EXCEPTION"
        )
          break;
        throw cause;
      }

      const metadata = await readCertificateTokenMetadata(tokenURI);
      if (metadata.verificationCode !== verificationCode) continue;

      const studentName = metadata.studentName?.trim();
      const program = metadata.program?.trim();
      if (!studentName || !program)
        throw new Error("Metadata e certifikatës nuk përmban emrin e studentit dhe programin.");

      const studentWallet = String(await contract.getFunction("ownerOf")(tokenId));
      return {
        tokenId: String(tokenId),
        studentWallet,
        studentName,
        program,
        issuedAt: metadataTimestamp(metadata.issuedAt),
        verificationCode,
        valid: true,
        tokenURI,
      };
    }
    throw new Error(`Ky kod nuk ekziston në certifikatat e ${config.name}.`);
  } finally {
    await provider.destroy();
  }
}

export async function anchorCertificateOnPolygon({
  network: selectedNetwork,
  registryAddress,
  certificateHash,
  studentId,
  completedAt,
}: {
  network: PolygonNetwork;
  registryAddress: string;
  certificateHash: string;
  studentId: string;
  completedAt: string;
}) {
  if (!window.ethereum) throw new Error("Instalo MetaMask për të publikuar certifikatën.");
  const config = NETWORKS[selectedNetwork];
  let provider = new BrowserProvider(window.ethereum);
  let network = await provider.getNetwork();
  if (network.chainId !== config.chainId) {
    await switchToNetwork(provider, selectedNetwork);
    provider = new BrowserProvider(window.ethereum);
    network = await provider.getNetwork();
  }
  if (network.chainId !== config.chainId) throw new Error(`Zgjidh rrjetin ${config.name}.`);

  const signer = await provider.getSigner();
  const registry = new Contract(registryAddress, REGISTRY_ABI, signer);
  const studentHash = sha256(toUtf8Bytes(studentId));
  const completedAtSeconds = Math.floor(new Date(completedAt).getTime() / 1000);
  if (!Number.isFinite(completedAtSeconds) || completedAtSeconds <= 0)
    throw new Error("Data e përfundimit mungon.");

  const transaction = await registry.getFunction("anchorCertificate")(
    certificateHash,
    studentHash,
    completedAtSeconds,
  );
  await transaction.wait();
  return transaction.hash as string;
}
