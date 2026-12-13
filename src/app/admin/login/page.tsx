"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Lock, ShieldCheck } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Invalid administrator password.");
        return;
      }

      router.push("/admin");
      router.refresh();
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
          <div className="mb-6 flex items-center justify-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logos/faber.png"
              alt="A-B-Sy FABER Consulting"
              className="h-14 w-14 rounded-lg border border-[#C5A059]/45 bg-[#0A192F] object-contain p-0.5"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logos/taskforce.png"
              alt="Gold Processing Taskforce"
              className="h-14 w-14 rounded-full border border-[#C5A059]/50 bg-[#0A192F] object-contain p-0.5"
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
              role="alert"
              className="mt-5 rounded-lg border border-red-400/50 bg-red-950/40 px-4 py-3 text-xs text-red-200"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="admin-password-input"
                className="font-label mb-2 flex items-center gap-1.5 text-[10px] text-[#E6C888]"
              >
                <Lock className="h-3.5 w-3.5 text-[#C5A059]" />
                Administrator Password
              </label>
              <input
                id="admin-password-input"
                type="password"
                required
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="faber-input w-full px-4 py-3 text-sm"
              />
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
