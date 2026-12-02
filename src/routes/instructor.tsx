import { createFileRoute } from "@tanstack/react-router";
import { InstructorPanel } from "@/components/enigma/InstructorPanel";
import { InstructorAccess } from "@/components/enigma/InstructorAccess";
import { pageHead } from "@/lib/enigma/meta";
import { useLab } from "@/lib/enigma/store";

export const Route = createFileRoute("/instructor")({
  head: () => pageHead("Paneli i ligjëruesit", "Menaxho studentët dhe pyetjet e laboratorëve."),
  component: InstructorRoute,
});

function InstructorRoute() {
  const { data } = useLab();
  return data.role === "instructor" ? <InstructorPanel /> : <InstructorAccess />;
}
