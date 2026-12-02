import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MerklePlayground } from "@/components/enigma/Playground";

vi.mock("@/lib/enigma/crypto", () => {
  const hash = (value: string) => `hash(${value})`;
  return {
    sha256: hash,
    merkleHashes: (transactions: string[]) => {
      let level = transactions.map(hash);
      const nodes = [...level];
      while (level.length > 1) {
        level = Array.from({ length: Math.ceil(level.length / 2) }, (_, index) => {
          const left = level[index * 2] ?? "";
          const right = level[index * 2 + 1] ?? left;
          return hash(`${left}${right}`);
        });
        nodes.push(...level);
      }
      return nodes;
    },
  };
});

describe("Merkle playground", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps the character-state colors and latest animation after rapid edits", () => {
    vi.useFakeTimers();
    const { container } = render(<MerklePlayground />);
    const input = screen.getByRole("textbox", { name: "Transaksioni 1" });
    const nodes = container.querySelectorAll(".merkle-node");
    const firstLeaf = nodes[0];
    if (!firstLeaf) throw new Error("Merkle leaf was not rendered");

    fireEvent.change(input, { target: { value: "" } });
    fireEvent.change(input, { target: { value: "Tx1 ndryshuar" } });

    act(() => {
      vi.advanceTimersByTime(699);
    });
    expect(firstLeaf).toHaveClass("boom");
    expect(firstLeaf).toHaveClass("tampered");

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(firstLeaf).not.toHaveClass("boom");
    expect(firstLeaf).toHaveClass("tampered");

    fireEvent.change(input, { target: { value: "Tx1" } });
    expect(firstLeaf).not.toHaveClass("tampered");
    expect(firstLeaf).toHaveClass("boom");

    act(() => {
      vi.advanceTimersByTime(700);
    });
    expect(firstLeaf).not.toHaveClass("boom");
    expect(firstLeaf).not.toHaveClass("tampered");
  });
});
