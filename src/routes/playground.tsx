import { createFileRoute } from "@tanstack/react-router";
import { Playground } from "@/components/enigma/Playground";
import { pageHead } from "@/lib/enigma/meta";
export const Route = createFileRoute("/playground")({
  head: () =>
    pageHead(
      "Playground",
      "Eksperimento me hash-e, mining, UTXO, ECDSA, gas, ABI dhe Escrow pas përfundimit të seancës përkatëse.",
    ),
  component: Playground,
});
