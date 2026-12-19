import { useQuery } from "@tanstack/react-query";

import { fetchPendingUgcReports } from "@/entities/ugc-report/api/ugcReportApi";
import { ugcReportQueryKeys } from "@/entities/ugc-report/model/ugcReportQueryKeys";

export const usePendingUgcReportsQuery = (enabled = true) =>
  useQuery({
    queryKey: ugcReportQueryKeys.pending(),
    enabled,
    queryFn: fetchPendingUgcReports,
  });
