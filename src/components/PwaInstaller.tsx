"use client";

import { useEffect, useState } from "react";
import { Download, Share, Smartphone, X, CheckCircle2, MoreVertical } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaInstaller({
  variant = "banner",
}: {
  variant?: "banner" | "button";
}) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [installedJustNow, setInstalledJustNow] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Register Service Worker
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch((err) => {
        console.warn("SW registration failed:", err);
      });
    }

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent;
    const iosDevice = /iPhone|iPad|iPod/i.test(ua);
    setIsIOS(iosDevice);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      setInstalledJustNow(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
        setInstalledJustNow(true);
      }
      return;
    }
    setShowModal(true);
  };

  if (isStandalone && !installedJustNow) {
    return null;
  }

  return (
    <>
      {variant === "button" ? (
        <button
          type="button"
          onClick={handleInstallClick}
          className="inline-flex items-center gap-2 rounded-full bg-[#3E2723] px-4 py-2 text-xs sm:text-sm font-semibold text-[#FFFDF5] shadow-sm transition hover:bg-[#5D4037] active:scale-95 cursor-pointer"
        >
          <Download className="h-4 w-4 text-[#FBBF24]" />
          <span>Install Kedai Faisal App</span>
        </button>
      ) : (
        <section className="mx-auto max-w-6xl px-4 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-50 via-[#FEF9E7] to-amber-100 p-5 sm:p-6 shadow-sm">
            <div className="flex items-center gap-4 text-center sm:text-left">
              <div className="hidden sm:flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white shadow-sm border border-amber-200">
                <Smartphone className="h-7 w-7 text-amber-600" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-[#3E2723]">
                  Pasang Aplikasi Kedai Faisal di Telefon Anda
                </h3>
                <p className="text-sm text-[#6D4C41] mt-0.5">
                  Akses lebih pantas dari skrin utama Android &amp; iPhone tanpa
                  perlu buka pelayar setiap kali.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleInstallClick}
              className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] px-6 py-3.5 text-sm font-bold text-[#3E2723] shadow-md transition hover:bg-amber-400 active:scale-95 cursor-pointer"
            >
              <Download className="h-5 w-5" />
              <span>Install Kedai Faisal App</span>
            </button>
          </div>
        </section>
      )}

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setShowModal(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-amber-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/icons/icon-192.png"
                  alt="Kedai Faisal"
                  className="h-12 w-12 rounded-2xl border border-amber-200"
                />
                <div>
                  <h3 className="text-lg font-extrabold text-[#3E2723]">
                    Install Kedai Faisal App
                  </h3>
                  <p className="text-xs text-[#6D4C41]">
                    Tambah ke Skrin Utama (Home Screen)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-full p-1.5 text-[#6D4C41] hover:bg-amber-50 cursor-pointer"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {installedJustNow ? (
              <div className="mt-5 flex items-center gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-800 border border-emerald-200">
                <CheckCircle2 className="h-6 w-6 shrink-0" />
                <p className="text-sm font-medium">
                  Aplikasi Kedai Faisal telah berjaya dipasang!
                </p>
              </div>
            ) : isIOS ? (
              <div className="mt-5 space-y-3 rounded-2xl bg-[#FEF9E7] p-4 border border-amber-200">
                <p className="text-sm font-bold text-[#3E2723]">
                  Untuk iPhone / iPad (Safari):
                </p>
                <ol className="space-y-2.5 text-sm text-[#3E2723]">
                  <li className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F59E0B] text-xs font-bold text-[#3E2723]">
                      1
                    </span>
                    <span className="flex items-center gap-1.5">
                      Tap the <strong>Share</strong> button{" "}
                      <Share className="inline h-4 w-4 text-blue-600" />
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F59E0B] text-xs font-bold text-[#3E2723]">
                      2
                    </span>
                    <span>
                      Select <strong>Add to Home Screen</strong>
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F59E0B] text-xs font-bold text-[#3E2723]">
                      3
                    </span>
                    <span>
                      Tap <strong>Add</strong>
                    </span>
                  </li>
                </ol>
              </div>
            ) : (
              <div className="mt-5 space-y-3 rounded-2xl bg-[#FEF9E7] p-4 border border-amber-200">
                <p className="text-sm font-bold text-[#3E2723]">
                  Untuk Android (Chrome):
                </p>
                <ol className="space-y-2.5 text-sm text-[#3E2723]">
                  <li className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F59E0B] text-xs font-bold text-[#3E2723]">
                      1
                    </span>
                    <span className="flex items-center gap-1">
                      Tap the menu{" "}
                      <MoreVertical className="inline h-4 w-4" /> in Chrome
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F59E0B] text-xs font-bold text-[#3E2723]">
                      2
                    </span>
                    <span>
                      Select <strong>Add to Home screen</strong> or{" "}
                      <strong>Install app</strong>
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F59E0B] text-xs font-bold text-[#3E2723]">
                      3
                    </span>
                    <span>
                      Tap <strong>Add / Install</strong>
                    </span>
                  </li>
                </ol>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="mt-5 w-full rounded-2xl bg-[#3E2723] py-3 text-sm font-bold text-white hover:bg-[#5D4037] cursor-pointer"
            >
              Faham, Tutup
            </button>
          </div>
        </div>
      )}
    </>
  );
}
