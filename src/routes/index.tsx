import { useEffect, useRef } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  m as motion,
  useScroll,
  useTransform,
  useReducedMotion,
  MotionConfig,
} from "framer-motion";
import { Star, GitFork, Download } from "lucide-react";
import { Web, Starburst } from "@/components/comic";
import { FAQSection } from "@/components/FAQSection";
import { Footer } from "@/components/Footer";
import { FAQS } from "@/lib/faq";
import { getAbsoluteSiteUrl, getCanonicalUrl } from "@/lib/seo";
import { playSpiderManSound, sfxToggle } from "@/lib/sounds";
import { usePwaInstall } from "@/lib/pwa-install";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Spidy Calculator — 7-in-1 Retro Comic Math Platform" },
      {
        name: "description",
        content:
          "Spidy Calculator is a free 7-in-1 retro comic math platform: Scientific Keypad, 5 Percentage Tools, 6 Unit Converters, Maths & Fractions, Soroban Abacus, Darts Match Scorer, and Everyday Utilities. Instant, 100% private, zero ads.",
      },
      { property: "og:title", content: "Spidy Calculator — 7-in-1 Retro Comic Math Platform" },
      {
        property: "og:description",
        content:
          "A free online math platform featuring 7 power suites, floating spider navigation, 16-digit pure calculation engine, and on-device Case Files history.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Spidy Calculator",
          description:
            "A free retro comic-styled online math platform with 7 specialized calculator suites.",
          ...(getAbsoluteSiteUrl("/") ? { url: getAbsoluteSiteUrl("/") } : {}),
        },
      },
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQS.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: faq.answer,
            },
          })),
        },
      },
    ],
    links: [{ rel: "canonical", href: getCanonicalUrl("/") }],
  }),
  component: Home,
});

const POWERS = [
  {
    badge: "POW",
    title: "Rapid-Fire Pure Math Engine",
    text: "16-digit IEEE-754 precision with zero eval() vulnerabilities. Calculations resolve instantaneously with zero server lag.",
  },
  {
    badge: "THWIP!",
    title: "Floating Spider Web-Rail",
    text: "Engineered desktop rail navigation with tactile 3D badges, glowing Spider-Halos, animated sub-mode tooltips, and keyboard shortcuts.",
  },
  {
    badge: "ZAP",
    title: "Case File History Archive",
    text: "Every solved mystery is logged in your on-device 20-entry forensic case files. Tap any case to reuse its result on the spot.",
  },
  {
    badge: "BAM",
    title: "Tactile Pop-Art & Audio",
    text: "3D mechanical keycaps with realistic press depth, pure Web Audio API synthesizer waveforms, and Spider-Man audio effects.",
  },
  {
    badge: "WHAM",
    title: "Supersonic Keyboard Combat",
    text: "Full desktop keyboard mastery across all modules: digits, operators, Enter for equals, Esc to clear, Backspace, and shortcuts.",
  },
  {
    badge: "BOOM",
    title: "100% On-Device Privacy",
    text: "Zero tracking cookies, zero third-party telemetry, zero banner ads, and complete offline capability. Your math stays yours.",
  },
] as const;

const STEPS = [
  {
    n: "01",
    title: "PICK YOUR SUITE",
    text: "Select from the 7 specialized suites — Keypad, Percentages, Converters, Fractions, Soroban Abacus, Darts Scorer, or Everyday Tools via the Web-Rail.",
  },
  {
    n: "02",
    title: "INPUT THE MISSION",
    text: "Type digits, drag sliders, flick Soroban beads, or enter match scores. 16 digits of pure precision without drift or rounding errors.",
  },
  {
    n: "03",
    title: "THWIP! THE ANSWER",
    text: "Hit equals and the result lands instantly — complete with formulas, step-by-step breakdowns, and automatic Case File logging.",
  },
] as const;

const MARQUEE = [
  "SPIDY CALCULATOR",
  "THWIP!",
  "7 POWER SUITES",
  "FLOATING SPIDER WEB-RAIL",
  "PRECISION SCIENTIFIC",
  "5 PERCENTAGE TOOLS",
  "6 UNIT CONVERTERS",
  "MATHS & FRACTIONS",
  "SOROBAN ABACUS",
  "DARTS 501 SCORER",
  "EVERYDAY UTILITIES",
  "ZERO EVAL",
  "CASE FILE HISTORY",
  "NO ADS EVER",
  "100% RETRO POP-ART",
] as const;

