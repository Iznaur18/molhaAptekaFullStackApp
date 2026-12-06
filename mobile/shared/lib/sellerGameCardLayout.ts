/**
 * Паритет web `@container seller-game-card (max-width: 11.25rem)`:
 * title прячется, если ячейка слишком узкая для одной строки.
 */
export const SELLER_GAME_HIDE_TITLE_MAX_CELL_WIDTH = 180;

export const shouldShowSellerGameCardTitle = (cellWidth: number): boolean =>
  cellWidth > SELLER_GAME_HIDE_TITLE_MAX_CELL_WIDTH;
