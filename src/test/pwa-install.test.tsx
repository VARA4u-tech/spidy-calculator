import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { PwaInstallUI } from "@/components/PwaInstallUI";
import { Navbar } from "@/components/Navbar";
import {
  resetPwaInstallForTests,
  detectInstallPlatform,
  openInstallGuide,
  type BeforeInstallPromptEvent,
} from "@/lib/pwa-install";

let mockPathname = "/";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    to,
    onClick,
    className,
  }: {
    children?: React.ReactNode;
    to?: string;
    onClick?: React.MouseEventHandler<HTMLAnchorElement>;
    className?: string;
  }) => (
    <a href={to} onClick={onClick} className={className}>
      {children}
    </a>
  ),
  useRouterState: ({
    select,
  }: {
    select?: (s: { location: { pathname: string; hash: string } }) => unknown;
  }) => {
    const state = { location: { pathname: mockPathname, hash: "" } };
    return select ? select(state) : state;
  },
}));

describe("PWA Install UI & Guide Modal", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockPathname = "/";
    resetPwaInstallForTests();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("detects iOS, Android, and Desktop platforms accurately", () => {
    expect(
      detectInstallPlatform(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15",
      ),
    ).toBe("ios");
    expect(
      detectInstallPlatform("Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36"),
    ).toBe("android");
    expect(
      detectInstallPlatform("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0"),
    ).toBe("desktop");
  });

  it("opens guided install modal with iOS/Android/Desktop steps when prompt event is unavailable", () => {
    render(
      <>
        <Navbar />
        <PwaInstallUI />
      </>,
    );

    const installBtn = screen.getByRole("button", { name: /install app/i });
    fireEvent.click(installBtn);

    expect(screen.getByRole("dialog", { name: /install as native app/i })).toBeDefined();

    // Switch across tabs
    fireEvent.click(screen.getByRole("tab", { name: /iphone \/ ipad/i }));
    expect(screen.getByText(/Select “Add to Home Screen”/i)).toBeDefined();

    fireEvent.click(screen.getByRole("tab", { name: /android/i }));
    expect(screen.getByText(/Tap “Install app” or “Add to Home screen”/i)).toBeDefined();

    fireEvent.click(screen.getByRole("tab", { name: /desktop/i }));
    expect(screen.getByText(/Find the Install icon in the Address Bar/i)).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /got it!/i }));
    expect(screen.queryByRole("dialog", { name: /install as native app/i })).toBeNull();
  });

  it("triggers captured native beforeinstallprompt on 1-click install and hides CTAs after installation", async () => {
    render(
      <>
        <Navbar />
        <PwaInstallUI />
      </>,
    );

    const promptMock = vi.fn().mockResolvedValue(undefined);
    const installEvent = new Event("beforeinstallprompt") as BeforeInstallPromptEvent;
    Object.assign(installEvent, {
      platforms: ["web"],
      prompt: promptMock,
      userChoice: Promise.resolve({ outcome: "accepted", platform: "web" }),
    });

    act(() => {
      window.dispatchEvent(installEvent);
    });

    const installBtn = screen.getByRole("button", { name: /install app/i });
    await act(async () => {
      fireEvent.click(installBtn);
    });

    expect(promptMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/THWIP! SPIDY APP INSTALLED!/i)).toBeDefined();
    expect(screen.queryByRole("button", { name: /install app/i })).toBeNull();
  });

  it("shows delayed bottom install banner on /calculator and respects dismissal cooldown", () => {
    mockPathname = "/calculator";
    render(<PwaInstallUI />);

    // Not visible immediately
    expect(screen.queryByText(/INSTALL SPIDY APP!/i)).toBeNull();

    act(() => {
      vi.advanceTimersByTime(6500);
    });

    expect(screen.getByText(/INSTALL SPIDY APP!/i)).toBeDefined();

    // Dismiss persists cooldown
    fireEvent.click(screen.getByRole("button", { name: /dismiss install banner/i }));
    expect(screen.queryByText(/INSTALL SPIDY APP!/i)).toBeNull();
    expect(window.localStorage.getItem("spidy-pwa-install-dismissed-at")).toBeTruthy();

    // Guide modal can still be opened programmatically on demand
    act(() => {
      openInstallGuide();
    });
    expect(screen.getByRole("dialog", { name: /install as native app/i })).toBeDefined();
  });
});
