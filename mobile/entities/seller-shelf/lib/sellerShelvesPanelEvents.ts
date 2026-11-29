type ExpandListener = () => void;

const expandListeners = new Set<ExpandListener>();

/** Паритет web `SELLER_SHELVES_EXPAND_EVENT`. */
export const requestSellerShelvesPanelExpand = () => {
  for (const listener of expandListeners) {
    listener();
  }
};

export const subscribeSellerShelvesPanelExpand = (listener: ExpandListener) => {
  expandListeners.add(listener);
  return () => {
    expandListeners.delete(listener);
  };
};
