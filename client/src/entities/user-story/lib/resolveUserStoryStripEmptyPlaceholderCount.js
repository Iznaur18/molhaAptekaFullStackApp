/** Паритет mobile `USER_STORY_STRIP_LAYOUT` / UserStoriesStrip.css. */
export const USER_STORY_STRIP_ITEM_WIDTH = 78;
export const USER_STORY_STRIP_ITEM_GAP = 14;
export const USER_STORY_STRIP_SCROLL_PAD_X = 2;

/**
 * Сколько пустых кружков до правого края трека, когда чужих сторис нет.
 * `ceil` — последний кружок может выглядывать у края.
 *
 * @param {{
 *   trackWidth: number;
 *   occupiedItemCount: number;
 *   itemWidth?: number;
 *   itemGap?: number;
 *   scrollPaddingX?: number;
 * }} args
 * @returns {number}
 */
export function resolveUserStoryStripEmptyPlaceholderCount({
  trackWidth,
  occupiedItemCount,
  itemWidth = USER_STORY_STRIP_ITEM_WIDTH,
  itemGap = USER_STORY_STRIP_ITEM_GAP,
  scrollPaddingX = USER_STORY_STRIP_SCROLL_PAD_X,
}) {
  if (!(trackWidth > 0) || occupiedItemCount < 0) {
    return 0;
  }
  const contentWidth = Math.max(0, trackWidth - scrollPaddingX * 2);
  const stride = itemWidth + itemGap;
  if (!(stride > 0)) {
    return 0;
  }
  const capacity = Math.max(1, Math.ceil((contentWidth + itemGap) / stride));
  return Math.max(0, capacity - occupiedItemCount);
}
