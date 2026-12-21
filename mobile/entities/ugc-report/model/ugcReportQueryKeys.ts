export const ugcReportQueryKeys = {
  all: ["ugc-report"] as const,
  pending: () => [...ugcReportQueryKeys.all, "pending"] as const,
};
