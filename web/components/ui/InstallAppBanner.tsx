'use client';

import React, { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'campusnoa_install_dismissed_v1';

export function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window.navigator as any).standalone === true;
    if (isStandalone) {
      setInstalled(true);
      return;
    }

    try {
      if (window.localStorage.getItem(DISMISS_KEY) === '1') {
        setDismissed(true);
        return;
      }
    } catch {
      // Ignore storage restrictions
    }
    setDismissed(false);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const ua = window.navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) && !/CriOS|FxiOS/.test(ua);
    setIsIosSafari(ios);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (installed || dismissed || (!deferredPrompt && !isIosSafari)) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const res = await deferredPrompt.userChoice;
    if (res.outcome === 'accepted') {
      setInstalled(true);
      try {
        window.localStorage.setItem(DISMISS_KEY, '1');
      } catch {
        // Ignore storage restrictions
      }
    }
    setDeferredPrompt(null);
  };

  return (
    <div className="mb-4 rounded-2xl border border-[#009B72]/30 bg-[#ECFDF5] px-3.5 py-2.5 flex items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5 min-w-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/icon-192.png"
          alt="CampusNoa"
          className="w-9 h-9 rounded-xl bg-white border border-slate-200 p-0.5 shrink-0"
        />
        <div className="min-w-0">
          <p className="text-xs font-bold text-[#06285B] truncate">Install CampusNoa App</p>
          {deferredPrompt ? (
            <p className="text-[11px] text-slate-600 truncate">No APK needed — adds to Home Screen</p>
          ) : (
            <p className="text-[11px] text-slate-600 flex items-center gap-1 flex-wrap">
              Tap <Share className="w-3 h-3 text-[#0066CC]" /> <strong>Share</strong> → <strong>Add to Home Screen</strong>
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {deferredPrompt && (
          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#009B72] hover:bg-[#00825f] text-white text-[11px] font-bold"
          >
            <Download className="w-3.5 h-3.5" />
            Install
          </button>
        )}
        <button
          type="button"
          aria-label="Dismiss install banner"
          onClick={handleDismiss}
          className="p-1 rounded-full text-slate-500 hover:bg-white/70"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
