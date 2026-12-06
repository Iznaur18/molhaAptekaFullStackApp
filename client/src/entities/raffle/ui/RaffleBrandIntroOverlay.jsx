import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import {
  prefersReducedMotion,
  scheduleOpenAfterPaint,
} from "../../../shared/lib/scheduleOpenAfterPaint.js";
import { useScrollLock } from "../../../shared/lib/useScrollLock.js";
import {
  RAFFLE_BRAND_INTRO_MOTION,
  clearRaffleBrandIntro,
  flushRaffleBrandIntroNavigate,
  getRaffleBrandIntroGeneration,
  isRaffleBrandIntroPending,
  subscribeRaffleBrandIntro,
} from "../lib/raffleBrandIntroMotion.js";

import "./RaffleBrandIntroOverlay.css";

/**
 * Один прогон: fade-in поверх текущего экрана → navigate под cover → hold → fade-out.
 */
function RaffleBrandIntroOverlayRun() {
  const [phase, setPhase] = useState(() =>
    prefersReducedMotion() ? "done" : "entering",
  );

  const visible = phase === "entering" || phase === "hold" || phase === "fading";
  useScrollLock(visible);

  useEffect(() => {
    if (phase === "done") {
      clearRaffleBrandIntro();
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== "entering") {
      return undefined;
    }

    return scheduleOpenAfterPaint((open) => {
      if (open) {
        setPhase("hold");
      }
    });
  }, [phase]);

  useEffect(() => {
    if (phase !== "hold") {
      return undefined;
    }

    const coverTimer = window.setTimeout(() => {
      flushRaffleBrandIntroNavigate();
    }, RAFFLE_BRAND_INTRO_MOTION.enterMs);

    const holdTimer = window.setTimeout(() => {
      setPhase("fading");
    }, RAFFLE_BRAND_INTRO_MOTION.enterMs + RAFFLE_BRAND_INTRO_MOTION.holdMs);

    return () => {
      window.clearTimeout(coverTimer);
      window.clearTimeout(holdTimer);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "fading") {
      return undefined;
    }

    const fadeTimer = window.setTimeout(() => {
      setPhase("done");
    }, RAFFLE_BRAND_INTRO_MOTION.fadeMs);

    return () => {
      window.clearTimeout(fadeTimer);
    };
  }, [phase]);

  if (!visible || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      className={[
        "raffle-brand-intro",
        phase === "hold" ? "raffle-brand-intro--visible" : "",
        phase === "fading" ? "raffle-brand-intro--fading" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{
        background: RAFFLE_BRAND_INTRO_MOTION.backgroundColor,
        color: RAFFLE_BRAND_INTRO_MOTION.wordmarkColor,
        ["--raffle-brand-intro-enter-ms"]: `${RAFFLE_BRAND_INTRO_MOTION.enterMs}ms`,
        ["--raffle-brand-intro-fade-ms"]: `${RAFFLE_BRAND_INTRO_MOTION.fadeMs}ms`,
      }}
      role="presentation"
      aria-hidden="true"
    >
      <p className="raffle-brand-intro__wordmark">
        {RAFFLE_BRAND_INTRO_MOTION.wordmark}
      </p>
    </div>,
    document.body,
  );
}

/**
 * App-level host: слушает arm с home, пока overlay живёт вне route розыгрыша.
 */
export function RaffleBrandIntroOverlay() {
  const [runKey, setRunKey] = useState(() =>
    isRaffleBrandIntroPending() ? getRaffleBrandIntroGeneration() : null,
  );

  useEffect(() => {
    return subscribeRaffleBrandIntro((generation) => {
      setRunKey(generation);
    });
  }, []);

  if (runKey == null) {
    return null;
  }

  return <RaffleBrandIntroOverlayRun key={runKey} />;
}
