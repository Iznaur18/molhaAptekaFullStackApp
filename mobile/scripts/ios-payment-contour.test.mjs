import assert from "node:assert/strict";
import test from "node:test";

import { assertCartProductAllowedForAccess } from "../entities/cart/lib/iosCartProductGate.ts";
import {
  assertCreateOrderItemsAllowedForAccess,
  assertExistingOrderPaymentAllowedForAccess,
} from "../entities/order/lib/iosOrderPaymentGate.ts";
import { resolveIosSafeExternalHref } from "../features/deep-linking/lib/resolveIosSafeExternalHref.ts";
import {
  PLATFORM_FEATURE_BLOCKED_MESSAGE,
  resolvePlatformFeatureAccess,
} from "../shared/config/platformFeatureAccess.ts";
import { isExplicitGoodsDealType } from "../shared/lib/digitalCatalogProduct.ts";
import { assertCatalogPurchaseAllowedForAccess } from "../shared/lib/iosCatalogPurchaseGate.ts";

const ios = resolvePlatformFeatureAccess("ios");
const android = resolvePlatformFeatureAccess("android");

test("электронные весы с серверным physical проходят iOS", async () => {
  await assertCatalogPurchaseAllowedForAccess(
    {
      productName: "Электронные весы",
      productCategory: "electronics",
      categoryBreadcrumbRu: "Электроника",
      productDealType: "goods",
      productFulfillmentClass: "physical",
    },
    ios,
  );
});

test("электронная читалка с серверным physical проходит iOS", async () => {
  await assertCatalogPurchaseAllowedForAccess(
    {
      productName: "Электронная читалка",
      productCategory: "electronics",
      categoryBreadcrumbRu: "Электроника / Электронные книги",
      productDealType: "goods",
      productFulfillmentClass: "physical",
    },
    ios,
  );
});

test("скачиваемая электронная книга — цифровой товар", async () => {
  await assert.rejects(
    () =>
      assertCatalogPurchaseAllowedForAccess(
        {
          productName: "Скачиваемая электронная книга",
          productCategory: "books",
          productDealType: "goods",
          productFulfillmentClass: "digital",
        },
        ios,
      ),
    { message: PLATFORM_FEATURE_BLOCKED_MESSAGE.digitalGoods },
  );
});

test("неизвестный товар не подтверждён для iOS", async () => {
  await assert.rejects(
    () =>
      assertCatalogPurchaseAllowedForAccess(
        {
          productName: "Неизвестный товар",
          productCategory: "electronics",
          productDealType: "goods",
        },
        ios,
      ),
    { message: PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical },
  );
});

test("текстовый маркер электронн не доказывает ни digital, ни physical", async () => {
  await assert.rejects(
    () =>
      assertCatalogPurchaseAllowedForAccess(
        {
          productName: "Электронные весы",
          productCategory: "electronics",
          productDealType: "goods",
          categoryBreadcrumbRu: "Электроника",
        },
        ios,
      ),
    { message: PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical },
  );
});

test("снимок physical в заказе пускает оплату даже если живой товар уже digital", async () => {
  await assertExistingOrderPaymentAllowedForAccess({
    access: ios,
    order: {
      items: [
        {
          productId: "prod-1",
          productFulfillmentClassAtOrder: "physical",
        },
      ],
    },
  });
});

test("смешанный снимок заказа на iOS отклоняется", async () => {
  await assert.rejects(
    () =>
      assertExistingOrderPaymentAllowedForAccess({
        access: ios,
        order: {
          items: [
            { productId: "prod-p", productFulfillmentClassAtOrder: "physical" },
            { productId: "prod-d", productFulfillmentClassAtOrder: "digital" },
          ],
        },
      }),
    { message: PLATFORM_FEATURE_BLOCKED_MESSAGE.digitalGoods },
  );
});

test("старый заказ без снимка не считается physical", async () => {
  await assert.rejects(
    () =>
      assertExistingOrderPaymentAllowedForAccess({
        access: ios,
        order: { items: [{ productId: "prod-legacy" }] },
      }),
    { message: PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical },
  );
});

test("Android не делает запрос карточки при создании заказа", async () => {
  let fetches = 0;
  await assertCreateOrderItemsAllowedForAccess({
    access: android,
    items: [{ productId: "prod-1" }],
    fetchProduct: async () => {
      fetches += 1;
      return {};
    },
    assertProduct: async () => {
      fetches += 1;
    },
  });
  assert.equal(fetches, 0);
});

test("Android не делает запрос карточки для iOS-проверки корзины", async () => {
  let fetches = 0;
  await assertCartProductAllowedForAccess({
    access: android,
    productId: "prod-1",
    fetchProduct: async () => {
      fetches += 1;
      return { productCategory: "electronics" };
    },
    assertProduct: async () => {
      fetches += 1;
    },
  });
  assert.equal(fetches, 0);
});

test("iOS делает запрос карточки перед проверкой корзины", async () => {
  let fetches = 0;
  await assertCartProductAllowedForAccess({
    access: ios,
    productId: "prod-1",
    fetchProduct: async () => {
      fetches += 1;
      return {
        productCategory: "electronics",
        productDealType: "goods",
        productFulfillmentClass: "physical",
      };
    },
    assertProduct: (product) => assertCatalogPurchaseAllowedForAccess(product, ios),
  });
  assert.equal(fetches, 1);
});

test("iOS баннер на премиум остаётся внутри приложения", () => {
  const resolved = resolveIosSafeExternalHref("https://gitorg.ru/premium", ios);
  assert.equal(resolved.kind, "in-app");
});

test("официальный mailto поддержки открывается на iOS", () => {
  const href = "mailto:iznaur.guzhaev@mail.ru";
  assert.deepEqual(resolveIosSafeExternalHref(href, ios), {
    kind: "external",
    href,
  });
});

test("чужой mailto на iOS блокируется", () => {
  assert.deepEqual(resolveIosSafeExternalHref("mailto:pay@evil.example", ios), {
    kind: "blocked",
  });
});

test("Android внешняя ссылка не переписывается iOS-контуром", () => {
  const href = "https://gitorg.ru/premium";
  assert.deepEqual(resolveIosSafeExternalHref(href, android), {
    kind: "external",
    href,
  });
});

test("iOS произвольный платёжный URL не открывается из-за домена", () => {
  assert.deepEqual(resolveIosSafeExternalHref("https://gitorg.ru/pay/checkout", ios), {
    kind: "in-app",
    route: "/(tabs)",
  });
  assert.deepEqual(
    resolveIosSafeExternalHref("https://pay.example.com/checkout", ios),
    { kind: "blocked" },
  );
});

test("iOS отклоняет товар без явного dealType goods", async () => {
  assert.equal(isExplicitGoodsDealType({}), false);
  await assert.rejects(
    () =>
      assertCatalogPurchaseAllowedForAccess(
        {
          productCategory: "electronics",
          productFulfillmentClass: "physical",
        },
        ios,
      ),
    { message: PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical },
  );
});

test("Android произвольный URL баннера остаётся внешней ссылкой", () => {
  const href = "https://pay.example.com/checkout";
  assert.deepEqual(resolveIosSafeExternalHref(href, android), {
    kind: "external",
    href,
  });
});
