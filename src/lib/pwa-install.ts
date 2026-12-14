import { useEffect, useState } from "react";

export type InstallPlatform = "ios" | "android" | "desktop";

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  prompt(): Promise<void>;
}

const DISMISS_STORAGE_KEY = "spidy-pwa-install-dismissed-at";
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

interface PwaInstallSnapshot {
  isInstalled: boolean;
  canNativePrompt: boolean;
  platform: InstallPlatform;
  guideOpen: boolean;
  justInstalled: boolean;
  bannerDismissed: boolean;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let listenersAttached = false;
const listeners = new Set<() => void>();

export function detectInstallPlatform(userAgent?: string, maxTouchPoints = 0): InstallPlatform {
  const ua = userAgent ?? (typeof navigator !== "undefined" ? navigator.userAgent : "");
  const touch =
    maxTouchPoints || (typeof navigator !== "undefined" ? navigator.maxTouchPoints || 0 : 0);

  if (/iPad|iPhone|iPod/i.test(ua) || (/Macintosh/i.test(ua) && touch > 1)) {
    return "ios";
  }
  if (/Android/i.test(ua)) {
    return "android";
  }
  return "desktop";
}

export function checkIsStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const mediaStandalone =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(display-mode: standalone)").matches;
  const navStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return mediaStandalone || navStandalone;
}

function readBannerDismissed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const timestamp = Number(raw);
    if (!Number.isFinite(timestamp)) return false;
    return Date.now() - timestamp < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

let snapshot: PwaInstallSnapshot = {
  isInstalled: false,
  canNativePrompt: false,
  platform: "desktop",
  guideOpen: false,
  justInstalled: false,
  bannerDismissed: false,
};

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

function setSnapshot(partial: Partial<PwaInstallSnapshot>) {
  snapshot = { ...snapshot, ...partial };
  notify();
}

export function initPwaInstallListeners() {
  if (typeof window === "undefined") return;

  setSnapshot({
    isInstalled: checkIsStandalone(),
    platform: detectInstallPlatform(),
    bannerDismissed: readBannerDismissed(),
  });

  if (listenersAttached) return;
  listenersAttached = true;

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    setSnapshot({ canNativePrompt: true, isInstalled: checkIsStandalone() });
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    setSnapshot({
      isInstalled: true,
      canNativePrompt: false,
      guideOpen: false,
      justInstalled: true,
    });
  });

  if (typeof window.matchMedia === "function") {
    const mq = window.matchMedia("(display-mode: standalone)");
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        deferredPrompt = null;
        setSnapshot({ isInstalled: true, canNativePrompt: false, guideOpen: false });
      }
    };
    mq.addEventListener?.("change", onChange);
  }
}

export function openInstallGuide() {
  setSnapshot({ guideOpen: true });
}

export function closeInstallGuide() {
  setSnapshot({ guideOpen: false });
}

export function dismissInstallBanner() {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore storage failures
    }
  }
  setSnapshot({ bannerDismissed: true });
}

export function clearJustInstalledToast() {
  setSnapshot({ justInstalled: false });
}

/**
 * Triggers the native browser PWA install prompt when captured;
 * otherwise opens the visual OS-tailored step-by-step guide modal.
 */
export async function triggerPwaInstall(): Promise<"prompted" | "guide" | "installed"> {
  if (snapshot.isInstalled) return "installed";

  if (deferredPrompt) {
    const promptEvent = deferredPrompt;
    deferredPrompt = null;
    setSnapshot({ canNativePrompt: false });
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === "accepted") {
        setSnapshot({ isInstalled: true, guideOpen: false, justInstalled: true });
        return "installed";
      }
      return "prompted";
    } catch {
      setSnapshot({ guideOpen: true });
      return "guide";
    }
  }

  setSnapshot({ guideOpen: true });
  return "guide";
}

/** Test-only helper to reset singleton state cleanly between specs. */
export function resetPwaInstallForTests() {
  deferredPrompt = null;
  snapshot = {
    isInstalled: checkIsStandalone(),
    canNativePrompt: false,
    platform: detectInstallPlatform(),
    guideOpen: false,
    justInstalled: false,
    bannerDismissed: false,
  };
  notify();
}

export function usePwaInstall() {
  const [state, setState] = useState<PwaInstallSnapshot>(() => snapshot);

  useEffect(() => {
    initPwaInstallListeners();
    setState(snapshot);
    const onUpdate = () => setState({ ...snapshot });
    listeners.add(onUpdate);
    return () => {
      listeners.delete(onUpdate);
    };
  }, []);

  return {
    ...state,
    triggerInstall: triggerPwaInstall,
    openGuide: openInstallGuide,
    closeGuide: closeInstallGuide,
    dismissBanner: dismissInstallBanner,
    clearJustInstalled: clearJustInstalledToast,
  };
}
