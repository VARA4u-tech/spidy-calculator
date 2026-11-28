import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { DartsCalculator } from "@/components/calculators/DartsCalculator";
import { DARTBOARD_SECTORS } from "@/lib/darts";

describe("DartsCalculator interactive 2D dartboard", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders the clickable 2D dartboard with all sectors, outer bull, and bullseye by default", () => {
    render(<DartsCalculator />);

    expect(screen.getByRole("img", { name: /interactive 2d pop-art dartboard/i })).toBeDefined();
    expect(screen.getByRole("button", { name: /bullseye \(50 points\)/i })).toBeDefined();
    expect(screen.getByRole("button", { name: /outer bull \(25 points\)/i })).toBeDefined();
    expect(screen.getByRole("button", { name: /triple 20 \(60 points\)/i })).toBeDefined();
    expect(screen.getByRole("button", { name: /double 16 \(32 points\)/i })).toBeDefined();
    expect(DARTBOARD_SECTORS).toHaveLength(20);
  });

  it("scores a 180 turn when tapping Triple 20 three times on the 2D dartboard", () => {
    render(<DartsCalculator />);

    expect(screen.getByText(/SPIDY'S TURN \(DART 1 OF 3\)/i)).toBeDefined();
    const triple20 = screen.getByRole("button", { name: /triple 20 \(60 points\)/i });

    fireEvent.click(triple20);
    expect(screen.getByText(/SPIDY'S TURN \(DART 2 OF 3\)/i)).toBeDefined();
    expect(screen.getByText("441")).toBeDefined(); // Live remaining 501 - 60

    fireEvent.click(triple20);
    expect(screen.getByText(/SPIDY'S TURN \(DART 3 OF 3\)/i)).toBeDefined();
    expect(screen.getByText("381")).toBeDefined(); // Live remaining 501 - 120

    fireEvent.click(triple20);

    // Turn submitted -> Spidy score now 321, status shows 180, active player switches to Goblin
    expect(screen.getByText("321")).toBeDefined();
    expect(screen.getByText(/180!! MAXIMUM BY SPIDY!/i)).toBeDefined();
    expect(screen.getByText(/GOBLIN'S TURN \(DART 1 OF 3\)/i)).toBeDefined();
  });

  it("supports Bullseye, Outer Bull, and undoing a mis-tapped dart", () => {
    render(<DartsCalculator activeMode="301" />);

    const bullseye = screen.getByRole("button", { name: /bullseye \(50 points\)/i });
    const outerBull = screen.getByRole("button", { name: /outer bull \(25 points\)/i });

    fireEvent.click(bullseye);
    expect(screen.getByText("251")).toBeDefined(); // 301 - 50

    const undoBtn = screen.getByRole("button", { name: /undo last dart/i });
    fireEvent.click(undoBtn);
    expect(screen.getAllByText("301")).toHaveLength(2); // Reverted cleanly for both players

    fireEvent.click(outerBull);
    expect(screen.getByText("276")).toBeDefined(); // 301 - 25
  });

  it("switches smoothly between the 2D dartboard and number keypad", () => {
    render(<DartsCalculator />);

    fireEvent.click(screen.getByRole("button", { name: /number keypad/i }));
    expect(screen.getByRole("button", { name: /triple \(3×\)/i })).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /2d dartboard/i }));
    expect(screen.getByRole("img", { name: /interactive 2d pop-art dartboard/i })).toBeDefined();
  });
});