const STATS = [
  { k: "POWER SUITES", v: "7 COMPLETE" },
  { k: "PRECISION", v: "16 DIGITS" },
  { k: "CASE FILES", v: "20 SAVED" },
  { k: "ADS OR TRACKERS", v: "ZERO EVER" },
] as const;

function Home() {
  const { isInstalled, triggerInstall } = usePwaInstall();
  const reduce = useReducedMotion();
  const marqueeRef = useRef<HTMLDivElement>(null);
  const stepsRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll();
  const webY1 = useTransform(scrollYProgress, [0, 1], [0, -140]);
  const webY2 = useTransform(scrollYProgress, [0, 1], [0, 120]);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash) {
      const id = window.location.hash.replace("#", "");
      const el = document.getElementById(id);
      if (el) {
        window.setTimeout(() => {
          el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
        }, 150);
      }
    }
  }, [reduce]);

  useEffect(() => {
    let disposed = false;
    let revertAnimations: (() => void) | undefined;

    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
      .then(([gsapModule, scrollTriggerModule]) => {
        if (disposed) return;

        const gsap = gsapModule.default;
        const { ScrollTrigger } = scrollTriggerModule;
        gsap.registerPlugin(ScrollTrigger);
        ScrollTrigger.config({ ignoreMobileResize: true });

        const mm = gsap.matchMedia();
        mm.add("(prefers-reduced-motion: no-preference)", () => {
          gsap.to(marqueeRef.current, { xPercent: -50, ease: "none", duration: 24, repeat: -1 });

          const panels = gsap.utils.toArray<HTMLElement>(".step-panel");
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: stepsRef.current,
              start: "top top",
              end: "+=180%",
              scrub: 0.8,
              pin: true,
              anticipatePin: 1,
            },
          });
          panels.forEach((p, i) => {
            if (i === 0) return;
            tl.fromTo(
              p,
              { autoAlpha: 0, y: 60, rotate: i % 2 ? 3 : -3 },
              { autoAlpha: 1, y: 0, rotate: 0, duration: 1 },
              i,
            );
          });

          gsap.utils.toArray<HTMLElement>(".parallax-blob").forEach((b, i) => {
            gsap.to(b, {
              yPercent: i % 2 ? 24 : -24,
              ease: "none",
              scrollTrigger: {
                trigger: statsRef.current,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            });
          });
        });
        mm.add("(prefers-reduced-motion: reduce)", () => {
          gsap.set(".step-panel", { autoAlpha: 1, y: 0, rotate: 0 });
        });
        revertAnimations = () => mm.revert();
      })
      .catch((error: unknown) => {
        console.error("Failed to load homepage scroll animations.", error);
      });

    return () => {
      disposed = true;
      revertAnimations?.();
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <main className="relative overflow-x-clip bg-navy text-paper">
        {/* Comic progress bar */}
        <motion.div
          aria-hidden
          className="fixed inset-x-0 top-0 z-50 h-1.5 origin-left bg-mustard will-change-transform transform-gpu"
          style={{ scaleX: scrollYProgress }}
        />

        <motion.span
          aria-hidden
          style={{ y: webY1 }}
          className="pointer-events-none fixed -top-4 -left-4 z-0 will-change-transform transform-gpu"
        >
          <Web className="h-32 w-32 text-paper/20 min-[400px]:h-44 min-[400px]:w-44 sm:h-80 sm:w-80" />
        </motion.span>
        <motion.span
          aria-hidden
          style={{ y: webY2 }}
          className="pointer-events-none fixed -right-4 -bottom-4 z-0 will-change-transform transform-gpu"
        >
          <Web className="h-32 w-32 rotate-180 text-paper/15 min-[400px]:h-44 min-[400px]:w-44 sm:h-80 sm:w-80" />
        </motion.span>

        {/* Hero */}
        <section className="relative flex min-h-[85vh] sm:min-h-screen flex-col items-center justify-start pt-20 pb-16 sm:justify-center sm:pt-24 sm:pb-24 px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: -16, rotate: -4 }}
            animate={{ opacity: 1, y: 0, rotate: -2 }}
            transition={{ duration: 0.5 }}
            className="font-comic mb-6 inline-block border-4 border-ink bg-mustard px-4 py-1.5 text-base sm:text-lg font-bold text-ink shadow-[4px_4px_0_var(--ink)]"
          >
            ★ ISSUE #1 · SPIDY CALCULATOR ★
          </motion.div>

          <h1 className="font-comic print-shadow-text max-w-5xl text-5xl leading-[0.95] text-paper min-[420px]:text-6xl sm:text-7xl md:text-8xl">
            <span className="text-hero-red">THWIP!</span> <span>LET'S DO</span>{" "}
            <span className="block text-mustard">THE MATH.</span>
          </h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.6 }}
            className="mt-6 max-w-xl font-mono text-sm sm:text-base md:text-lg text-paper/85 leading-relaxed"
          >
            A vintage 1960s pop-art math platform with tactile 3D buttons, 7 specialized calculation
            suites, case-file history, keyboard controls, and floating spider rail navigation.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.5 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-4"
          >
            <Link
              to="/calculator"
              onClick={() => {
                sfxToggle();
                playSpiderManSound();
              }}
              className="comic-btn btn-equals px-8 py-4 text-xl sm:text-2xl font-bold flex items-center gap-2 cursor-pointer shadow-[5px_5px_0_var(--ink)]"
            >
              <span>⚡</span>
              <span>OPEN THE CALCULATOR</span>
            </Link>
            <a
              href="#powers"
              onClick={() => sfxToggle()}
              className="comic-btn btn-blue px-8 py-4 text-xl sm:text-2xl font-bold cursor-pointer shadow-[5px_5px_0_var(--ink)]"
            >
              <span>SEE THE POWERS</span>
            </a>
          </motion.div>

          {!isInstalled && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.85, duration: 0.4 }}
              className="mt-4"
            >
              <button
                type="button"
                onClick={() => {
                  sfxToggle();
                  void triggerInstall();
                }}
                className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-paper/95 hover:bg-mustard px-4 py-1.5 font-mono text-xs font-bold text-ink shadow-[3px_3px_0_var(--ink)] transition-colors cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-hero-red stroke-[2.5]" />
                <span>Install App (iOS · Android · Desktop) — Works Offline</span>
              </button>
            </motion.div>
          )}

          <motion.div
            initial={{ scale: 0, rotate: -30 }}
            animate={{ scale: 1, rotate: 12 }}
            transition={{ delay: 0.95, type: "spring", stiffness: 200, damping: 10 }}
          >
            <Starburst
              label="POW"
              className="animate-wobble absolute top-20 right-[10%] h-16 w-16 text-lg sm:top-28 sm:h-24 sm:w-24 sm:text-2xl hidden min-[480px]:grid"
            />
          </motion.div>
          <motion.div
            initial={{ scale: 0, rotate: 30 }}
            animate={{ scale: 1, rotate: -10 }}
            transition={{ delay: 1.1, type: "spring", stiffness: 200, damping: 10 }}
          >
            <Starburst
              label="ZAP"
              className="animate-wobble absolute bottom-24 left-[8%] h-14 w-14 text-base sm:bottom-32 sm:h-20 sm:w-20 sm:text-xl hidden min-[480px]:grid"
            />
          </motion.div>

          <motion.a
            href="#powers"
            aria-label="Scroll to features"
            animate={{ y: [0, 8, 0] }}
            transition={{ repeat: Infinity, duration: 1.8 }}
            className="font-comic absolute bottom-6 text-mustard text-xl"
          >
            ▼ SCROLL
          </motion.a>
        </section>

        {/* GSAP infinite ticker */}
        <div className="relative overflow-hidden select-none border-y-4 border-ink bg-hero-red py-2.5 sm:py-3 text-paper shadow-[inset_0_0_0_3px_var(--ink)]">
          <div
            ref={marqueeRef}
            className="flex w-max items-center gap-6 sm:gap-8 whitespace-nowrap will-change-transform transform-gpu"
          >
            {[0, 1].map((copy) => (
              <div key={copy} className="flex items-center gap-6 sm:gap-8" aria-hidden={copy === 1}>
                {MARQUEE.map((t) => (
                  <span key={t} className="font-comic text-lg sm:text-2xl font-bold">
                    {t} <span className="text-mustard">✦</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Powers grid */}
        <section id="powers" className="relative mx-auto max-w-5xl scroll-mt-10 px-4 py-20">
          <div className="text-center mb-10">
            <h2 className="font-comic print-shadow-text text-4xl text-paper sm:text-6xl">
              THE HERO'S <span className="text-mustard">POWERS</span>
            </h2>
            <p className="mt-2 font-mono text-sm sm:text-base text-paper/80">
              Engineered with modern frontend standards and zero compromises.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {POWERS.map((p, i) => (
              <motion.div
                key={p.title}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                className="h-full"
              >
                <motion.article
                  {...(reduce
                    ? {}
                    : {
                        animate: {
                          y: [0, -8, 0],
                          rotate: i % 2 ? [0.6, 1.8, 0.6] : [-0.6, -1.8, -0.6],
                        },
                      })}
                  transition={{
                    duration: 3.8 + (i % 2) * 0.8,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: i * 0.35,
                  }}
                  whileHover={{
                    y: -12,
                    scale: 1.02,
                    transition: { duration: 0.2 },
                  }}
                  className="panel relative h-full rounded-xl p-6 cursor-default will-change-transform transform-gpu shadow-[6px_6px_0_0_#0f172a] text-ink"
                >
                  <Starburst
                    label={p.badge}
                    className="absolute -top-4 -right-3 h-12 w-12 -rotate-12 text-sm shadow-md"
                  />
                  <h3 className="font-comic mb-2 text-2xl text-hero-blue sm:text-3xl font-bold">
                    {p.title}
                  </h3>
                  <p className="font-mono text-sm text-ink/80 leading-relaxed">{p.text}</p>
                </motion.article>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Pinned, scrubbed how-it-works (GSAP ScrollTrigger) */}
        <section id="how-it-works" ref={stepsRef} className="relative scroll-mt-20">
          <div className="mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center px-4 py-16 text-center">
            <h2 className="font-comic print-shadow-text mb-8 text-4xl text-paper sm:text-6xl">
              HOW IT <span className="text-mustard">WORKS</span>
            </h2>
            <div className="relative h-[380px] w-full max-w-2xl sm:h-[340px]">
              {STEPS.map((s, i) => (
                <article
                  key={s.n}
                  className={`step-panel panel absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-xl p-8 text-center text-ink ${i === 0 ? "" : "opacity-0"}`}
                  style={i === 0 ? undefined : { visibility: "hidden" }}
                >
                  <span className="font-comic halftone-red grid h-16 w-16 place-items-center rounded-full border-4 border-ink text-2xl text-paper font-bold">
                    {s.n}
                  </span>
                  <h3 className="font-comic text-3xl text-hero-red sm:text-4xl font-bold">
                    {s.title}
                  </h3>
                  <p className="max-w-md font-mono text-sm text-ink/80 sm:text-base leading-relaxed">
                    {s.text}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Stats band with GSAP parallax blobs */}
        <section
          ref={statsRef}
          className="relative overflow-hidden border-y-4 border-ink bg-hero-blue py-16 text-paper"
        >
          <span
            aria-hidden
            className="parallax-blob halftone-red absolute -top-8 left-8 h-24 w-24 rotate-12 opacity-60"
          />
          <span
            aria-hidden
            className="parallax-blob halftone-red absolute -bottom-10 right-16 h-32 w-32 -rotate-6 opacity-50"
          />
          <div className="relative mx-auto grid max-w-5xl gap-8 px-4 text-center sm:grid-cols-2 lg:grid-cols-4">
            {STATS.map((s, i) => (
              <motion.div
                key={s.k}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.45 }}
              >
                <p className="font-comic text-3xl text-mustard sm:text-4xl font-black">{s.v}</p>
                <p className="mt-1 font-mono text-xs tracking-widest text-paper/80 font-bold">
                  {s.k}
                </p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* SEO Guide Section */}
        <section
          id="calculator-guide"
          className="relative mx-auto max-w-5xl scroll-mt-10 px-4 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="font-comic print-shadow-text text-4xl text-paper sm:text-6xl">
              A COMPLETE RETRO <span className="text-mustard">MATH PLATFORM</span>
            </h2>
            <p className="mt-4 font-mono text-sm leading-relaxed text-paper/85 sm:text-base">
              Solve arithmetic, trigonometric formulas, percentages, unit conversions, fractions,
              abacus bead math, darts matches, and everyday calculations directly in your browser.
              Built with pure mathematical state machines, zero tracking, zero advertising, and
              instant on-device execution.
            </p>
          </div>
        </section>

        {/* FAQ Section */}
        <FAQSection />

        {/* Back The Spidy Multiverse / Star & Fork Community Card */}
        <section id="contribute" className="relative mx-auto max-w-5xl px-4 pb-16 sm:pb-24">
          <div className="relative overflow-hidden rounded-3xl border-4 border-ink bg-paper p-6 sm:p-10 shadow-[8px_8px_0_var(--ink)]">
            {/* Halftone & spiderweb background accents */}
            <div
              aria-hidden
              className="halftone-pattern absolute -right-16 -top-16 h-56 w-56 opacity-20 pointer-events-none"
            />
            <div
              aria-hidden
              className="halftone-red absolute -left-12 -bottom-12 h-44 w-44 opacity-25 pointer-events-none"
            />

            <div className="relative z-10 flex flex-col items-center text-center">
              <div className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-mustard px-3.5 py-1 text-xs font-mono font-bold tracking-widest text-ink shadow-[2px_2px_0_var(--ink)] mb-4">
                <span className="text-hero-red">★</span>
                <span>OPEN SOURCE · 100% FREE &amp; AD-FREE</span>
                <span className="text-hero-red">★</span>
              </div>

              <h2 className="font-comic text-4xl text-ink sm:text-5xl lg:text-6xl leading-tight">
                BACK THE <span className="text-hero-red">SPIDY MULTIVERSE!</span>
              </h2>

              <p className="mt-3 max-w-2xl font-mono text-sm text-ink/80 sm:text-base leading-relaxed">
                Spidy Calculator is an open-source comic laboratory crafted with passion. If you
                love the tactile clicks, retro aesthetic, and pure math engines — drop a{" "}
                <span className="font-bold text-ink">Star ⭐</span> on GitHub or{" "}
                <span className="font-bold text-ink">Fork 🧩</span> to build your own custom
                calculation powers!
              </p>

              {/* Action Buttons */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
                <a
                  href="https://github.com/VARA4u-tech/spidy-calculator"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="comic-btn btn-yellow inline-flex items-center gap-2 px-6 py-3 font-comic text-lg sm:text-xl font-bold tracking-wider shadow-[4px_4px_0_var(--ink)] hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                >
                  <Star className="h-5 w-5 fill-amber-400 text-ink" />
                  <span>STAR ON GITHUB</span>
                  <span className="rounded-full bg-ink/10 px-2 py-0.5 text-xs font-mono">
                    ⭐ Free Love
                  </span>
                </a>

                <a
                  href="https://github.com/VARA4u-tech/spidy-calculator/fork"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="comic-btn btn-blue inline-flex items-center gap-2 px-6 py-3 font-comic text-lg sm:text-xl font-bold tracking-wider shadow-[4px_4px_0_var(--ink)] hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                >
                  <GitFork className="h-5 w-5 text-paper" />
                  <span>FORK &amp; CONTRIBUTE</span>
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs font-mono">
                    🍴 Build Powers
                  </span>
                </a>
              </div>

              {/* Quick perks footer */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-6 font-mono text-xs text-ink/70">
                <span className="flex items-center gap-1.5">
                  <span className="text-emerald-600 font-bold">✓</span> No Ads Ever
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="text-emerald-600 font-bold">✓</span> Offline PWA Ready
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="text-emerald-600 font-bold">✓</span> MIT Licensed &amp; Open
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <Footer />
      </main>
    </MotionConfig>
  );
}
