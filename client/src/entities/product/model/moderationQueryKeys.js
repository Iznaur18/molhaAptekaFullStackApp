export const moderationQueryKeys = {
  all: ["product", "moderation"],
  count: () => [...moderationQueryKeys.all, "count"],
  /**
   * @param {{ limit?: number }} params
   */
  pending: (params) => [...moderationQueryKeys.all, "pending", params],
  /**
   * @param {{
   *   page?: number;
   *   limit?: number;
   *   productFulfillmentClass?: string;
   *   q?: string;
   * }} params
   */
  classified: (params) => [...moderationQueryKeys.all, "classified", params],
};
