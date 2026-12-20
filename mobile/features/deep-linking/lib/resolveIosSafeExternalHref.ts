import { parseAppDeepLink } from "@/features/deep-linking/lib/parseAppDeepLink";
import type { PlatformFeatureAccess } from "@/shared/config/platformFeatureAccess";
import { isIosDigitalPurchaseMobileRoute } from "@/shared/lib/digitalCatalogProduct";

export const resolveIosSafeExternalHref = (
  href: string,
  access: PlatformFeatureAccess,
): { kind: "in-app"; route: string } | { kind: "external"; href: string } => {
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

  return { kind: "external", href };
};
