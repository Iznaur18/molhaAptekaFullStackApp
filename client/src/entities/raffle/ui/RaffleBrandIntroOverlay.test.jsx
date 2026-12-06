import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { armRaffleBrandIntro, resetRaffleBrandIntroArm } from "@izibuy/shared-lib";

vi.mock("../../../shared/lib/scheduleOpenAfterPaint.js", () => ({
  prefersReducedMotion: () => false,
  scheduleOpenAfterPaint: (setOpen) => {
    setOpen(true);
    return () => {};
  },
}));
vi.mock("../../../shared/lib/useScrollLock.js", () => ({
  useScrollLock: () => {},
}));

const { RaffleBrandIntroOverlay } = await import("./RaffleBrandIntroOverlay.jsx");

describe("RaffleBrandIntroOverlay", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetRaffleBrandIntroArm();
  });

  afterEach(() => {
    vi.useRealTimers();
    resetRaffleBrandIntroArm();
  });

  it("без arm ничего не рисует", () => {
    const { container } = render(<RaffleBrandIntroOverlay />);
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByText("gitorg")).toBeNull();
  });

  it("navigate только после enterMs, страница не раньше cover", () => {
    const navigate = vi.fn();
    armRaffleBrandIntro(navigate);
    render(<RaffleBrandIntroOverlay />);
    expect(screen.getByText("gitorg")).toBeTruthy();
    expect(navigate).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(navigate).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(1400);
    });
    expect(screen.getByText("gitorg")).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(450);
    });
    expect(screen.queryByText("gitorg")).toBeNull();
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it("повторный arm снова показывает intro и снова navigate", () => {
    const navigate = vi.fn();
    armRaffleBrandIntro(navigate);
    render(<RaffleBrandIntroOverlay />);

    act(() => {
      vi.advanceTimersByTime(400 + 1400);
    });
    act(() => {
      vi.advanceTimersByTime(450);
    });
    expect(screen.queryByText("gitorg")).toBeNull();

    act(() => {
      armRaffleBrandIntro(navigate);
    });
    expect(screen.getByText("gitorg")).toBeTruthy();
    expect(navigate).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(navigate).toHaveBeenCalledTimes(2);
  });
});
