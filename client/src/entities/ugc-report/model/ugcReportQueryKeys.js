export const ugcReportQueryKeys = {
  all: ["ugc-report"],
  pending: () => [...ugcReportQueryKeys.all, "pending"],
  pendingCount: () => [...ugcReportQueryKeys.all, "pending", "count"],
};
