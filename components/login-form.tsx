"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { SquareLock02Icon, ViewIcon, ViewOffIcon } from "@hugeicons/core-free-icons";
import { Wordmark } from "@/components/wordmark";
import { sanitizeRedirectPath } from "@/lib/auth";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeRedirectPath(searchParams.get("next"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter both your admin email and password.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Invalid email or password.");
        setLoading(false);
        return;
      }

      router.replace(nextPath);
      router.refresh();
    } catch {
      setError("Unable to sign in right now. Please try again.");
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setEmail("admin@protees.in");
    setPassword("protees@admin");
    setError("");
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#fafafa] px-4 py-12 text-ink">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-ink">
            <Image src="/logo.svg" alt="" width={28} height={32} priority className="h-7 w-auto" />
            <Wordmark className="h-5 w-auto" />
          </div>
          <span className="rounded-md border border-ink/12 bg-white px-2.5 py-1 text-[11px] font-medium text-ink/60">
            Admin Console
          </span>
        </div>

        <section className="rounded-2xl border border-ink/10 bg-white p-7 shadow-xs sm:p-8">
          <div className="flex items-center gap-2.5 text-ink/70">
            <span className="flex size-8 items-center justify-center rounded-lg bg-paper text-ink">
              <HugeiconsIcon icon={SquareLock02Icon} size={16} strokeWidth={1.7} />
            </span>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-ink">Sign in to Protees Admin</h1>
            </div>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-ink/55">
            Enter your owner credentials to manage catalog products, categories, fabric shades, and WhatsApp orders.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="text-xs font-medium text-ink/65">
                Admin email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@protees.in"
                className="mt-1.5 h-10 w-full rounded-lg border border-ink/15 bg-white px-3.5 text-sm text-ink outline-none transition placeholder:text-ink/35 focus:border-ink"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="text-xs font-medium text-ink/65">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="h-10 w-full rounded-lg border border-ink/15 bg-white pr-10 pl-3.5 text-sm text-ink outline-none transition placeholder:text-ink/35 focus:border-ink"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-ink/45 transition hover:text-ink"
                >
                  <HugeiconsIcon icon={showPassword ? ViewOffIcon : ViewIcon} size={16} strokeWidth={1.6} />
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-ink px-4 text-xs font-medium text-white transition hover:bg-ink/85 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-ink/8 bg-[#fafafa] px-3.5 py-3 text-xs">
            <div className="min-w-0">
              <p className="font-medium text-ink/75">Default local credentials</p>
              <p className="mt-0.5 truncate font-mono text-[11px] text-ink/50">admin@protees.in · protees@admin</p>
            </div>
            <button
              type="button"
              onClick={fillDemo}
              className="shrink-0 rounded-md border border-ink/12 bg-white px-2.5 py-1 text-[11px] font-medium text-ink/75 transition hover:border-ink/35 hover:text-ink"
            >
              Fill
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
