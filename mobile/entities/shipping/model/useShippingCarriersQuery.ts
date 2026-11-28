import { useQuery } from "@tanstack/react-query";

import { fetchShippingCarriers } from "@/entities/shipping/api/fetchShippingCarriers";

export const shippingCarrierQueryKeys = {
  public: () => ["shipping-carriers"] as const,
};

/** Доступные службы доставки (список задаёт админ). */
export const useShippingCarriersQuery = (enabled = true) =>
  useQuery({
    queryKey: shippingCarrierQueryKeys.public(),
    queryFn: fetchShippingCarriers,
    enabled,
    staleTime: 60_000,
  });
