"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { safeNextPath } from "@/lib/safe-next-path";

const MIN_PASSWORD_LENGTH = 8;
const inputStyle = "mt-1.5 h-11 w-full rounded-lg border border-edge bg-panel px-3 text-sm text-ink outline-none focus:border-beam focus:ring-2 focus:ring-beam/40";
const primaryButton = "h-11 w-full rounded-lg bg-lamp text-sm font-semibold text-night hover:bg-lamp-bright disabled:opacity-60";

const subscribeToNothing = () => () => {};
/** Set when a Google sign-in was sent here to be offered a password. */
const readNext = () => new URLSearchParams(window.location.search).get("next");
const readServerNext = () => null;

export default function SetPasswordPage() {
  const { user, loading } = useAuth();
  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-line bg-panel p-6 shadow-sm sm:p-8">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-glow text-beam"><KeyRound size={20} /></span>
        <h1 className="mt-4 text-2xl font-bold text-ink">Set your password</h1>
        {loading ? <p role="status" className="mt-3 text-sm text-faint">Checking your account…</p> : user ? <NewPasswordForm email={user.email} /> : <RequestLinkForm />}
      </div>
    </div>
  );
}

function Message({ kind, children }: { kind: "error" | "success"; children: React.ReactNode }) {
  const isError = kind === "error";
  const Icon = isError ? AlertCircle : CheckCircle2;
  return <p role={isError ? "alert" : "status"} className={`flex gap-2 rounded-lg border p-3 text-sm ${isError ? "border-bad/40 bg-bad/12 text-bad" : "border-good/40 bg-good/12 text-good"}`}><Icon size={17} className="mt-0.5 shrink-0" /><span>{children}</span></p>;
}

function NewPasswordForm({ email }: { email: string }) {
  const { setPassword, skipPassword } = useAuth();
  const router = useRouter();
  const next = useSyncExternalStore(subscribeToNothing, readNext, readServerNext);
  const [value, setValue] = useState("");
  const [repeat, setRepeat] = useState("");
  const [shown, setShown] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (value !== repeat) { setError("The two passwords do not match."); return; }
    setError(null);
    setSaving(true);
    const result = await setPassword(value);
    setSaving(false);
    if (result.error) setError(result.error);
    else setSaved(true);
  };

  if (saved) return <div className="mt-5 space-y-4"><Message kind="success">Password saved. You can now sign in with {email} and this password. Google sign-in, if you use it, still works too.</Message><Link href={safeNextPath(next)} className={`${primaryButton} grid place-items-center`}>Continue</Link></div>;

  return (
    <form onSubmit={save} className="mt-2 space-y-4">
      {next && <p className="text-sm text-soft">You are signed in with Google. Add a password and you can use either one next time.</p>}
      <p className="text-sm text-soft">For <strong className="text-ink">{email}</strong>. Use at least {MIN_PASSWORD_LENGTH} characters.</p>
      {error && <Message kind="error">{error}</Message>}
      <input type="email" value={email} readOnly hidden autoComplete="username" />
      <div>
        <label htmlFor="new-password" className="text-sm font-medium text-ink">New password</label>
        <div className="relative">
          <input id="new-password" type={shown ? "text" : "password"} required minLength={MIN_PASSWORD_LENGTH} autoComplete="new-password" value={value} onChange={(event) => setValue(event.target.value)} className={`${inputStyle} pr-11`} />
          <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? "Hide password" : "Show password"} className="absolute right-3 top-5 text-faint hover:text-ink">{shown ? <EyeOff size={17} /> : <Eye size={17} />}</button>
        </div>
      </div>
      <div>
        <label htmlFor="repeat-password" className="text-sm font-medium text-ink">Repeat password</label>
        <input id="repeat-password" type={shown ? "text" : "password"} required autoComplete="new-password" value={repeat} onChange={(event) => setRepeat(event.target.value)} className={inputStyle} />
      </div>
      <button type="submit" disabled={saving} className={primaryButton}>{saving ? "Saving…" : "Save password"}</button>
      {next && <button type="button" disabled={saving} onClick={async () => { setSaving(true); await skipPassword(); router.push(safeNextPath(next)); }} className="h-10 w-full rounded-lg text-sm font-medium text-soft hover:bg-raised disabled:opacity-60">Skip for now</button>}
    </form>
  );
}

function RequestLinkForm() {
  const { sendPasswordLink, signInWithGoogle } = useAuth();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<{ error: string | null }>, onSuccess?: () => void) => {
    setError(null);
    setBusy(true);
    const result = await action();
    setBusy(false);
    if (result.error) setError(result.error);
    else onSuccess?.();
  };

  return (
    <div className="mt-2 space-y-5">
      {error && <Message kind="error">{error}</Message>}
      <section>
        <h2 className="text-sm font-semibold text-ink">Signed up with Google?</h2>
        <p className="mt-1 text-sm text-soft">Continue with Google, then choose a password on the next screen.</p>
        <button type="button" disabled={busy} onClick={() => void run(() => signInWithGoogle("/set-password"))} className="mt-3 h-11 w-full rounded-lg border border-edge text-sm font-semibold text-ink hover:bg-raised disabled:opacity-60">Continue with Google</button>
      </section>
      <section className="border-t border-line pt-5">
        <h2 className="text-sm font-semibold text-ink">Forgot your password?</h2>
        {sent ? <div className="mt-3"><Message kind="success">If this email has an account, a link is on its way. Check spam too, and open it in this browser.</Message></div> : (
          <form onSubmit={(event) => { event.preventDefault(); void run(() => sendPasswordLink(email), () => setSent(true)); }} className="mt-3 space-y-3">
            <div><label htmlFor="reset-email" className="text-sm font-medium text-ink">Email address</label><input id="reset-email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={inputStyle} /></div>
            <button type="submit" disabled={busy} className={primaryButton}>Email me a link</button>
          </form>
        )}
      </section>
      <Link href="/login" className="block text-center text-sm font-medium text-beam hover:underline">Back to sign in</Link>
    </div>
  );
}
