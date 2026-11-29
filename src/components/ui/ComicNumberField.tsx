import {
  useState,
  useRef,
  useEffect,
  useCallback,
  useId,
  type PointerEvent,
  type ChangeEvent,
} from "react";
import { Grid3X3, Minus, Plus, MoveHorizontal, Delete, Check } from "lucide-react";
import { playClickSound } from "@/lib/sounds";

export interface ComicSliderConfig {
  min: number;
  max: number;
  step?: number;
  minLabel?: string;
  maxLabel?: string;
}

export interface ComicNumberFieldProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
  placeholder?: string;
  step?: number;
  min?: number;
  max?: number;
  suffix?: string;
  allowNegative?: boolean;
  allowDecimal?: boolean;
  slider?: ComicSliderConfig;
  quickAddChips?: number[];
  compact?: boolean;
  align?: "left" | "center";
}

function roundToPrecision(val: number, step: number): number {
  const stepStr = step.toString();
  const decimals = stepStr.includes(".") ? (stepStr.split(".")[1]?.length ?? 0) : 0;
  return Number(val.toFixed(Math.min(6, decimals + 1)));
}

export function ComicNumberField({
  label,
  value,
  onChange,
  ariaLabel,
  placeholder,
  step = 1,
  min,
  max,
  suffix,
  allowNegative = false,
  allowDecimal = true,
  slider,
  quickAddChips,
  compact = false,
  align = "left",
}: ComicNumberFieldProps) {
  const inputId = useId();
  const [numpadOpen, setNumpadOpen] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const valueRef = useRef(value);
  valueRef.current = value;

  const holdTimeoutRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);
  const pointerHandledRef = useRef(false);
  const pointerResetRef = useRef<number | null>(null);
  const lastSoundRef = useRef<number>(0);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startNumeric: number;
    lastApplied: number;
  } | null>(null);

  const effectiveMin = min !== undefined ? min : allowNegative ? -Infinity : 0;
  const effectiveMax = max !== undefined ? max : Infinity;

  const clearHoldTimers = useCallback(() => {
    if (holdTimeoutRef.current !== null) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (holdIntervalRef.current !== null) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearHoldTimers();
      if (pointerResetRef.current !== null) {
        window.clearTimeout(pointerResetRef.current);
      }
    };
  }, [clearHoldTimers]);

  // Close numpad on outside click or Escape key
  useEffect(() => {
    if (!numpadOpen) return;
    const onPointerDown = (e: globalThis.PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setNumpadOpen(false);
      }
    };
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setNumpadOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [numpadOpen]);

  const clampAndFormat = useCallback(
    (rawNum: number): number => {
      const clamped = Math.min(effectiveMax, Math.max(effectiveMin, rawNum));
      return roundToPrecision(clamped, step);
    },
    [effectiveMax, effectiveMin, step],
  );

  const stepValue = useCallback(
    (delta: number) => {
      const parsed = parseFloat(valueRef.current);
      const current = Number.isFinite(parsed) ? parsed : 0;
      const next = clampAndFormat(current + delta);
      valueRef.current = next.toString();
      onChange(next.toString());
    },
    [clampAndFormat, onChange],
  );

  const startHold = (direction: 1 | -1) => {
    clearHoldTimers();
    if (pointerResetRef.current !== null) {
      window.clearTimeout(pointerResetRef.current);
    }
    pointerHandledRef.current = true;
    playClickSound();
    stepValue(direction * step);

    let ticks = 0;
    holdTimeoutRef.current = window.setTimeout(() => {
      holdIntervalRef.current = window.setInterval(() => {
        ticks += 1;
        const mult = ticks > 20 ? 5 : ticks > 8 ? 2 : 1;
        stepValue(direction * step * mult);
        const now = Date.now();
        if (now - lastSoundRef.current >= 55) {
          lastSoundRef.current = now;
          playClickSound();
        }
      }, 65);
    }, 320);
  };

  const stopHold = () => {
    clearHoldTimers();
    if (pointerResetRef.current !== null) {
      window.clearTimeout(pointerResetRef.current);
    }
    pointerResetRef.current = window.setTimeout(() => {
      pointerHandledRef.current = false;
      pointerResetRef.current = null;
    }, 100);
  };

  const handleStepClick = (direction: 1 | -1) => {
    if (pointerHandledRef.current) {
      pointerHandledRef.current = false;
      return;
    }
    playClickSound();
    stepValue(direction * step);
  };

  // Horizontal scrub gesture on drag handle
  const handleScrubDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    const pointerId = typeof e.pointerId === "number" ? e.pointerId : 1;
    const clientX = typeof e.clientX === "number" && Number.isFinite(e.clientX) ? e.clientX : 0;
    try {
      e.currentTarget.setPointerCapture(pointerId);
    } catch {
      // Safe fallback in jsdom/older browsers
    }
    const parsed = parseFloat(valueRef.current);
    const startNumeric = Number.isFinite(parsed) ? parsed : 0;
    dragRef.current = {
      pointerId,
      startX: clientX,
      startNumeric,
      lastApplied: startNumeric,
    };
    setIsScrubbing(true);
  };

  const handleScrubMove = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const pointerId = typeof e.pointerId === "number" ? e.pointerId : 1;
    if (!drag || drag.pointerId !== pointerId) return;
    const clientX =
      typeof e.clientX === "number" && Number.isFinite(e.clientX) ? e.clientX : drag.startX;

    // Swipe right -> increase, swipe left -> decrease
    const deltaX = clientX - drag.startX;
    const pixelsPerStep = 6;
    const steps = Math.round(deltaX / pixelsPerStep);
    const next = clampAndFormat(drag.startNumeric + steps * step);

    if (next !== drag.lastApplied) {
      drag.lastApplied = next;
      valueRef.current = next.toString();
      onChange(next.toString());

      const now = Date.now();
      if (now - lastSoundRef.current >= 50) {
        lastSoundRef.current = now;
        playClickSound();
      }
    }
  };

  const handleScrubEnd = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const pointerId = typeof e.pointerId === "number" ? e.pointerId : 1;
    if (!drag || drag.pointerId !== pointerId) return;
    dragRef.current = null;
    setIsScrubbing(false);
    try {
      if (e.currentTarget.hasPointerCapture(pointerId)) {
        e.currentTarget.releasePointerCapture(pointerId);
      }
    } catch {
      // Safe fallback
    }
  };

  const handleTextChange = (e: ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    // Allow intermediate editing states like "", "-", "12.", "-0."
    const pattern = allowDecimal
      ? allowNegative
        ? /^-?\d*\.?\d*$/
        : /^\d*\.?\d*$/
      : allowNegative
        ? /^-?\d*$/
        : /^\d*$/;
    if (pattern.test(raw)) {
      onChange(raw);
    }
  };

  const handleNumpadPress = (key: string) => {
    playClickSound();
    if (key === "CLR") {
      onChange("");
      return;
    }
    if (key === "DONE") {
      setNumpadOpen(false);
      return;
    }
    if (key === "BACK") {
      onChange(value.slice(0, -1));
      return;
    }
    if (key === "±") {
      if (!allowNegative) return;
      if (value.startsWith("-")) {
        onChange(value.slice(1));
      } else {
        onChange(value ? `-${value}` : "-");
      }
      return;
    }
    if (key === ".") {
      if (!allowDecimal || value.includes(".")) return;
      if (value === "" || value === "-") {
        onChange(`${value}0.`);
      } else {
        onChange(`${value}.`);
      }
      return;
    }
    // Digit 0-9
    if (value === "0") {
      onChange(key);
    } else if (value === "-0") {
      onChange(`-${key}`);
    } else {
      onChange(`${value}${key}`);
    }
  };

  const numericForSlider = (() => {
    if (!slider) return 0;
    const parsed = parseFloat(value);
    const val = Number.isFinite(parsed) ? parsed : slider.min;
    return Math.min(slider.max, Math.max(slider.min, val));
  })();

  const sliderPercent = slider
    ? Math.max(
        0,
        Math.min(100, ((numericForSlider - slider.min) / (slider.max - slider.min || 1)) * 100),
      )
    : 0;

  return (
    <div ref={containerRef} className="relative space-y-2 min-w-0">
      {/* Top Label + Scrub Handle Row */}
      {(label || !compact) && (
        <div className="flex items-center justify-between gap-1.5">
          {label && (
            <label
              htmlFor={inputId}
              className="font-comic text-xs font-bold uppercase text-ink truncate"
            >
              {label}
            </label>
          )}
          <div
            role="slider"
            tabIndex={0}
            aria-label={`Drag horizontally to adjust ${label || ariaLabel || "number"}`}
            aria-valuenow={Number.isFinite(parseFloat(value)) ? parseFloat(value) : 0}
            aria-valuemin={Number.isFinite(effectiveMin) ? effectiveMin : undefined}
            aria-valuemax={Number.isFinite(effectiveMax) ? effectiveMax : undefined}
            onPointerDown={handleScrubDown}
            onPointerMove={handleScrubMove}
            onPointerUp={handleScrubEnd}
            onPointerCancel={handleScrubEnd}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowUp") {
                e.preventDefault();
                playClickSound();
                stepValue(step);
              } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                e.preventDefault();
                playClickSound();
                stepValue(-step);
              }
            }}
            title="Press and drag left or right to adjust without typing"
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-ink px-2 py-0.5 font-mono text-[9px] font-bold uppercase touch-none select-none cursor-ew-resize transition-colors ${
              isScrubbing
                ? "bg-mustard text-ink ring-2 ring-hero-blue"
                : "bg-parchment text-ink/75 hover:bg-mustard/60"
            }`}
          >
            <MoveHorizontal className="h-2.5 w-2.5" />
            <span>{compact ? "SLIDE" : "DRAG"}</span>
          </div>
        </div>
      )}

      {/* Main Unified Control Bar: [-] [Input + Suffix + NumpadBtn] [+] */}
      <div
        className={`flex items-stretch rounded-xl border-3 border-ink bg-parchment shadow-[3px_3px_0_0_var(--ink)] overflow-hidden ${
          numpadOpen ? "ring-2 ring-hero-blue" : ""
        }`}
      >
        <button
          type="button"
          onPointerDown={() => startHold(-1)}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          onClick={() => handleStepClick(-1)}
          aria-label={`Decrease ${label || ariaLabel || "value"}`}
          title={`Decrease by ${step}`}
          className={`flex items-center justify-center border-r-2 border-ink bg-paper hover:bg-mustard/40 active:bg-mustard text-ink cursor-pointer touch-none select-none shrink-0 transition-colors ${
            compact ? "w-7 sm:w-8" : "w-10 sm:w-11"
          }`}
        >
          <Minus className={compact ? "h-3.5 w-3.5 stroke-[3]" : "h-4 w-4 stroke-[3]"} />
        </button>

        <div className="relative flex flex-1 items-center min-w-0 bg-parchment">
          <input
            id={inputId}
            type="text"
            inputMode={allowDecimal ? "decimal" : "numeric"}
            aria-label={ariaLabel || label || "Numeric value"}
            placeholder={placeholder}
            value={value}
            onChange={handleTextChange}
            onWheel={(e) => e.currentTarget.blur()}
            className={`w-full min-w-0 bg-transparent font-mono font-bold text-ink outline-none focus:bg-white ${
              align === "center" ? "text-center" : "text-left"
            } ${
              compact
                ? "px-1.5 py-2 text-base sm:text-lg"
                : suffix
                  ? "pl-3 pr-16 py-2.5 sm:py-3 text-lg sm:text-xl"
                  : "pl-3 pr-10 py-2.5 sm:py-3 text-lg sm:text-xl"
            }`}
          />

          {suffix && !compact && (
            <span className="pointer-events-none absolute right-9 top-1/2 -translate-y-1/2 font-comic text-xs font-black text-ink/70 select-none">
              {suffix}
            </span>
          )}

          <button
            type="button"
            onClick={() => {
              playClickSound();
              setNumpadOpen((prev) => !prev);
            }}
            aria-expanded={numpadOpen}
            aria-label={`Toggle comic numpad for ${label || ariaLabel || "value"}`}
            title="Open built-in Comic Numpad"
            className={`shrink-0 flex items-center justify-center rounded-lg border border-ink/40 cursor-pointer transition-colors ${
              compact ? "mr-1 h-6 w-6" : "mr-1.5 h-8 w-8"
            } ${
              numpadOpen
                ? "bg-hero-blue text-paper border-ink"
                : "bg-paper text-ink/80 hover:bg-mustard"
            }`}
          >
            <Grid3X3 className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
          </button>
        </div>

        <button
          type="button"
          onPointerDown={() => startHold(1)}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          onClick={() => handleStepClick(1)}
          aria-label={`Increase ${label || ariaLabel || "value"}`}
          title={`Increase by ${step}`}
          className={`flex items-center justify-center border-l-2 border-ink bg-paper hover:bg-mustard/40 active:bg-mustard text-ink cursor-pointer touch-none select-none shrink-0 transition-colors ${
            compact ? "w-7 sm:w-8" : "w-10 sm:w-11"
          }`}
        >
          <Plus className={compact ? "h-3.5 w-3.5 stroke-[3]" : "h-4 w-4 stroke-[3]"} />
        </button>
      </div>

      {/* Optional Tactile Comic Range Slider */}
      {slider && (
        <div className="space-y-1 pt-0.5">
          <div className="relative flex items-center">
            <input
              type="range"
              min={slider.min}
              max={slider.max}
              step={slider.step ?? step}
              value={numericForSlider}
              aria-label={`${label || ariaLabel || "Value"} slider`}
              onChange={(e) => {
                onChange(e.target.value);
              }}
              className="h-3 w-full cursor-pointer appearance-none rounded-full border-2 border-ink bg-parchment accent-hero-red shadow-[1px_1px_0_var(--ink)]"
              style={{
                background: `linear-gradient(to right, #facc15 0%, #facc15 ${sliderPercent}%, #faf3e0 ${sliderPercent}%, #faf3e0 100%)`,
              }}
            />
          </div>
          <div className="flex justify-between font-mono text-[10px] font-bold text-ink/60">
            <span>{slider.minLabel ?? `${slider.min}${suffix ? ` ${suffix}` : ""}`}</span>
            <span>{slider.maxLabel ?? `${slider.max}${suffix ? ` ${suffix}` : ""}`}</span>
          </div>
        </div>
      )}

      {/* Optional Quick-Add Additive Chips */}
      {quickAddChips && quickAddChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {quickAddChips.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                playClickSound();
                stepValue(chip);
              }}
              className="rounded-lg border-2 border-ink bg-paper px-2 py-0.5 font-mono text-[11px] font-bold text-ink shadow-[1px_1px_0_0_var(--ink)] hover:bg-mustard active:translate-y-0.5 cursor-pointer"
            >
              {chip > 0 ? `+${chip}` : chip}
            </button>
          ))}
        </div>
      )}

      {/* Pop-Up / Mobile-Docked Spidy Comic Numpad */}
      {numpadOpen && (
        <div
          role="dialog"
          aria-label={`Comic Numpad for ${label || ariaLabel || "number"}`}
          className={`max-sm:fixed max-sm:inset-x-3 max-sm:bottom-3 max-sm:z-50 sm:absolute sm:top-[calc(100%+6px)] sm:z-40 sm:w-64 rounded-2xl border-4 border-ink bg-paper p-3 shadow-[6px_6px_0_0_var(--ink)] space-y-2 ${
            compact ? "sm:left-1/2 sm:-translate-x-1/2" : "sm:left-0"
          }`}
        >
          {/* Mini Display inside Mobile Numpad */}
          <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-ink bg-ink px-3 py-2 text-paper">
            <span className="font-comic text-[11px] tracking-wider text-mustard uppercase truncate">
              {label || ariaLabel || "VALUE"}
            </span>
            <span className="font-mono text-base font-black truncate">
              {value || "0"}
              {suffix ? ` ${suffix}` : ""}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {["7", "8", "9", "4", "5", "6", "1", "2", "3"].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleNumpadPress(digit)}
                className="h-11 rounded-xl border-2 border-ink bg-parchment font-comic text-lg font-black text-ink shadow-[2px_2px_0_0_var(--ink)] hover:bg-mustard active:translate-y-0.5 cursor-pointer"
              >
                {digit}
              </button>
            ))}

            <button
              type="button"
              onClick={() => handleNumpadPress(allowDecimal ? "." : allowNegative ? "±" : "CLR")}
              className="h-11 rounded-xl border-2 border-ink bg-paper font-comic text-base font-black text-ink shadow-[2px_2px_0_0_var(--ink)] hover:bg-mustard active:translate-y-0.5 cursor-pointer"
            >
              {allowDecimal ? "." : allowNegative ? "±" : "CLR"}
            </button>

            <button
              type="button"
              onClick={() => handleNumpadPress("0")}
              className="h-11 rounded-xl border-2 border-ink bg-parchment font-comic text-lg font-black text-ink shadow-[2px_2px_0_0_var(--ink)] hover:bg-mustard active:translate-y-0.5 cursor-pointer"
            >
              0
            </button>

            <button
              type="button"
              onClick={() => handleNumpadPress("BACK")}
              aria-label="Backspace digit"
              className="flex h-11 items-center justify-center rounded-xl border-2 border-ink bg-hero-red/15 font-comic text-base font-black text-hero-red shadow-[2px_2px_0_0_var(--ink)] hover:bg-hero-red hover:text-paper active:translate-y-0.5 cursor-pointer"
            >
              <Delete className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {allowNegative && allowDecimal && (
              <button
                type="button"
                onClick={() => handleNumpadPress("±")}
                className="h-10 rounded-xl border-2 border-ink bg-paper font-comic text-sm font-black text-ink shadow-[2px_2px_0_0_var(--ink)] hover:bg-mustard cursor-pointer"
              >
                ± SIGN
              </button>
            )}
            <button
              type="button"
              onClick={() => handleNumpadPress("CLR")}
              className={`h-10 rounded-xl border-2 border-ink bg-hero-red font-comic text-xs font-black text-paper shadow-[2px_2px_0_0_var(--ink)] hover:brightness-110 cursor-pointer ${
                allowNegative && allowDecimal ? "col-span-1" : "col-span-1"
              }`}
            >
              CLEAR
            </button>
            <button
              type="button"
              onClick={() => handleNumpadPress("DONE")}
              className={`flex h-10 items-center justify-center gap-1 rounded-xl border-2 border-ink bg-emerald-600 font-comic text-xs font-black text-paper shadow-[2px_2px_0_0_var(--ink)] hover:brightness-110 cursor-pointer ${
                allowNegative && allowDecimal ? "col-span-1" : "col-span-2"
              }`}
            >
              <Check className="h-3.5 w-3.5 stroke-[3]" />
              <span>DONE</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
