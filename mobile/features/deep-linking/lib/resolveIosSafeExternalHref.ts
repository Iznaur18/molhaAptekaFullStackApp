import type { PlatformFeatureAccess } from "../../../shared/config/platformFeatureAccess";
import { isIosDigitalPurchaseMobileRoute } from "../../../shared/lib/digitalCatalogProduct";
import { parseAppDeepLink } from "./parseAppDeepLink";

export type IosSafeExternalHref =
  | { kind: "in-app"; route: string }
  | { kind: "external"; href: string }
  | { kind: "blocked" };

export const resolveIosSafeExternalHref = (
  href: string,
  access: PlatformFeatureAccess,
): IosSafeExternalHref => {
  if (access.digitalGoodsCheckoutEnabled) {
    return { kind: "external", href };
  }

  const route = parseAppDeepLink(href);
  if (
    route &&
    (isIosDigitalPurchaseMobileRoute(route) ||
      route.startsWith("/legal") ||
      route === "/faq")
  ) {
    return { kind: "in-app", route };
  }

  if (!route) {
    return { kind: "blocked" };
  }

  return { kind: "external", href };
};
