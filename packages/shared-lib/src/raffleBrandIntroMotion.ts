/**
 * Brand intro перед страницей розыгрыша (кнопка «Открыть розыгрыш» на home).
 * Arm(+navigate) → fade-in поверх home → navigate под оранжевым → hold → fade-out.
 */
export const RAFFLE_BRAND_INTRO_MOTION = {
  /** Fade-in оранжевого экрана. */
  enterMs: 400,
  holdMs: 1400,
  /** Fade-out → страница розыгрыша. */
  fadeMs: 450,
  wordmark: "gitorg",
  /** Паритет `CUSTOM_ORANGE` / `izColorsCustom.action`. */
  backgroundColor: "#F25623",
  wordmarkColor: "#ffffff",
} as const;

export type RaffleBrandIntroMotion = typeof RAFFLE_BRAND_INTRO_MOTION;

type RaffleBrandIntroListener = (generation: number) => void;

let pending = false;
let generation = 0;
let pendingNavigate: (() => void) | null = null;
const listeners = new Set<RaffleBrandIntroListener>();

/**
 * Каждый клик home CTA. `onCovered` — navigate после непрозрачного intro
 * (страница розыгрыша не мелькает под fade-in).
 */
export function armRaffleBrandIntro(onCovered?: () => void): void {
  pending = true;
  generation += 1;
  pendingNavigate = typeof onCovered === "function" ? onCovered : null;
  for (const listener of listeners) {
    listener(generation);
  }
}

export function getRaffleBrandIntroGeneration(): number {
  return generation;
}

/** Overlay: нужно ли показать intro (не сбрасывает). */
export function isRaffleBrandIntroPending(): boolean {
  return pending;
}

/** Вызвать, когда оранжевый уже непрозрачен (после enterMs). */
export function flushRaffleBrandIntroNavigate(): void {
  const navigate = pendingNavigate;
  pendingNavigate = null;
  if (navigate) {
    navigate();
  }
}

/** После hold+fade или reduce-motion. */
export function clearRaffleBrandIntro(): void {
  pending = false;
  // страховка: если cover не дошёл до flush
  flushRaffleBrandIntroNavigate();
}

/** Живой overlay: рестарт на каждый arm. */
export function subscribeRaffleBrandIntro(
  listener: RaffleBrandIntroListener,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** @deprecated alias — consume = peek+clear; предпочтительны is/clear. */
export function consumeRaffleBrandIntro(): boolean {
  const value = pending;
  pending = false;
  return value;
}

export function peekRaffleBrandIntroArmed(): boolean {
  return pending;
}

export function resetRaffleBrandIntroArm(): void {
  pending = false;
  generation = 0;
  pendingNavigate = null;
}
