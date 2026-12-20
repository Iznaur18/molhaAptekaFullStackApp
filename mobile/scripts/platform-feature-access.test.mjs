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
  isIosDigitalPurchaseMobileRoute,
  isNonCartDealType,
} from "../shared/lib/digitalCatalogProduct.ts";
import { filterPlatformMobileRoute } from "../shared/lib/filterPlatformMobileRoute.ts";
import { resolveFaqSectionsForPlatform } from "../features/faq/lib/resolveFaqSectionsForPlatform.ts";
import { resolveLegalSectionsForPlatform } from "../features/legal/lib/resolveLegalSectionsForPlatform.ts";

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

test("dealType=service не доказывает физический товар", () => {
  assert.equal(isNonCartDealType({ productDealType: "service" }), true);
  assert.equal(isNonCartDealType({ productDealType: "viewing" }), true);
  assert.equal(isNonCartDealType({ productDealType: "goods" }), false);
});

test("ios FAQ не ведёт к покупке премиума, баллов и продвижения", () => {
  const fixture = [
    {
      id: "premium-loyalty",
      title: "Премиум и баллы",
      items: [
        {
          id: "premium",
          question: "Что даёт премиум?",
          answer: "Премиум оформляется за баллы.",
        },
        {
          id: "buy-points",
          question: "Как купить баллы?",
          answer: "Блок Пополнение.",
        },
        {
          id: "loyalty-points",
          question: "Что такое баллы лояльности?",
          answer: "Баллы тратятся на премиум.",
        },
      ],
    },
  ];
  const ios = resolvePlatformFeatureAccess("ios");
  const android = resolvePlatformFeatureAccess("android");
  const iosSections = resolveFaqSectionsForPlatform(fixture, ios);
  const androidSections = resolveFaqSectionsForPlatform(fixture, android);
  const iosText = iosSections
    .flatMap((section) =>
      section.items.map((item) => `${item.question} ${item.answer}`),
    )
    .join("\n");
  assert.equal(androidSections, fixture);
  assert.equal(
    iosSections.some((section) =>
      section.items.some((item) => item.id === "buy-points"),
    ),
    false,
  );
  assert.equal(iosText.includes("Как купить баллы?"), false);
  assert.equal(iosText.includes("Оформить премиум"), false);
  assert.match(iosText, /активный премиум/i);
});

test("ios оферта не описывает внешнюю оплату цифровых услуг", () => {
  const source = [
    {
      title: "1. Общие положения",
      paragraphs: ["Акцепт — «Оформить премиум» с оплатой через СБП."],
    },
  ];
  const ios = resolvePlatformFeatureAccess("ios");
  const android = resolvePlatformFeatureAccess("android");
  const iosOffer = resolveLegalSectionsForPlatform("offer", source, ios);
  const androidOffer = resolveLegalSectionsForPlatform("offer", source, android);
  const iosText = iosOffer.flatMap((section) => section.paragraphs).join("\n");
  assert.equal(androidOffer, source);
  assert.equal(iosText.includes("Оформить премиум"), false);
  assert.equal(iosText.includes("через СБП"), false);
  assert.match(iosText, /недоступен/);
});

test("ios маршруты цифровой оплаты распознаются", () => {
  assert.equal(isIosDigitalPurchaseMobileRoute("/hub/loyalty-points"), true);
  assert.equal(isIosDigitalPurchaseMobileRoute("/hub/premium"), true);
  assert.equal(isIosDigitalPurchaseMobileRoute("/product/abc"), false);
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
