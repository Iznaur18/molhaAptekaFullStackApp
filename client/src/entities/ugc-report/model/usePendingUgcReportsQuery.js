import { useQuery } from "@tanstack/react-query";

import { fetchPendingUgcReports } from "../api/ugcReportApi.js";
import { ugcReportQueryKeys } from "./ugcReportQueryKeys.js";

/**
 * @param {{ enabled?: boolean }} [params]
 */
export function usePendingUgcReportsQuery({ enabled = true } = {}) {
  return useQuery({
    queryKey: ugcReportQueryKeys.pending(),
    enabled,
    queryFn: fetchPendingUgcReports,
  });
}
