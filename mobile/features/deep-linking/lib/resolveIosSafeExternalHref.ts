import type { PlatformFeatureAccess } from "../../../shared/config/platformFeatureAccess";
import { LEGAL_CONTACT_EMAIL } from "../../legal/model/legalSharedConstants";
import { isIosDigitalPurchaseMobileRoute } from "../../../shared/lib/digitalCatalogProduct";
import { parseAppDeepLink } from "./parseAppDeepLink";

export type IosSafeExternalHref =
  | { kind: "in-app"; route: string }
  | { kind: "external"; href: string }
  | { kind: "blocked" };

const MAP_HOSTS = new Set([
  "yandex.ru",
  "www.yandex.ru",
  "maps.yandex.ru",
  "yandex.com",
  "maps.google.com",
  "www.google.com",
  "google.com",
  "2gis.ru",
  "www.2gis.ru",
]);

const isOfficialSupportMailto = (href: string): boolean => {
  const trimmed = href.trim();
  if (!trimmed.toLowerCase().startsWith("mailto:")) {
    return false;
  }
  const address = trimmed.slice("mailto:".length).split("?")[0]?.trim().toLowerCase();
  return address === LEGAL_CONTACT_EMAIL.toLowerCase();
};

const isPhysicalCommerceMapUrl = (href: string): boolean => {
  try {
    const parsed = new URL(href);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (!MAP_HOSTS.has(host)) {
      return false;
    }
    if (host === "www.google.com" || host === "google.com") {
      return parsed.pathname.startsWith("/maps");
    }
    if (host === "yandex.ru" || host === "www.yandex.ru" || host === "yandex.com") {
      return parsed.pathname.startsWith("/maps");
    }
    return true;
  } catch {
    return false;
  }
};

export const resolveIosSafeExternalHref = (
  href: string,
  access: PlatformFeatureAccess,
): IosSafeExternalHref => {
  if (access.digitalGoodsCheckoutEnabled) {
    return { kind: "external", href };
  }

  if (isOfficialSupportMailto(href)) {
    return { kind: "external", href };
  }

  if (isPhysicalCommerceMapUrl(href)) {
    return { kind: "external", href };
  }

  const route = parseAppDeepLink(href);
  if (!route) {
    return { kind: "blocked" };
  }

  if (
    isIosDigitalPurchaseMobileRoute(route) ||
    route.startsWith("/legal") ||
    route === "/faq"
  ) {
    return { kind: "in-app", route };
  }

  return { kind: "in-app", route };
};
