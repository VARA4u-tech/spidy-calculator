import { useState } from "react";
import { describe, it, expect, beforeEach, beforeAll, afterAll } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ComicNumberField } from "@/components/ui/ComicNumberField";
import { BMICalculator } from "@/components/calculators/BMICalculator";
import { PercentageCalculator } from "@/components/calculators/PercentageCalculator";

class MockPointerEvent extends MouseEvent {
  readonly pointerId: number;
  readonly pointerType: string;

  constructor(type: string, params: PointerEventInit = {}) {
    super(type, params);
    this.pointerId = params.pointerId ?? 1;
    this.pointerType = params.pointerType ?? "touch";
  }
}

function Harness({
  initial = "10",
  allowNegative = false,
}: {
  initial?: string;
  allowNegative?: boolean;
}) {
  const [val, setVal] = useState(initial);
  return (
    <ComicNumberField
      label="Test Amount"
      value={val}
      onChange={setVal}
      step={1}
      allowNegative={allowNegative}
      slider={{ min: -20, max: 100, step: 1 }}
      quickAddChips={[5, 50]}
    />
  );
}

describe("ComicNumberField & upgraded calculator inputs", () => {
  const originalPointerEvent = globalThis.PointerEvent;

  beforeAll(() => {
    if (!globalThis.PointerEvent) {
      globalThis.PointerEvent = MockPointerEvent as unknown as typeof PointerEvent;
    }
  });

  afterAll(() => {
    globalThis.PointerEvent = originalPointerEvent;
  });

  beforeEach(() => {
    window.localStorage.clear();
  });

  it("supports stepper +/- buttons, quick-add chips, and range slider", () => {
    render(<Harness initial="10" />);
    const input = screen.getByRole("textbox", { name: /test amount/i }) as HTMLInputElement;
    expect(input.getAttribute("inputMode")).toBe("decimal");
    expect(input.value).toBe("10");

    fireEvent.click(screen.getByRole("button", { name: /increase test amount/i }));
    expect(input.value).toBe("11");

    fireEvent.click(screen.getByRole("button", { name: /decrease test amount/i }));
    expect(input.value).toBe("10");

    fireEvent.click(screen.getByRole("button", { name: "+50" }));
    expect(input.value).toBe("60");

    const rangeSlider = screen.getByRole("slider", { name: /test amount slider/i });
    fireEvent.change(rangeSlider, { target: { value: "85" } });
    expect(input.value).toBe("85");
  });

  it("supports horizontal drag scrubbing to increment and decrement values", () => {
    render(<Harness initial="20" />);
    const input = screen.getByRole("textbox", { name: /test amount/i }) as HTMLInputElement;
    const scrubHandle = screen.getByRole("slider", {
      name: /drag horizontally to adjust test amount/i,
    });

    // Swipe right +30px => +5 steps
    fireEvent.pointerDown(scrubHandle, { pointerId: 1, pointerType: "touch", clientX: 100 });
    fireEvent.pointerMove(scrubHandle, { pointerId: 1, pointerType: "touch", clientX: 130 });
    fireEvent.pointerUp(scrubHandle, { pointerId: 1, pointerType: "touch", clientX: 130 });
    expect(input.value).toBe("25");

    // Swipe left -18px => -3 steps
    fireEvent.pointerDown(scrubHandle, { pointerId: 2, pointerType: "touch", clientX: 150 });
    fireEvent.pointerMove(scrubHandle, { pointerId: 2, pointerType: "touch", clientX: 132 });
    fireEvent.pointerUp(scrubHandle, { pointerId: 2, pointerType: "touch", clientX: 132 });
    expect(input.value).toBe("22");
  });

  it("opens the built-in Comic Numpad and edits numbers without OS keyboard", () => {
    render(<Harness initial="10" allowNegative />);
    const input = screen.getByRole("textbox", { name: /test amount/i }) as HTMLInputElement;

    fireEvent.click(screen.getByRole("button", { name: /toggle comic numpad for test amount/i }));
    expect(screen.getByRole("dialog", { name: /comic numpad for test amount/i })).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "CLEAR" }));
    fireEvent.click(screen.getByRole("button", { name: "4" }));
    fireEvent.click(screen.getByRole("button", { name: "2" }));
    fireEvent.click(screen.getByRole("button", { name: "." }));
    fireEvent.click(screen.getByRole("button", { name: "5" }));
    fireEvent.click(screen.getByRole("button", { name: /± sign/i }));
    expect(input.value).toBe("-42.5");

    fireEvent.click(screen.getByRole("button", { name: /backspace digit/i }));
    expect(input.value).toBe("-42.");

    fireEvent.click(screen.getByRole("button", { name: /done/i }));
    expect(screen.queryByRole("dialog", { name: /comic numpad for test amount/i })).toBeNull();
  });

  it("updates BMI and Percentage calculations live when adjusting sliders", () => {
    render(<BMICalculator />);
    const weightSlider = screen.getByRole("slider", { name: /weight \(kg\) slider/i });
    fireEvent.change(weightSlider, { target: { value: "90" } });
    // 90 / (1.75^2) = 29.4
    expect(screen.getByText("29.4")).toBeDefined();

    render(<PercentageCalculator activeMode="discount" />);
    const discountSlider = screen.getByRole("slider", { name: /discount rate \(%\) slider/i });
    fireEvent.change(discountSlider, { target: { value: "50" } });
    expect(screen.getByText(/you save 50% off retail/i)).toBeDefined();
  });
});
