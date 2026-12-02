// @vitest-environment node
import { describe, expect, it } from "vitest";
import { merkleHashes, sha256 } from "@/lib/enigma/crypto";

describe("playground hashing tools", () => {
  it("calculates standard SHA-256 digests", () => {
    expect(sha256("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  it("builds a Merkle tree and updates the root when a leaf changes", () => {
    const tree = merkleHashes(["Tx1", "Tx2", "Tx3", "Tx4"]);
    const changedTree = merkleHashes(["Tx1", "Tx2", "Tx3", "TX4"]);

    expect(tree).toHaveLength(7);
    expect(tree.slice(0, 4)).toEqual(["Tx1", "Tx2", "Tx3", "Tx4"].map(sha256));
    expect(tree[6]).not.toBe(changedTree[6]);
  });

  it("duplicates an unpaired leaf when building the next tree level", () => {
    const tree = merkleHashes(["Tx1", "Tx2", "Tx3"]);

    expect(tree).toHaveLength(6);
    expect(tree[3]).toBe(sha256(`${sha256("Tx1")}${sha256("Tx2")}`));
    expect(tree[4]).toBe(sha256(`${sha256("Tx3")}${sha256("Tx3")}`));
  });
});
