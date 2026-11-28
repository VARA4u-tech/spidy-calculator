import { useState, type KeyboardEvent } from "react";
import { Crosshair, Sparkles } from "lucide-react";
import { DARTBOARD_SECTORS } from "@/lib/darts";

export interface Dartboard2DProps {
  onThrowDart: (multiplier: 1 | 2 | 3, segment: number) => void;
  disabled?: boolean;
  /** Suggested segment label to highlight (e.g. "T20", "D16", "Bull", "25", "20"). */
  recommendedLabel?: string | null;
  /** Last dart label tapped in the current turn for momentary comic flash feedback. */
  lastHitLabel?: string | null;
}

interface HoveredTarget {
  label: string;
  score: number;
  description: string;
}

const RADII = {
  innerBull: 16,
  outerBull: 34,
  innerSingleOuter: 86,
  tripleOuter: 106,
  outerSingleOuter: 152,
  doubleOuter: 172,
  boardOuter: 214,
  numberRingMid: 193,
} as const;

function polarToCartesian(radius: number, angleDeg: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Number((radius * Math.cos(rad)).toFixed(3)),
    y: Number((radius * Math.sin(rad)).toFixed(3)),
  };
}

function describeAnnularSector(
  innerR: number,
  outerR: number,
  startAngleDeg: number,
  endAngleDeg: number,
): string {
  const outerStart = polarToCartesian(outerR, startAngleDeg);
  const outerEnd = polarToCartesian(outerR, endAngleDeg);
  const innerEnd = polarToCartesian(innerR, endAngleDeg);
  const innerStart = polarToCartesian(innerR, startAngleDeg);

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerR} ${outerR} 0 0 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerR} ${innerR} 0 0 0 ${innerStart.x} ${innerStart.y}`,
    "Z",
  ].join(" ");
}

function formatDartLabel(multiplier: 1 | 2 | 3, segment: number): string {
  if (segment === 0) return "Miss";
  if (segment === 25) return multiplier === 2 ? "Bull" : "25";
  if (multiplier === 3) return `T${segment}`;
  if (multiplier === 2) return `D${segment}`;
  return `${segment}`;
}

function formatDartDescription(
  multiplier: 1 | 2 | 3,
  segment: number,
): {
  score: number;
  description: string;
} {
  if (segment === 0) return { score: 0, description: "Miss (0 points)" };
  if (segment === 25) {
    return multiplier === 2
      ? { score: 50, description: "Bullseye (50 points)" }
      : { score: 25, description: "Outer Bull (25 points)" };
  }
  const prefix = multiplier === 3 ? "Triple" : multiplier === 2 ? "Double" : "Single";
  const score = segment * multiplier;
  return { score, description: `${prefix} ${segment} (${score} points)` };
}

export function Dartboard2D({
  onThrowDart,
  disabled = false,
  recommendedLabel = null,
  lastHitLabel = null,
}: Dartboard2DProps) {
  const [hovered, setHovered] = useState<HoveredTarget | null>(null);

  const triggerThrow = (multiplier: 1 | 2 | 3, segment: number) => {
    if (disabled) return;
    onThrowDart(multiplier, segment);
  };

  const handleKeyThrow = (e: KeyboardEvent<SVGElement>, multiplier: 1 | 2 | 3, segment: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      triggerThrow(multiplier, segment);
    }
  };

  const handleHover = (multiplier: 1 | 2 | 3, segment: number) => {
    if (disabled) return;
    const label = formatDartLabel(multiplier, segment);
    const { score, description } = formatDartDescription(multiplier, segment);
    setHovered({ label, score, description });
  };

  const normalizedRecommended = recommendedLabel?.trim() ?? null;

  return (
    <div className="flex flex-col items-center space-y-3">
      {/* Top Pop-Art Aim & Checkout HUD Strip */}
      <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-ink bg-parchment px-3 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <Crosshair className="h-4 w-4 shrink-0 text-hero-red" />
          <span className="font-comic text-xs sm:text-sm font-bold text-ink truncate">
            {hovered
              ? `AIMING: ${hovered.label} · ${hovered.score} PTS`
              : lastHitLabel
                ? `LAST DART: ${lastHitLabel}! TAP NEXT TARGET`
                : "TAP ANY RING OR BULLSEYE TO SCORE"}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {normalizedRecommended && (
            <span className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-mustard px-2.5 py-0.5 font-comic text-[10px] sm:text-xs font-black text-ink shadow-[1px_1px_0_var(--ink)]">
              <Sparkles className="h-3 w-3 text-hero-red" />
              TARGET: {normalizedRecommended}
            </span>
          )}
          <button
            type="button"
            disabled={disabled}
            onClick={() => triggerThrow(1, 0)}
            className="rounded-lg border-2 border-ink bg-ink/15 hover:bg-ink/25 px-2.5 py-1 font-comic text-[11px] font-bold text-ink cursor-pointer disabled:opacity-50"
          >
            MISS (0)
          </button>
        </div>
      </div>

      {/* Interactive SVG Pop-Art Dartboard */}
      <div className="relative flex w-full max-w-[440px] items-center justify-center rounded-2xl border-3 border-ink bg-navy/95 p-2 sm:p-3 shadow-[4px_4px_0_0_var(--ink)]">
        <svg
          viewBox="-222 -222 444 444"
          role="img"
          aria-label="Interactive 2D Pop-Art Dartboard"
          className="h-auto w-full max-w-[410px] touch-manipulation select-none drop-shadow-[0_6px_0_rgba(15,23,42,0.85)]"
        >
          <defs>
            <pattern id="spidy-halftone-rim" width="8" height="8" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.2" fill="rgba(255,255,255,0.08)" />
            </pattern>
          </defs>

          {/* Outer Comic Ink Backdrop & Number Ring */}
          <circle
            cx="0"
            cy="0"
            r={RADII.boardOuter}
            fill="#0f172a"
            stroke="#0f172a"
            strokeWidth="4"
          />
          <circle
            cx="0"
            cy="0"
            r={RADII.boardOuter - 2}
            fill="url(#spidy-halftone-rim)"
            pointerEvents="none"
          />

          {/* Subtle Comic Ring Rim Accent */}
          <circle
            cx="0"
            cy="0"
            r={RADII.boardOuter - 4}
            fill="none"
            stroke="#facc15"
            strokeOpacity="0.35"
            strokeWidth="2"
            strokeDasharray="6 6"
            pointerEvents="none"
          />

          {/* 20 Clockwise Sectors */}
          {DARTBOARD_SECTORS.map((segment, index) => {
            const centerAngle = -90 + index * 18;
            const startAngle = centerAngle - 9;
            const endAngle = centerAngle + 9;
            const isEven = index % 2 === 0;

            const singleFill = isEven ? "#1a1e2d" : "#fef3c7";
            const ringFill = isEven ? "#be2629" : "#15803d";

            const rings: Array<{
              multiplier: 1 | 2 | 3;
              innerR: number;
              outerR: number;
              fill: string;
              key: string;
            }> = [
              {
                key: `double-${segment}`,
                multiplier: 2,
                innerR: RADII.outerSingleOuter,
                outerR: RADII.doubleOuter,
                fill: ringFill,
              },
              {
                key: `outer-single-${segment}`,
                multiplier: 1,
                innerR: RADII.tripleOuter,
                outerR: RADII.outerSingleOuter,
                fill: singleFill,
              },
              {
                key: `triple-${segment}`,
                multiplier: 3,
                innerR: RADII.innerSingleOuter,
                outerR: RADII.tripleOuter,
                fill: ringFill,
              },
              {
                key: `inner-single-${segment}`,
                multiplier: 1,
                innerR: RADII.outerBull,
                outerR: RADII.innerSingleOuter,
                fill: singleFill,
              },
            ];

            const numPos = polarToCartesian(RADII.numberRingMid, centerAngle);

            return (
              <g key={segment}>
                {rings.map((ring) => {
                  const label = formatDartLabel(ring.multiplier, segment);
                  const { description } = formatDartDescription(ring.multiplier, segment);
                  const isHovered = hovered?.label === label;
                  const isRecommended = normalizedRecommended === label;
                  const isLastHit = lastHitLabel === label;

                  let activeFill = ring.fill;
                  if (isRecommended) {
                    activeFill = "#facc15";
                  } else if (isHovered) {
                    activeFill = "#38bdf8";
                  } else if (isLastHit) {
                    activeFill = "#fb923c";
                  }

                  return (
                    <path
                      key={ring.key}
                      d={describeAnnularSector(ring.innerR, ring.outerR, startAngle, endAngle)}
                      fill={activeFill}
                      stroke="#0f172a"
                      strokeWidth={isRecommended || isHovered ? "2.6" : "1.8"}
                      role="button"
                      tabIndex={disabled ? -1 : 0}
                      aria-label={description}
                      data-dart-label={label}
                      className="cursor-pointer transition-colors duration-100 outline-none focus-visible:brightness-125"
                      onClick={() => triggerThrow(ring.multiplier, segment)}
                      onKeyDown={(e) => handleKeyThrow(e, ring.multiplier, segment)}
                      onMouseEnter={() => handleHover(ring.multiplier, segment)}
                      onMouseLeave={() => setHovered(null)}
                      onFocus={() => handleHover(ring.multiplier, segment)}
                      onBlur={() => setHovered(null)}
                    />
                  );
                })}

                {/* Outer Ring Number Badge */}
                <text
                  x={numPos.x}
                  y={numPos.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={
                    hovered?.label === `${segment}` ||
                    hovered?.label === `D${segment}` ||
                    hovered?.label === `T${segment}`
                      ? "#facc15"
                      : "#faf3e0"
                  }
                  fontSize="16"
                  fontWeight="900"
                  style={{ fontFamily: "var(--font-comic, Impact, sans-serif)" }}
                  pointerEvents="none"
                >
                  {segment}
                </text>
              </g>
            );
          })}

          {/* Outer Bull (25 points) */}
          <circle
            cx="0"
            cy="0"
            r={RADII.outerBull}
            fill={
              normalizedRecommended === "25"
                ? "#facc15"
                : hovered?.label === "25"
                  ? "#38bdf8"
                  : lastHitLabel === "25"
                    ? "#fb923c"
                    : "#15803d"
            }
            stroke="#0f172a"
            strokeWidth="2.5"
            role="button"
            tabIndex={disabled ? -1 : 0}
            aria-label="Outer Bull (25 points)"
            data-dart-label="25"
            className="cursor-pointer transition-colors duration-100 outline-none"
            onClick={() => triggerThrow(1, 25)}
            onKeyDown={(e) => handleKeyThrow(e, 1, 25)}
            onMouseEnter={() => handleHover(1, 25)}
            onMouseLeave={() => setHovered(null)}
            onFocus={() => handleHover(1, 25)}
            onBlur={() => setHovered(null)}
          />

          {/* Inner Bull / Bullseye (50 points) */}
          <circle
            cx="0"
            cy="0"
            r={RADII.innerBull}
            fill={
              normalizedRecommended === "Bull"
                ? "#facc15"
                : hovered?.label === "Bull"
                  ? "#38bdf8"
                  : lastHitLabel === "Bull"
                    ? "#fb923c"
                    : "#be2629"
            }
            stroke="#0f172a"
            strokeWidth="2.5"
            role="button"
            tabIndex={disabled ? -1 : 0}
            aria-label="Bullseye (50 points)"
            data-dart-label="Bull"
            className="cursor-pointer transition-colors duration-100 outline-none"
            onClick={() => triggerThrow(2, 25)}
            onKeyDown={(e) => handleKeyThrow(e, 2, 25)}
            onMouseEnter={() => handleHover(2, 25)}
            onMouseLeave={() => setHovered(null)}
            onFocus={() => handleHover(2, 25)}
            onBlur={() => setHovered(null)}
          />
        </svg>
      </div>

      {/* Quick Legend Footer */}
      <div className="flex flex-wrap items-center justify-center gap-3 font-mono text-[10px] sm:text-xs text-ink/75">
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full border border-ink bg-[#be2629]" /> Outer Ring =
          Double (2×)
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full border border-ink bg-[#15803d]" /> Inner Ring =
          Triple (3×)
        </span>
        {normalizedRecommended && (
          <span className="inline-flex items-center gap-1 font-bold text-ink">
            <span className="h-2.5 w-2.5 rounded-full border border-ink bg-[#facc15]" /> Recommended
            Checkout
          </span>
        )}
      </div>
    </div>
  );
}
