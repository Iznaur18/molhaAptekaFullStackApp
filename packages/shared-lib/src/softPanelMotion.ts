/**
 * Канон motion **soft-panel** («плавная панель»).
 *
 * Сказать агенту: «примени soft-panel» / «как soft-panel» /
 * «плавное открытие-закрытие с блокировкой клика».
 *
 * Эталон в UI: sheet «Все» (boost curated).
 * Документ: `docs/motion/SOFT-PANEL.md`.
 */
export const SOFT_PANEL_MOTION_ID = "soft-panel" as const;

/** cubic-bezier enter (easeOutCubic-like). */
export const SOFT_PANEL_ENTER_EASING = [0.215, 0.61, 0.355, 1] as const;

/** cubic-bezier exit (easeInCubic-like). */
export const SOFT_PANEL_EXIT_EASING = [0.55, 0.055, 0.675, 1] as const;

export const SOFT_PANEL_MOTION = {
  id: SOFT_PANEL_MOTION_ID,
  /** Open / slide-in / scale-in. */
  enterMs: 500,
  /** Close / slide-out / scale-out. */
  exitMs: 750,
  /** Скелетон → контент (crossfade внутри панели). */
  contentFadeMs: 360,
  enterEasing: SOFT_PANEL_ENTER_EASING,
  exitEasing: SOFT_PANEL_EXIT_EASING,
  enterEasingCss: `cubic-bezier(${SOFT_PANEL_ENTER_EASING.join(", ")})`,
  exitEasingCss: `cubic-bezier(${SOFT_PANEL_EXIT_EASING.join(", ")})`,
  /** pointer-events: none на весь enter и весь exit. */
  lockPointerDuringMotion: true as const,
} as const;

export type SoftPanelMotion = typeof SOFT_PANEL_MOTION;
