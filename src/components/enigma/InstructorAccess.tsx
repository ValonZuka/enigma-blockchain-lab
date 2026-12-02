import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNavigate } from "@tanstack/react-router";
import { instructorProfiles, loginInstructor } from "@/lib/enigma/server";
import { useLab } from "@/lib/enigma/store";

export function InstructorAccess() {
  const { update } = useLab();
  const navigate = useNavigate();
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await loginInstructor({ data: { pin } });
      const records = await instructorProfiles();
      update((current) => ({
        ...current,
        profiles: records.map((record) => record.profile),
        active: records[0]?.profile.id ?? "",
        role: "instructor",
      }));
      setPin("");
      navigate({ to: "/instructor" });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Hyrja dështoi. Provo përsëri.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="instructor-access-wrap">
      <div className="page-heading">
        <div>
          <span className="eyebrow">HYRJE PRIVATE</span>
          <h1>Hapësira e ligjëruesit</h1>
          <p>Shkruaj PIN-in privat për të hapur panelin e klasës.</p>
        </div>
      </div>
      <section className="tool-card instructor-access-card">
        <h2>Verifikimi i ligjëruesit</h2>
        <p className="muted-text">
          PIN-i shfaqet në terminal kur nis aplikacionin me <code>npm run classroom</code> ose{" "}
          <code>npm run classroom:dev</code>.
        </p>
        <p className="notice">Pas 3 tentativave të pasakta, hyrja bllokohet për 60 sekonda.</p>
        <form className="flex flex-col gap-4" onSubmit={submit}>
          <label htmlFor="instructor-pin">PIN-i i ligjëruesit · 4 shifra</label>
          <Input
            id="instructor-pin"
            type="password"
            inputMode="numeric"
            autoComplete="current-password"
            pattern="[0-9]{4}"
            maxLength={4}
            required
            value={pin}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))}
          />
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy}>
            {busy ? "Duke verifikuar…" : "Hyr në panel"}
          </Button>
        </form>
      </section>
    </div>
  );
}
