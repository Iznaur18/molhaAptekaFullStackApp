import { useMutation, useQueryClient } from "@tanstack/react-query";

import { approveProductModeration } from "../api/approveProductModeration.js";
import { classifyProductFulfillment } from "../api/classifyProductFulfillment.js";
import { rejectProductModeration } from "../api/rejectProductModeration.js";
import { invalidateModerationPendingCount } from "../lib/moderationQueryCache.js";
import { moderationQueryKeys } from "./moderationQueryKeys.js";

export function useProductModerationMutations() {
  const queryClient = useQueryClient();

  const invalidateModeration = () => {
    void invalidateModerationPendingCount(queryClient);
  };

  const approveMutation = useMutation({
    mutationFn: ({
      productId,
      productFulfillmentClass,
      productModerationContentHash,
    }) =>
      approveProductModeration(
        productId,
        productFulfillmentClass,
        productModerationContentHash,
      ),
    onSuccess: invalidateModeration,
  });

  const rejectMutation = useMutation({
    mutationFn: ({ productId, comment }) => rejectProductModeration(productId, comment),
    onSuccess: invalidateModeration,
  });

  const classifyMutation = useMutation({
    mutationFn: ({
      productId,
      productFulfillmentClass,
      productModerationContentHash,
    }) =>
      classifyProductFulfillment(
        productId,
        productFulfillmentClass,
        productModerationContentHash,
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: [...moderationQueryKeys.all, "classified"],
      });
    },
  });

  return {
    approveMutation,
    rejectMutation,
    classifyMutation,
  };
}
