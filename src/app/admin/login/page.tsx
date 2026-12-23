"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, ShieldCheck } from "lucide-react";

export default function AdminLoginPage() {
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const submittedPassword = passwordInputRef.current?.value || password;
    if (!submittedPassword) {
      setError("Please enter the administrator password.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: submittedPassword }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Invalid administrator password.");
        return;
      }

      // Full navigation signals completed sign-in to mobile OS/browser autofill
      // managers (including Proton Pass in installed PWAs) and loads /admin
      // cleanly with the newly issued HttpOnly session cookie.
      window.location.assign("/admin");
    } catch {
      setError("Unable to sign in right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#F5EDD8]/65 transition-colors hover:text-[#E6C888]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Buyer Offer Generator
          </Link>
        </div>

        <div className="faber-panel rounded-2xl p-8">
          <div className="mb-6 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logos/gold-offer-generator-logo.png?v=3"
              alt="Gold Doré Offer Generator"
              className="h-20 w-20 rounded-full bg-[#0D1627] object-cover ring-1 ring-[#D4AF37]/45 shadow-[0_0_26px_rgba(212,175,55,0.28)]"
            />
          </div>

          <div className="text-center">
            <p className="font-label text-[10px] text-[#C5A059]">
              Restricted Advisory Console
            </p>
            <h1 className="font-heading mt-1.5 text-2xl font-bold text-[#F5EDD8]">
              Administrator Sign In
            </h1>
            <p className="mt-1.5 text-xs text-[#F5EDD8]/65">
              Manage Gold Processing Taskforce supply offers and incoming buyer
              leads.
            </p>
          </div>

          {error && (
            <div
              id="admin-login-error"
              role="alert"
              className="mt-5 rounded-lg border border-red-400/50 bg-red-950/40 px-4 py-3 text-xs text-red-200"
            >
              {error}
            </div>
          )}

          <form
            method="post"
            action="/admin/login"
            autoComplete="on"
            onSubmit={handleSubmit}
            className="relative mt-6 space-y-5"
          >
            {/* Visually hidden username field so mobile OS autofill frameworks
                (iOS AutoFill, Android Autofill / WebAPK, Proton Pass) recognize
                this password-only form as a standard sign-in form. Must use
                sr-only (not hidden/display:none or readOnly) so password
                managers include it in form detection. */}
            <input
              id="admin-username"
              type="text"
              name="username"
              autoComplete="username"
              defaultValue=""
              tabIndex={-1}
              aria-hidden="true"
              className="sr-only"
            />

            <div>
              <label
                htmlFor="admin-password-input"
                className="font-label mb-2 flex items-center gap-1.5 text-[10px] text-[#E6C888]"
              >
                <Lock className="h-3.5 w-3.5 text-[#C5A059]" />
                Administrator Password
              </label>
              <div className="relative">
                <input
                  ref={passwordInputRef}
                  id="admin-password-input"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="go"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "admin-login-error" : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onInput={(e) =>
                    setPassword((e.target as HTMLInputElement).value)
                  }
                  placeholder="Enter admin password"
                  className="faber-input w-full px-4 py-3 pr-11 text-base sm:text-sm"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-[#F5EDD8]/55 transition-colors hover:text-[#E6C888]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              id="admin-login-submit"
              type="submit"
              disabled={loading}
              className="btn-gold-primary flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3.5 text-xs"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  Enter Admin Panel
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
