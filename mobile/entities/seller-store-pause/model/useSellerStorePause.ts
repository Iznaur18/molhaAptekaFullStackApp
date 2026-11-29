import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  fetchMySellerStorePause,
  setMySellerStorePause,
} from "@/entities/seller-store-pause/api/sellerStorePauseApi";
import { sellerStorePauseQueryKeys } from "@/entities/seller-store-pause/model/sellerStorePauseQueryKeys";
import { catalogQueryKeys, myProductsQueryKeys } from "@/shared/api";

export const useMySellerStorePauseQuery = ({ enabled = true } = {}) =>
  useQuery({
    queryKey: sellerStorePauseQueryKeys.me(),
    queryFn: fetchMySellerStorePause,
    enabled,
    staleTime: 30_000,
  });

export const useSetMySellerStorePauseMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setMySellerStorePause,
    onSuccess: (storePause) => {
      queryClient.setQueryData(sellerStorePauseQueryKeys.me(), storePause);
      void queryClient.invalidateQueries({ queryKey: catalogQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: myProductsQueryKeys.all });
    },
  });
};
