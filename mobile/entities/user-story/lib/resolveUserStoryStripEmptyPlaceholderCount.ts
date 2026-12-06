/** Паритет `USER_STORY_STRIP_LAYOUT` / UserStoriesStrip.css (без @-import — node:test). */
const DEFAULT_ITEM_WIDTH = 78;
const DEFAULT_ITEM_GAP = 14;
const DEFAULT_SCROLL_PAD_X = 2;

type ResolveUserStoryStripEmptyPlaceholderCountArgs = {
  trackWidth: number;
  /** Уже занятые слоты: «+» + реальные rings. */
  occupiedItemCount: number;
  itemWidth?: number;
  itemGap?: number;
  scrollPaddingX?: number;
};

/**
 * Сколько пустых кружков до правого края трека, когда чужих сторис нет.
 * `ceil` — последний кружок может выглядывать у края (как Instagram).
 */
export const resolveUserStoryStripEmptyPlaceholderCount = ({
  trackWidth,
  occupiedItemCount,
  itemWidth = DEFAULT_ITEM_WIDTH,
  itemGap = DEFAULT_ITEM_GAP,
  scrollPaddingX = DEFAULT_SCROLL_PAD_X,
}: ResolveUserStoryStripEmptyPlaceholderCountArgs): number => {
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
};
