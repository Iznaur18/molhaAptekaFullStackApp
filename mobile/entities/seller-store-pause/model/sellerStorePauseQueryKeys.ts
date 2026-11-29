export const sellerStorePauseQueryKeys = {
  all: ["seller-store-pause"] as const,
  me: () => [...sellerStorePauseQueryKeys.all, "me"] as const,
};
