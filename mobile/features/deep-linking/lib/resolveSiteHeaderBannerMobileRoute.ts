import { resolveWebPathToMobileRoute } from "@/features/deep-linking/lib/resolveWebPathToMobileRoute";
import { getMobilePlatformFeatureAccess } from "@/shared/config/getMobilePlatformFeatureAccess";
import { filterPlatformMobileRoute } from "@/shared/lib/filterPlatformMobileRoute";

/**
 * Путь из ссылки баннера шапки → маршрут приложения.
 *
 * Таблица переехала в `resolveWebPathToMobileRoute`, общую с deep link'ами.
 * Разница в поведении одна: баннер с неизвестной ссылкой никуда не ведёт
 * (`null`), тогда как входящий deep link на наш домен падает на главную.
 */
export const resolveSiteHeaderBannerMobileRoute = (linkPath: string): string | null =>
  filterPlatformMobileRoute(
    resolveWebPathToMobileRoute(linkPath),
    getMobilePlatformFeatureAccess(),
    null,
  );
