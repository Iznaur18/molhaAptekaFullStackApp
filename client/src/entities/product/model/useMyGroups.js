import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../../../shared/api/index.js";
export function useMyGroups(enabled, user) {
  return useQuery({
    queryKey: ["group-buy", "mine", user],
    enabled,
    refetchInterval: (query) =>
      query.state.data?.some(
        (group) => group.phase === "collect" || group.phase === "confirm",
      )
        ? 5000
        : 20000,
    queryFn: async () => (await apiClient.get("/product/group-buy/mine")).data.data,
  });
}
