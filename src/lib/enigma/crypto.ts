import { sha256 as ethersSha256 } from "ethers";

export function sha256(text: string) {
  const bytes = Array.from(new TextEncoder().encode(text), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return ethersSha256(`0x${bytes}`).slice(2);
}

export function merkleHashes(transactions: string[]) {
  if (transactions.length === 0) return [];
  const hashes = transactions.map(sha256);
  const nodes = [...hashes];
  let level = hashes;
  while (level.length > 1) {
    const next: string[] = [];
    for (let index = 0; index < level.length; index += 2) {
      const left = level[index] ?? "";
      const right = level[index + 1] ?? left;
      next.push(sha256(`${left}${right}`));
    }
    nodes.push(...next);
    level = next;
  }
  return nodes;
}
