import type { PlatformFeatureAccess } from "@/shared/config/platformFeatureAccess";

const RAFFLE_ROUTE_PREFIXES = ["/raffle/", "/hub/create-raffle", "/hub/raffles"];

export const isRaffleMobileRoute = (route: string): boolean => {
  const path = route.split("?")[0] ?? route;
  return RAFFLE_ROUTE_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(prefix),
  );
};

export const filterPlatformMobileRoute = (
  route: string | null,
  access: PlatformFeatureAccess,
  fallback: string | null,
): string | null => {
  if (!route) {
    return route;
  }
  if (!access.rafflesEnabled && isRaffleMobileRoute(route)) {
    return fallback;
  }
  return route;
};
