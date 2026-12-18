"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Download, Monitor, Share, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

let swRegistered = false;
let sharedPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<
  (event: BeforeInstallPromptEvent | null) => void
>();

function notifyPrompt(event: BeforeInstallPromptEvent | null) {
  sharedPrompt = event;
  promptListeners.forEach((fn) => fn(event));
}

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    nav.standalone === true
  );
}

function detectIos(): boolean {
  if (typeof window === "undefined") return false;
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

interface InstallAppButtonProps {
  variant?: "header" | "footer" | "menu";
  onTrigger?: () => void;
}

export function InstallAppButton({
  variant = "header",
  onTrigger,
}: InstallAppButtonProps) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(sharedPrompt);
  const [installed, setInstalled] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setInstalled(isStandaloneMode());
    setIsIos(detectIos());

    let swRegistration: ServiceWorkerRegistration | null = null;
    const checkSwUpdate = () => {
      if (document.visibilityState === "visible") {
        swRegistration?.update().catch(() => {});
      }
    };

    if (!swRegistered && "serviceWorker" in navigator) {
      swRegistered = true;
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .then((reg) => {
          swRegistration = reg;
          reg.update().catch(() => {});
        })
        .catch((err) => {
          console.warn("Service worker registration failed:", err);
        });
      document.addEventListener("visibilitychange", checkSwUpdate);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      notifyPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      notifyPrompt(null);
      setInstalled(true);
      setShowGuideModal(false);
    };

    const listener = (ev: BeforeInstallPromptEvent | null) => {
      setDeferredPrompt(ev);
    };

    promptListeners.add(listener);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);

    return () => {
      promptListeners.delete(listener);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
      document.removeEventListener("visibilitychange", checkSwUpdate);
    };
  }, []);

  if (installed) {
    return null;
  }

  const handleInstallClick = async () => {
    onTrigger?.();
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          setInstalled(true);
        }
        notifyPrompt(null);
      } catch {
        setShowGuideModal(true);
      }
      return;
    }

    setShowGuideModal(true);
  };

  const buttonId =
    variant === "header"
      ? "install-app-header-btn"
      : variant === "footer"
        ? "install-app-footer-btn"
        : "install-app-menu-btn";

  const buttonClassName =
    variant === "header"
      ? "btn-gold-primary inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-[11px] leading-none"
      : variant === "menu"
        ? "btn-gold-primary flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-3 text-xs leading-none"
        : "btn-gold-primary inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-4 py-2.5 text-[11px] leading-none";

  const guideModal =
    showGuideModal && mounted
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install Gold Doré Offer Generator"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setShowGuideModal(false)}
          >
          <div
            className="faber-panel relative w-full max-w-md rounded-2xl p-6 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              aria-label="Close install instructions"
              className="absolute right-4 top-4 rounded-lg border border-[#C5A059]/30 p-1.5 text-[#F5EDD8]/75 hover:border-[#D4AF37] hover:text-[#E6C888]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logos/gold-offer-generator-logo.png?v=3"
                alt="Gold Doré Offer Generator"
                className="h-14 w-14 shrink-0 rounded-full bg-[#0D1627] object-cover ring-1 ring-[#D4AF37]/45 shadow-[0_0_18px_rgba(212,175,55,0.24)]"
              />
              <div>
                <p className="font-label text-[10px] text-[#C5A059]">
                  Download &amp; Install
                </p>
                <h2 className="font-heading mt-0.5 text-xl font-bold text-[#F5EDD8]">
                  Gold Doré Offer Generator
                </h2>
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-[#F5EDD8]/75">
              Install the app directly to your home screen or desktop for
              one-tap access to live Gold Doré supply offers and instant PDF
              downloads.
            </p>

            <div className="mt-5 space-y-3">
              <div
                className={`rounded-xl border p-4 ${
                  isIos
                    ? "border-[#D4AF37]/70 bg-[#C5A059]/10"
                    : "border-[#C5A059]/30 bg-[#081326]/80"
                }`}
              >
                <p className="font-label flex items-center gap-2 text-[10px] text-[#E6C888]">
                  <Smartphone className="h-3.5 w-3.5 text-[#D4AF37]" />
                  iPhone &amp; iPad (Safari)
                </p>
                <ol className="mt-2 space-y-1.5 text-xs text-[#F5EDD8]/80">
                  <li className="flex items-center gap-1.5">
                    <span>1. Tap the</span>
                    <Share className="inline h-3.5 w-3.5 text-[#D4AF37]" />
                    <strong className="text-[#F5EDD8]">Share</strong>
                    <span>button in Safari&apos;s toolbar.</span>
                  </li>
                  <li>
                    2. Scroll down and tap{" "}
                    <strong className="text-[#E6C888]">
                      Add to Home Screen
                    </strong>
                    , then tap <strong className="text-[#F5EDD8]">Add</strong>.
                  </li>
                </ol>
              </div>

              <div
                className={`rounded-xl border p-4 ${
                  !isIos
                    ? "border-[#D4AF37]/70 bg-[#C5A059]/10"
                    : "border-[#C5A059]/30 bg-[#081326]/80"
                }`}
              >
                <p className="font-label flex items-center gap-2 text-[10px] text-[#E6C888]">
                  <Monitor className="h-3.5 w-3.5 text-[#D4AF37]" />
                  Android &amp; Desktop (Chrome / Edge)
                </p>
                <ol className="mt-2 space-y-1.5 text-xs text-[#F5EDD8]/80">
                  <li>
                    1. Click the{" "}
                    <strong className="text-[#E6C888]">Install</strong> icon in
                    the right side of the browser address bar (or open the{" "}
                    <strong className="text-[#F5EDD8]">&#8942;</strong> menu).
                  </li>
                  <li>
                    2. Choose{" "}
                    <strong className="text-[#E6C888]">Install app</strong> /{" "}
                    <strong className="text-[#E6C888]">
                      Add to Home screen
                    </strong>
                    .
                  </li>
                </ol>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="btn-gold-outline rounded-lg px-4 py-2 text-[11px]"
              >
                Got it
              </button>
            </div>
          </div>
        </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        id={buttonId}
        type="button"
        onClick={handleInstallClick}
        className={buttonClassName}
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>Install App</span>
      </button>
      {guideModal}
    </>
  );
}
