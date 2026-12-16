"use client";

import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { CheckmarkCircle01Icon, SquareLock02Icon, ViewIcon, ViewOffIcon } from "@hugeicons/core-free-icons";

type CredentialsResponse = {
  ok?: boolean;
  error?: string;
  account?: {
    email: string;
    name: string;
    source: "custom" | "env" | "default";
    updatedAt: string | null;
  };
};

const labelCls = "text-xs font-medium text-ink/65";
const inputCls =
  "mt-1.5 h-10 w-full rounded-lg border border-ink/15 bg-white px-3.5 text-sm text-ink outline-none transition placeholder:text-ink/35 focus:border-ink";

export function AdminCredentialsCard() {
  const [loaded, setLoaded] = useState(false);

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/auth/credentials")
      .then((res) => res.json() as Promise<CredentialsResponse>)
      .then((data) => {
        if (!active || !data.ok || !data.account) return;
        setEmail(data.account.email);
        setName(data.account.name);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);

    if (!email.trim()) {
      setError("Admin email is required.");
      return;
    }
    if (!currentPassword) {
      setError("Enter your current password to confirm changes.");
      return;
    }
    if (newPassword && newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/auth/credentials", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          email: email.trim(),
          name: name.trim(),
          newPassword: newPassword || undefined,
        }),
      });
      const data = (await res.json()) as CredentialsResponse;
      if (!res.ok || !data.ok || !data.account) {
        setError(data.error || "Could not update admin credentials.");
        return;
      }

      setEmail(data.account.email);
      setName(data.account.name);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSaved(true);
    } catch {
      setError("Unable to update credentials right now.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-xl border border-ink/8 bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ink/8 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-paper text-ink/75">
            <HugeiconsIcon icon={SquareLock02Icon} size={16} strokeWidth={1.6} />
          </span>
          <div>
            <h2 className="text-base font-semibold text-ink">Admin credentials</h2>
            <p className="mt-0.5 text-xs text-ink/50">Manage owner sign-in email, display name, and password</p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-[#fafafa] px-2.5 py-1 text-[11px] font-medium text-ink/70">
          <span className="size-1.5 rounded-full bg-emerald-600" />
          Signed in
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cred-email" className={labelCls}>
              Admin email
            </label>
            <input
              id="cred-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setSaved(false);
              }}
              placeholder="admin@protees.in"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="cred-name" className={labelCls}>
              Display name
            </label>
            <input
              id="cred-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSaved(false);
              }}
              placeholder="Protees Admin"
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label htmlFor="cred-current-pw" className={labelCls}>
            Current password <span className="text-ink/40">(required to save)</span>
          </label>
          <div className="relative mt-1.5">
            <input
              id="cred-current-pw"
              type={showCurrent ? "text" : "password"}
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                setSaved(false);
              }}
              placeholder="Enter current password"
              className="h-10 w-full rounded-lg border border-ink/15 bg-white pr-10 pl-3.5 text-sm text-ink outline-none transition placeholder:text-ink/35 focus:border-ink"
            />
            <button
              type="button"
              onClick={() => setShowCurrent((v) => !v)}
              aria-label={showCurrent ? "Hide current password" : "Show current password"}
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-ink/45 transition hover:text-ink"
            >
              <HugeiconsIcon icon={showCurrent ? ViewOffIcon : ViewIcon} size={16} strokeWidth={1.6} />
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cred-new-pw" className={labelCls}>
              New password <span className="text-ink/40">(optional)</span>
            </label>
            <div className="relative mt-1.5">
              <input
                id="cred-new-pw"
                type={showNew ? "text" : "password"}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setSaved(false);
                }}
                placeholder="Min. 6 characters"
                className="h-10 w-full rounded-lg border border-ink/15 bg-white pr-10 pl-3.5 text-sm text-ink outline-none transition placeholder:text-ink/35 focus:border-ink"
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                aria-label={showNew ? "Hide new password" : "Show new password"}
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-ink/45 transition hover:text-ink"
              >
                <HugeiconsIcon icon={showNew ? ViewOffIcon : ViewIcon} size={16} strokeWidth={1.6} />
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="cred-confirm-pw" className={labelCls}>
              Confirm new password
            </label>
            <input
              id="cred-confirm-pw"
              type={showNew ? "text" : "password"}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                setSaved(false);
              }}
              placeholder="Re-enter new password"
              className={inputCls}
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-red-600">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={saving || !loaded}
            className="inline-flex h-10 items-center rounded-lg bg-ink px-5 text-xs font-medium text-white transition hover:bg-ink/85 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Updating..." : "Update credentials"}
          </button>
          {saved && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <HugeiconsIcon icon={CheckmarkCircle01Icon} size={15} strokeWidth={1.8} /> Admin credentials updated
            </p>
          )}
        </div>
      </form>
    </section>
  );
}
