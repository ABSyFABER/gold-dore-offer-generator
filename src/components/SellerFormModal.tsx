"use client";

import React, { useState } from "react";
import { Loader2, Lock, X } from "lucide-react";
import type { AdminSellerRecord } from "@/lib/db";

interface SellerFormModalProps {
  seller: AdminSellerRecord | null;
  onClose: () => void;
  onSaved: () => void;
}

export function SellerFormModal({
  seller,
  onClose,
  onSaved,
}: SellerFormModalProps) {
  const isEditing = Boolean(seller);

  const [sellerName, setSellerName] = useState(seller?.sellerName ?? "");
  const [sellerContactName, setSellerContactName] = useState(
    seller?.sellerContactName ?? ""
  );
  const [sellerPhone, setSellerPhone] = useState(seller?.sellerPhone ?? "");
  const [sellerEmail, setSellerEmail] = useState(seller?.sellerEmail ?? "");
  const [sellerAddress, setSellerAddress] = useState(
    seller?.sellerAddress ?? ""
  );
  const [sellerNotes, setSellerNotes] = useState(seller?.sellerNotes ?? "");
  const [publishSellerName, setPublishSellerName] = useState(
    seller?.publishSellerName ?? false
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const payload = {
        sellerName: sellerName.trim(),
        sellerContactName: sellerContactName.trim(),
        sellerPhone: sellerPhone.trim(),
        sellerEmail: sellerEmail.trim() || null,
        sellerAddress: sellerAddress.trim() || null,
        sellerNotes: sellerNotes.trim() || null,
        publishSellerName,
      };

      const url = isEditing
        ? `/api/admin/sellers/${seller!.id}`
        : "/api/admin/sellers";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        error?: string;
        issues?: Array<{ message: string }>;
      };

      if (!res.ok) {
        setError(
          data.issues?.[0]?.message ||
            data.error ||
            "Failed to save seller portfolio."
        );
        return;
      }

      onSaved();
    } catch {
      setError("Network error while saving seller portfolio.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? "Edit Seller Portfolio" : "New Seller Portfolio"}
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm sm:py-10"
    >
      <div className="faber-panel relative w-full max-w-2xl rounded-2xl p-6 sm:p-8">
        <div className="mb-6 flex items-center justify-between border-b border-[#C5A059]/30 pb-4">
          <div>
            <p className="font-label text-[10px] text-[#C5A059]">
              Confidential Supplier Directory &middot; Admin Only
            </p>
            <h2 className="font-heading mt-1 text-2xl font-bold text-[#F5EDD8]">
              {isEditing
                ? `Edit Seller — ${seller!.sellerName}`
                : "Create Seller Portfolio"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg border border-[#C5A059]/30 p-2 text-[#F5EDD8]/75 hover:border-[#D4AF37] hover:text-[#E6C888]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-red-400/50 bg-red-950/45 px-4 py-3 text-sm text-red-200"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="rounded-xl border border-amber-500/40 bg-amber-950/15 p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="font-label flex items-center gap-2 text-[10px] text-amber-300">
                <Lock className="h-3.5 w-3.5" />
                Seller Identity &amp; Contact Information
              </h3>
              <span className="text-[11px] text-amber-200/75">
                Auto-fills when creating offers
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[#F5EDD8]/85">
                  Seller Entity / Company Name *
                </label>
                <input
                  type="text"
                  required
                  value={sellerName}
                  onChange={(e) => setSellerName(e.target.value)}
                  placeholder="Confidential exporter entity"
                  className="faber-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#F5EDD8]/85">
                  Seller Contact Person *
                </label>
                <input
                  type="text"
                  required
                  value={sellerContactName}
                  onChange={(e) => setSellerContactName(e.target.value)}
                  placeholder="Direct mandate or director"
                  className="faber-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#F5EDD8]/85">
                  Seller Phone / WhatsApp *
                </label>
                <input
                  type="text"
                  required
                  value={sellerPhone}
                  onChange={(e) => setSellerPhone(e.target.value)}
                  placeholder="+233 ..."
                  className="faber-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#F5EDD8]/85">
                  Seller Email
                </label>
                <input
                  type="email"
                  value={sellerEmail}
                  onChange={(e) => setSellerEmail(e.target.value)}
                  placeholder="exports@seller.com"
                  className="faber-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#F5EDD8]/85">
                  Seller Address / Vault Location
                </label>
                <input
                  type="text"
                  value={sellerAddress}
                  onChange={(e) => setSellerAddress(e.target.value)}
                  placeholder="City, region, licensed vault address..."
                  className="faber-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#F5EDD8]/85">
                  Internal Taskforce Link
                </label>
                <input
                  type="text"
                  value={sellerNotes}
                  onChange={(e) => setSellerNotes(e.target.value)}
                  placeholder="WhatsApp Taskforce post link or channel ref..."
                  className="faber-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-xs text-[#F5EDD8]/75">
              <input
                type="checkbox"
                checked={publishSellerName}
                onChange={(e) => setPublishSellerName(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#D4AF37]"
              />
              Explicitly whitelist seller entity name for publication on buyer PDF
              (off by default; phone, email &amp; address remain strictly private)
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#C5A059]/25 pt-5">
            <button
              type="button"
              onClick={onClose}
              className="btn-gold-outline rounded-lg px-5 py-2.5 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-gold-primary inline-flex items-center gap-2 rounded-lg px-6 py-2.5 text-xs"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : isEditing ? (
                "Save Seller Portfolio"
              ) : (
                "Create Seller Portfolio"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
