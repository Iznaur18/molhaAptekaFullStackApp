import { useMutation } from "@tanstack/react-query";

import { createClientIdempotencyKey } from "@/shared/lib/createClientIdempotencyKey";

import {
  requestProductPromotion,
  type ProductPromotionPaymentMethod,
} from "../api/requestProductPromotion";

type RequestProductPromotionVariables = {
  productId: string;
  tier: number;
  tariffCode: string;
  paymentMethod?: ProductPromotionPaymentMethod;
};

export const useRequestProductPromotionMutation = () => {
  return useMutation({
    mutationFn: ({
      productId,
      tier,
      tariffCode,
      paymentMethod = "sbp",
    }: RequestProductPromotionVariables) =>
      requestProductPromotion(productId, {
        tier,
        tariffCode,
        paymentMethod,
        idempotencyKey: createClientIdempotencyKey(),
      }),
  });
};
