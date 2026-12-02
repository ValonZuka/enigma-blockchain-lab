import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { updateStudentProfile, verifyStudentPin } from "@/lib/enigma/server";
import { useLab } from "@/lib/enigma/store";
import { Character, characters } from "./Character";

export function ProfileSettings() {
  const { data, profile, updateProfile } = useLab();
  const [open, setOpen] = useState(false);
  const [verified, setVerified] = useState(false);
  const [pin, setPin] = useState("");
  const [first, setFirst] = useState(profile.first);
  const [last, setLast] = useState(profile.last);
  const [nickname, setNickname] = useState(profile.nickname);
  const [character, setCharacter] = useState(profile.character);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (data.role !== "student") {
    return (
      <span className="topbar-avatar" aria-label="Profili i studentit">
        <Character kind={profile.character} size="small" />
      </span>
    );
  }

  function changeOpen(nextOpen: boolean) {
    setOpen(nextOpen);
    setError("");
    if (nextOpen) {
      setVerified(false);
      setPin("");
      setFirst(profile.first);
      setLast(profile.last);
      setNickname(profile.nickname);
      setCharacter(profile.character);
    }
  }

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await verifyStudentPin({ data: { pin } });
      setVerified(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "PIN-i nuk mund të verifikohej.");
    } finally {
      setBusy(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const updated = await updateStudentProfile({
        data: { pin, first, last, nickname, character },
      });
      updateProfile(() => updated, profile.id);
      changeOpen(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Profili nuk mund të ruhej.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="topbar-avatar"
          aria-label="Ndrysho profilin"
          title="Ndrysho profilin"
        >
          <Character kind={profile.character} size="small" />
        </Button>
      </DialogTrigger>
      <DialogContent className="profile-settings-dialog">
        <DialogHeader>
          <DialogTitle>Profili yt</DialogTitle>
          <DialogDescription>
            Konfirmo PIN-in për të ndryshuar emrin, pseudonimin ose karakterin.
          </DialogDescription>
        </DialogHeader>
        {!verified ? (
          <form className="profile-settings-form" onSubmit={(event) => void unlock(event)}>
            <label htmlFor="profile-pin">PIN-i yt · 4 shifra</label>
            <Input
              id="profile-pin"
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
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" disabled={busy}>
              {busy ? "Duke verifikuar…" : "Hap editimin"}
            </Button>
          </form>
        ) : (
          <form className="profile-settings-form" onSubmit={(event) => void save(event)}>
            <label>
              Emri
              <Input
                required
                maxLength={50}
                value={first}
                onChange={(event) => setFirst(event.target.value)}
              />
            </label>
            <label>
              Mbiemri
              <Input
                required
                maxLength={50}
                value={last}
                onChange={(event) => setLast(event.target.value)}
              />
            </label>
            <label>
              Pseudonimi
              <Input
                required
                minLength={2}
                maxLength={24}
                pattern="(?:[A-Za-z0-9]|-|_){2,24}"
                autoComplete="username"
                value={nickname}
                onChange={(event) => setNickname(event.target.value)}
              />
            </label>
            <fieldset className="profile-character-picker">
              <legend>Zgjidh karakterin</legend>
              {characters.map((name, index) => (
                <Button
                  key={name}
                  type="button"
                  variant="outline"
                  className={character === index ? "selected" : ""}
                  aria-pressed={character === index}
                  onClick={() => setCharacter(index)}
                >
                  <Character kind={index} size="small" decorative />
                  <span>{name}</span>
                </Button>
              ))}
            </fieldset>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="profile-settings-actions">
              <Button type="button" variant="ghost" onClick={() => changeOpen(false)}>
                Anulo
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? "Duke ruajtur…" : "Ruaj ndryshimet"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
