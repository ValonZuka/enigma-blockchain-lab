import { createFileRoute } from "@tanstack/react-router";
import { SignIn } from "@/components/enigma/SignIn";
import { pageHead } from "@/lib/enigma/meta";

export const Route = createFileRoute("/signup")({
  head: () =>
    pageHead("Krijo profilin", "Krijo profilin, zgjidh partnerin dhe nis aventurën blockchain."),
  component: SignIn,
});
