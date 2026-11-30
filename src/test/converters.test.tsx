import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ConvertersCalculator } from "@/components/calculators/ConvertersCalculator";

describe("ConvertersCalculator 6 converter types", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it(
    "switches smoothly across all 6 converter types even when activeMode='length' is passed",
    {
      timeout: 15000,
    },
    () => {
      const onModeChange = vi.fn();
      const { container } = render(
        <ConvertersCalculator activeMode="length" onModeChange={onModeChange} />,
      );
      const getHeading = () => container.querySelector("h2")?.textContent;

      // 1. Default: Length Converter
      expect(getHeading()).toBe("Length Converter");
      expect(screen.getByText(/10 mm × 0.1 = 1 cm/i)).toBeDefined();

      // 2. Weight
      fireEvent.click(screen.getByText("WEIGHT").closest("button")!);
      expect(getHeading()).toBe("Weight Converter");
      expect(screen.getByText(/10 mg × 0.001 = 0.01 g/i)).toBeDefined();
      expect(onModeChange).toHaveBeenCalledWith("weight");

      // 3. Volume
      fireEvent.click(screen.getByText("VOLUME").closest("button")!);
      expect(getHeading()).toBe("Volume Converter");
      expect(screen.getByText(/10 mL × 0.001 = 0.01 L/i)).toBeDefined();
      expect(onModeChange).toHaveBeenCalledWith("volume");

      // 4. Temperature (also tests negative adjustment)
      fireEvent.click(screen.getByText("TEMPERATURE").closest("button")!);
      expect(getHeading()).toBe("Temperature Converter");
      expect(screen.getByText(/10 °C = 50 °F/i)).toBeDefined();
      expect(onModeChange).toHaveBeenCalledWith("temperature");

      // Step negative temperature via quick chip (-10 twice: 10 -> 0 -> -10)
      const minusTenBtn = screen.getByText("-10").closest("button")!;
      fireEvent.click(minusTenBtn);
      fireEvent.click(minusTenBtn);
      expect(screen.getByText(/-10 °C = 14 °F/i)).toBeDefined();

      // 5. Speed
      fireEvent.click(screen.getByText("SPEED").closest("button")!);
      expect(getHeading()).toBe("Speed Converter");
      expect(onModeChange).toHaveBeenCalledWith("speed");

      // 6. Time
      fireEvent.click(screen.getByText("TIME").closest("button")!);
      expect(getHeading()).toBe("Time Converter");
      expect(onModeChange).toHaveBeenCalledWith("time");

      // Swap time units (s <-> min)
      fireEvent.click(screen.getByLabelText(/swap from and to units/i));
      const fromSelect = screen.getByLabelText(/from unit/i) as HTMLSelectElement;
      expect(fromSelect.value).toBe("min");

      // Switch back to Length cleanly
      fireEvent.click(screen.getByText("LENGTH").closest("button")!);
      expect(getHeading()).toBe("Length Converter");
    },
  );
});
