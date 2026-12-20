import assert from "node:assert/strict";
import test from "node:test";

import {
  resolvePlatformFeatureAccess,
  assertPlatformFeatureEnabled,
  PLATFORM_FEATURE_BLOCKED_MESSAGE,
} from "../shared/config/platformFeatureAccess.ts";
import {
  isDigitalCatalogProductByFields,
  isDigitalCategorySlug,
} from "../shared/lib/digitalCatalogProduct.ts";
import { filterPlatformMobileRoute } from "../shared/lib/filterPlatformMobileRoute.ts";

test("android и web сохраняют цифровые продажи и розыгрыши", () => {
  for (const platform of ["android", "web"]) {
    const access = resolvePlatformFeatureAccess(platform);
    assert.equal(access.loyaltyTopUpEnabled, true, platform);
    assert.equal(access.premiumPurchaseEnabled, true, platform);
    assert.equal(access.productPromotionPurchaseEnabled, true, platform);
    assert.equal(access.advertisingDigitalPurchaseEnabled, true, platform);
    assert.equal(access.rafflesEnabled, true, platform);
    assert.equal(access.luckyBoxEnabled, true, platform);
    assert.equal(access.fortuneWheelEnabled, true, platform);
    assert.equal(access.digitalGoodsCheckoutEnabled, true, platform);
    assert.equal(access.paidPromotionDisplayEnabled, true, platform);
  }
});

test("ios закрывает цифровые продажи и механики 5.3, показ продвижения оставляет", () => {
  const access = resolvePlatformFeatureAccess("ios");
  assert.equal(access.loyaltyTopUpEnabled, false);
  assert.equal(access.premiumPurchaseEnabled, false);
  assert.equal(access.productPromotionPurchaseEnabled, false);
  assert.equal(access.advertisingDigitalPurchaseEnabled, false);
  assert.equal(access.rafflesEnabled, false);
  assert.equal(access.luckyBoxEnabled, false);
  assert.equal(access.fortuneWheelEnabled, false);
  assert.equal(access.digitalGoodsCheckoutEnabled, false);
  assert.equal(access.paidPromotionDisplayEnabled, true);
});

test("digital slug и gaming-digital не считаются физическим товаром", () => {
  assert.equal(isDigitalCategorySlug("digital"), true);
  assert.equal(isDigitalCategorySlug("gaming-digital-gift-cards"), true);
  assert.equal(isDigitalCategorySlug("games"), false);
  assert.equal(isDigitalCatalogProductByFields({ productCategory: "digital" }), true);
  assert.equal(
    isDigitalCatalogProductByFields({
      productCategory: "games",
      categoryBreadcrumbRu: "Игры / Подписки и карты оплаты / Карты пополнения",
    }),
    true,
  );
  assert.equal(
    isDigitalCatalogProductByFields({
      productCategory: "games",
      categoryBreadcrumbRu: "Игры / Консоли",
    }),
    false,
  );
});

test("ios deep link розыгрыша уходит на запасной маршрут", () => {
  const ios = resolvePlatformFeatureAccess("ios");
  const android = resolvePlatformFeatureAccess("android");
  assert.equal(filterPlatformMobileRoute("/raffle/abc", ios, "/(tabs)"), "/(tabs)");
  assert.equal(
    filterPlatformMobileRoute("/raffle/abc", android, "/(tabs)"),
    "/raffle/abc",
  );
  assert.equal(
    filterPlatformMobileRoute("/hub/premium", ios, "/(tabs)"),
    "/hub/premium",
  );
});

test("запрет функции бросает видимую ошибку", () => {
  assert.throws(
    () =>
      assertPlatformFeatureEnabled(
        false,
        PLATFORM_FEATURE_BLOCKED_MESSAGE.premiumPurchase,
      ),
    { message: PLATFORM_FEATURE_BLOCKED_MESSAGE.premiumPurchase },
  );
});
