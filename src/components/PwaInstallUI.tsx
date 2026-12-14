import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import {
  Download,
  Smartphone,
  Monitor,
  Apple,
  Share,
  PlusSquare,
  MoreVertical,
  CheckCircle2,
  X,
  WifiOff,
  Sparkles,
} from "lucide-react";
import { usePwaInstall, type InstallPlatform } from "@/lib/pwa-install";
import { sfxClick, sfxToggle } from "@/lib/sounds";

const BANNER_DELAY_MS = 6000;

export function PwaInstallUI() {
  const {
    isInstalled,
    canNativePrompt,
    platform,
    guideOpen,
    justInstalled,
    bannerDismissed,
    triggerInstall,
    closeGuide,
    dismissBanner,
    clearJustInstalled,
  } = usePwaInstall();

  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [selectedTab, setSelectedTab] = useState<InstallPlatform>(platform);
  const [delayElapsed, setDelayElapsed] = useState(false);

  useEffect(() => {
    setSelectedTab(platform);
  }, [platform]);

  // Show subtle bottom banner only after the user spends a few seconds on /calculator
  useEffect(() => {
    if (isInstalled || bannerDismissed || !pathname.startsWith("/calculator")) {
      setDelayElapsed(false);
      return;
    }
    const timer = window.setTimeout(() => setDelayElapsed(true), BANNER_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [pathname, isInstalled, bannerDismissed]);

  // Close guide modal on Escape
  useEffect(() => {
    if (!guideOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeGuide();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [guideOpen, closeGuide]);

  // Auto-hide celebration toast after installation
  useEffect(() => {
    if (!justInstalled) return;
    const timer = window.setTimeout(() => clearJustInstalled(), 5000);
    return () => window.clearTimeout(timer);
  }, [justInstalled, clearJustInstalled]);

  const showFloatingBanner =
    !isInstalled &&
    !bannerDismissed &&
    !guideOpen &&
    delayElapsed &&
    pathname.startsWith("/calculator");

  return (
    <>
      {/* 1. Delayed Non-Intrusive Bottom Install Toast inside /calculator */}
      {showFloatingBanner && (
        <aside
          role="region"
          aria-label="Install Spidy Calculator App"
          className="fixed bottom-3 left-3 right-3 sm:left-4 sm:right-auto sm:max-w-md z-40 rounded-2xl border-3 border-ink bg-paper p-3 shadow-[5px_5px_0_0_var(--ink)] text-ink"
        >
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/icon-192.png"
                alt="Spidy App Icon"
                className="h-10 w-10 shrink-0 rounded-xl border-2 border-ink bg-navy object-cover"
              />
              <div className="min-w-0">
                <p className="font-comic text-sm sm:text-base font-bold text-ink leading-tight truncate">
                  INSTALL SPIDY APP!
                </p>
                <p className="font-mono text-[10px] sm:text-[11px] text-ink/75 leading-tight">
                  Home screen launch · Works 100% offline
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  sfxToggle();
                  void triggerInstall();
                }}
                className="comic-btn btn-yellow inline-flex items-center gap-1 px-2.5 py-1.5 font-comic text-xs font-black text-ink shadow-[2px_2px_0_var(--ink)] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>INSTALL</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sfxClick();
                  dismissBanner();
                }}
                aria-label="Dismiss install banner"
                title="Not now"
                className="grid h-8 w-8 place-items-center rounded-lg border-2 border-ink bg-paper-dark/30 hover:bg-hero-red/15 text-ink cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* 2. Celebratory Toast on App Installed */}
      {justInstalled && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 flex items-center gap-2.5 rounded-2xl border-3 border-ink bg-emerald-600 px-4 py-3 text-paper shadow-[5px_5px_0_0_var(--ink)]"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-mustard" />
          <div>
            <p className="font-comic text-sm font-black tracking-wide">
              THWIP! SPIDY APP INSTALLED!
            </p>
            <p className="font-mono text-[10px] text-paper/90">
              Ready to launch anytime from your home screen or dock.
            </p>
          </div>
          <button
            type="button"
            onClick={clearJustInstalled}
            aria-label="Close installed notification"
            className="ml-1 rounded p-1 hover:bg-white/15 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 3. Visual Step-by-Step Guided Install Modal */}
      {guideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 backdrop-blur-xs p-3 sm:p-4"
          onClick={closeGuide}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg rounded-3xl border-4 border-ink bg-paper p-5 sm:p-6 text-ink shadow-[10px_10px_0_0_var(--ink)] space-y-4 max-h-[92vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b-2 border-dashed border-ink/20 pb-3">
              <div className="flex items-center gap-3">
                <img
                  src="/icon-192.png"
                  alt="Spidy Calculator App Icon"
                  className="h-12 w-12 shrink-0 rounded-2xl border-3 border-ink bg-navy object-cover shadow-[2px_2px_0_var(--ink)]"
                />
                <div>
                  <div className="inline-flex items-center gap-1 rounded-full border border-ink bg-mustard px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-ink">
                    <WifiOff className="h-2.5 w-2.5 text-hero-red" />
                    <span>Offline PWA · Fullscreen</span>
                  </div>
                  <h2
                    id="pwa-install-modal-title"
                    className="mt-1 font-comic text-2xl sm:text-3xl font-black text-ink leading-none"
                  >
                    INSTALL AS NATIVE APP
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  sfxClick();
                  closeGuide();
                }}
                aria-label="Close install instructions"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2 border-ink bg-parchment hover:bg-hero-red hover:text-paper text-ink cursor-pointer transition-colors"
              >
                <X className="h-4 w-4 stroke-[3]" />
              </button>
            </div>

            {/* Instant 1-Tap Prompt Banner when Chrome/Edge captured beforeinstallprompt */}
            {canNativePrompt && (
              <div className="rounded-2xl border-3 border-ink bg-mustard/35 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Sparkles className="h-5 w-5 text-hero-red shrink-0" />
                  <p className="font-mono text-xs font-bold text-ink">
                    Your browser supports 1-tap instant installation!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sfxToggle();
                    void triggerInstall();
                  }}
                  className="comic-btn btn-red inline-flex items-center gap-1.5 px-4 py-2 font-comic text-sm font-black text-paper shadow-[3px_3px_0_var(--ink)] cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>INSTALL NOW</span>
                </button>
              </div>
            )}

            {/* Platform Selector Tabs */}
            <div className="grid grid-cols-3 gap-2" role="tablist" aria-label="Device instructions">
              {(
                [
                  { id: "ios", label: "iPhone / iPad", icon: Apple },
                  { id: "android", label: "Android", icon: Smartphone },
                  { id: "desktop", label: "Desktop", icon: Monitor },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = selectedTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      sfxClick();
                      setSelectedTab(tab.id);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border-2 border-ink py-2 px-2 font-comic text-xs sm:text-sm font-bold cursor-pointer transition-all ${
                      active
                        ? "bg-hero-blue text-paper shadow-[3px_3px_0_var(--ink)] -translate-y-0.5"
                        : "bg-parchment text-ink hover:bg-mustard/40"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Platform Step-by-Step Visual Instructions */}
            {selectedTab === "ios" && (
              <div className="space-y-2.5">
                <div className="rounded-xl border-2 border-ink bg-parchment p-3 flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border-2 border-ink bg-hero-blue text-paper font-comic font-black">
                    1
                  </span>
                  <div className="flex-1 text-xs font-mono text-ink">
                    <span className="font-bold block">Tap the Share button in Safari</span>
                    Look for the <Share className="inline h-3.5 w-3.5 text-hero-blue mx-0.5" /> icon
                    at the bottom or top toolbar.
                  </div>
                </div>

                <div className="rounded-xl border-2 border-ink bg-parchment p-3 flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border-2 border-ink bg-mustard text-ink font-comic font-black">
                    2
                  </span>
                  <div className="flex-1 text-xs font-mono text-ink">
                    <span className="font-bold block">Select “Add to Home Screen”</span>
                    Scroll down in the share sheet and tap{" "}
                    <PlusSquare className="inline h-3.5 w-3.5 text-ink mx-0.5" />{" "}
                    <strong>Add to Home Screen</strong>.
                  </div>
                </div>

                <div className="rounded-xl border-2 border-ink bg-parchment p-3 flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border-2 border-ink bg-emerald-600 text-paper font-comic font-black">
                    3
                  </span>
                  <div className="flex-1 text-xs font-mono text-ink">
                    <span className="font-bold block">Tap “Add” in the top-right</span>
                    Spidy Calculator opens in standalone fullscreen and works offline!
                  </div>
                </div>

                <p className="font-mono text-[10px] text-ink/65 px-1">
                  💡 Tip: If you opened this inside Instagram or LinkedIn, tap Safari first so “Add
                  to Home Screen” appears.
                </p>
              </div>
            )}

            {selectedTab === "android" && (
              <div className="space-y-2.5">
                <div className="rounded-xl border-2 border-ink bg-parchment p-3 flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border-2 border-ink bg-hero-blue text-paper font-comic font-black">
                    1
                  </span>
                  <div className="flex-1 text-xs font-mono text-ink">
                    <span className="font-bold block">Open Chrome / Edge Browser Menu</span>
                    Tap the <MoreVertical className="inline h-3.5 w-3.5 text-hero-red" /> 3-dot menu
                    at the top-right corner.
                  </div>
                </div>

                <div className="rounded-xl border-2 border-ink bg-parchment p-3 flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border-2 border-ink bg-mustard text-ink font-comic font-black">
                    2
                  </span>
                  <div className="flex-1 text-xs font-mono text-ink">
                    <span className="font-bold block">
                      Tap “Install app” or “Add to Home screen”
                    </span>
                    Select the install option from the browser dropdown.
                  </div>
                </div>

                <div className="rounded-xl border-2 border-ink bg-parchment p-3 flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border-2 border-ink bg-emerald-600 text-paper font-comic font-black">
                    3
                  </span>
                  <div className="flex-1 text-xs font-mono text-ink">
                    <span className="font-bold block">Tap “Install” to confirm</span>
                    Launches directly from your Android home screen or app drawer!
                  </div>
                </div>
              </div>
            )}

            {selectedTab === "desktop" && (
              <div className="space-y-2.5">
                <div className="rounded-xl border-2 border-ink bg-parchment p-3 flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border-2 border-ink bg-hero-blue text-paper font-comic font-black">
                    1
                  </span>
                  <div className="flex-1 text-xs font-mono text-ink">
                    <span className="font-bold block">
                      Find the Install icon in the Address Bar
                    </span>
                    Look at the right edge of Chrome or Edge’s URL bar for{" "}
                    <Download className="inline h-3.5 w-3.5 text-hero-blue mx-0.5" />{" "}
                    <strong>Install Spidy Calculator</strong>.
                  </div>
                </div>

                <div className="rounded-xl border-2 border-ink bg-parchment p-3 flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border-2 border-ink bg-mustard text-ink font-comic font-black">
                    2
                  </span>
                  <div className="flex-1 text-xs font-mono text-ink">
                    <span className="font-bold block">
                      Or open Browser Menu (⋮) → Cast, save &amp; share
                    </span>
                    Choose <strong>Install page as app</strong> in Chrome or Edge.
                  </div>
                </div>

                <div className="rounded-xl border-2 border-ink bg-parchment p-3 flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border-2 border-ink bg-emerald-600 text-paper font-comic font-black">
                    3
                  </span>
                  <div className="flex-1 text-xs font-mono text-ink">
                    <span className="font-bold block">Runs in its own app window</span>
                    Pin to your Windows Taskbar or Mac Dock and compute offline anytime!
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t-2 border-ink/15">
              <button
                type="button"
                onClick={() => {
                  sfxClick();
                  closeGuide();
                }}
                className="comic-btn btn-yellow px-4 py-2 font-comic text-sm font-black text-ink shadow-[2px_2px_0_var(--ink)] cursor-pointer"
              >
                GOT IT!
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
