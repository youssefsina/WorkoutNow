"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Cloud, Eye, EyeOff, KeyRound, Loader2, LogOut, Smartphone, ShieldCheck } from "lucide-react";
import { useAuth } from "@/store/auth";
import { useLog } from "@/store/log";
import { cloudEnabled } from "@/lib/supabase";

/** Optional account: backs up the log and profile and syncs them across devices. */
export default function AccountCard() {
  const { user, ready, recovering, signIn, signUp, signOut, resetPassword, updatePassword } = useAuth();
  const local = useLog((s) => s.sessions.length);
  const unsynced = useLog((s) => s.sessions.filter((x) => !x.synced).length);
  const lastSync = useLog((s) => s.lastSync);
  const syncing = useLog((s) => s.syncing);
  const [mode, setMode] = useState<"in" | "up" | "forgot">("in");
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (!cloudEnabled) {
    return (
      <div className="card p-5 sm:p-6">
        <div className="flex items-center gap-2 font-medium">
          <Smartphone size={16} className="text-muted" /> Stored on this device
        </div>
        <p className="mt-2 text-sm text-muted">
          No account needed. This deployment runs without cloud sync, so everything stays in this browser. Use Export below to keep
          a backup.
        </p>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    if (mode === "forgot") {
      const err = await resetPassword(email);
      setBusy(false);
      if (err) return toast.error(err);
      setNotice("If that email has an account, a reset link is on its way. Open it on this device.");
      return;
    }
    if (mode === "in") {
      const err = await signIn(email, password);
      setBusy(false);
      if (err) return toast.error(err);
      toast.success("Signed in. Syncing your data.");
    } else {
      const { error, needsConfirm } = await signUp(email, password);
      setBusy(false);
      if (error) return toast.error(error);
      if (needsConfirm) setNotice("Check your inbox to confirm your email, then sign in.");
      else toast.success("Account created. Syncing your data.");
    }
  };

  if (user && recovering) {
    return (
      <form
        className="card p-5 sm:p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const err = await updatePassword(password);
          setBusy(false);
          if (err) return toast.error(err);
          setPassword("");
          toast.success("Password updated");
        }}
      >
        <div className="flex items-center gap-2 font-display text-lg font-semibold">
          <KeyRound size={18} /> Set a new password
        </div>
        <p className="mt-1 text-sm text-muted">For {user.email}</p>
        <input
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
          placeholder="New password (6+ characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="field mt-4"
        />
        <button disabled={busy} className="btn-primary mt-2 h-12 w-full text-sm">
          {busy && <Loader2 size={16} className="animate-spin" />} Save password
        </button>
      </form>
    );
  }

  if (user) {
    return (
      <div className="card overflow-hidden">
        <div className="flex items-center gap-3 p-5 sm:p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent font-display text-lg font-semibold text-on-accent">
            {(user.email ?? "?").charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <div className="truncate font-medium">{user.email}</div>
            <div className="text-xs text-muted">Synced across your devices</div>
          </div>
        </div>
        <div className="divide-y border-t">
          <Row icon={<Cloud size={16} />} label="Sync" value={syncing ? "Syncing…" : unsynced ? `${unsynced} waiting` : "Up to date"} />
          <Row icon={<Smartphone size={16} />} label="On this device" value={`${local} session${local === 1 ? "" : "s"}`} />
          <Row
            icon={<ShieldCheck size={16} />}
            label="Last synced"
            value={lastSync ? new Date(lastSync).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—"}
          />
        </div>
        <div className="grid grid-cols-2 gap-2 border-t p-3">
          <button onClick={() => useLog.getState().sync()} disabled={syncing} className="btn-ghost h-11 text-sm">
            {syncing && <Loader2 size={15} className="animate-spin" />} Sync now
          </button>
          <button
            onClick={async () => {
              await signOut();
              toast("Signed out. Your data stays on this device.");
            }}
            className="btn-quiet h-11 text-sm"
          >
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex items-center gap-2 font-display text-lg font-semibold">
        <Cloud size={18} /> Keep your progress
      </div>
      <p className="mt-1 text-sm text-muted">
        Optional. Sign in to back up your workouts and pick up where you left off on any device. Everything works without an account.
      </p>

      {mode !== "forgot" && (
        <div className="mt-4 grid grid-cols-2 rounded-full bg-sunken p-1 text-sm">
          {(["in", "up"] as const).map((m) => (
            <button
              key={m}
              onClick={() => {
                setMode(m);
                setNotice(null);
              }}
              className={`rounded-full py-2 font-medium transition ${mode === m ? "bg-surface text-fg shadow-card" : "text-muted"}`}
            >
              {m === "in" ? "Sign in" : "Create account"}
            </button>
          ))}
        </div>
      )}
      {mode === "forgot" && <p className="mt-4 text-sm">Enter your email and we&apos;ll send you a link to set a new password.</p>}

      <form onSubmit={submit} className="mt-3 space-y-2">
        <input type="email" required autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
        {mode !== "forgot" && (
          <div className="relative">
            <input
              type={show ? "text" : "password"}
              required
              minLength={6}
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              placeholder={mode === "up" ? "Password (6+ characters)" : "Password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field pr-12"
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:text-fg"
              aria-label={show ? "Hide password" : "Show password"}
            >
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        )}
        <button disabled={busy || !ready} className="btn-primary h-12 w-full text-sm">
          {busy && <Loader2 size={16} className="animate-spin" />}
          {mode === "in" ? "Sign in" : mode === "up" ? "Create account" : "Send reset link"}
        </button>
      </form>
      <div className="mt-3 text-center text-xs">
        {mode === "in" ? (
          <button onClick={() => { setMode("forgot"); setNotice(null); }} className="text-muted hover:text-fg">
            Forgot password?
          </button>
        ) : mode === "forgot" ? (
          <button onClick={() => { setMode("in"); setNotice(null); }} className="text-muted hover:text-fg">
            Back to sign in
          </button>
        ) : (
          <span className="text-faint">Your workouts, weight goal and saved exercises sync to your account.</span>
        )}
      </div>
      {notice && <p className="mt-3 rounded-2xl bg-accent/15 px-4 py-3 text-center text-sm">{notice}</p>}
      {local > 0 && (
        <p className="mt-3 text-center text-xs text-muted">
          The <span className="num">{local}</span> session{local === 1 ? "" : "s"} on this device will be uploaded when you sign in.
        </p>
      )}
    </div>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 px-5 py-3.5 text-sm sm:px-6">
      <span className="text-muted">{icon}</span>
      <span className="flex-1">{label}</span>
      <span className="num text-muted">{value}</span>
    </div>
  );
}
