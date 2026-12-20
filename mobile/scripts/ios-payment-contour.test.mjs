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
import {
  hasPositivePhysicalCategoryProof,
  isKnownPhysicalCategoryRootSlug,
} from "../shared/lib/digitalCatalogProduct.ts";
import { assertCatalogPurchaseAllowedForAccess } from "../shared/lib/iosCatalogPurchaseGate.ts";

const ios = resolvePlatformFeatureAccess("ios");
const android = resolvePlatformFeatureAccess("android");

const electronicsBreadcrumb = {
  breadcrumb: {
    categoryId: "cat-electronics",
    slug: "electronics",
    labelRu: "Электроника",
    items: [
      { categoryId: "cat-electronics", slug: "electronics", labelRu: "Электроника" },
    ],
  },
};

test("неизвестная категория не считается физической", () => {
  assert.equal(isKnownPhysicalCategoryRootSlug("electronics"), true);
  assert.equal(isKnownPhysicalCategoryRootSlug("digital"), false);
  assert.equal(isKnownPhysicalCategoryRootSlug("travel_services"), false);
  assert.equal(isKnownPhysicalCategoryRootSlug("uncategorized"), false);
  assert.equal(isKnownPhysicalCategoryRootSlug("nft-keys"), false);
  assert.equal(hasPositivePhysicalCategoryProof(["nft-keys", "mystery"]), false);
});

test("iOS отклоняет неизвестную цифровую категорию", async () => {
  await assert.rejects(
    () =>
      assertCatalogPurchaseAllowedForAccess(
        {
          productCategory: "nft-keys",
          productCategoryId: "cat-unknown",
          productDealType: "goods",
        },
        ios,
        async () => ({
          breadcrumb: {
            categoryId: "cat-unknown",
            slug: "nft-keys",
            labelRu: "Цифровые ключи NFT",
            items: [
              {
                categoryId: "cat-unknown",
                slug: "nft-keys",
                labelRu: "Цифровые ключи NFT",
              },
            ],
          },
        }),
      ),
    { message: PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical },
  );
});

test("iOS пропускает подтверждённый физический товар", async () => {
  await assertCatalogPurchaseAllowedForAccess(
    {
      productCategory: "electronics",
      productCategoryId: "cat-electronics",
      productDealType: "goods",
    },
    ios,
    async () => electronicsBreadcrumb,
  );
});

test("заказ с позицией без productId отклоняется", async () => {
  await assert.rejects(
    () =>
      assertExistingOrderPaymentAllowedForAccess({
        access: ios,
        order: {
          items: [{ productId: "prod-1" }, { quantity: 1 }],
        },
        fetchProduct: async () => ({
          productCategory: "electronics",
          productCategoryId: "cat-electronics",
        }),
        assertProduct: async () => undefined,
      }),
    { message: PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical },
  );
});

test("заказ с неподтверждённой живой категорией отклоняется", async () => {
  await assert.rejects(
    () =>
      assertExistingOrderPaymentAllowedForAccess({
        access: ios,
        order: { items: [{ productId: "prod-unknown" }] },
        fetchProduct: async () => ({
          productCategory: "nft-keys",
          productCategoryId: "cat-unknown",
          productDealType: "goods",
        }),
        assertProduct: (product) =>
          assertCatalogPurchaseAllowedForAccess(product, ios, async () => ({
            breadcrumb: {
              categoryId: "cat-unknown",
              slug: "nft-keys",
              labelRu: "NFT",
              items: [{ categoryId: "cat-unknown", slug: "nft-keys", labelRu: "NFT" }],
            },
          })),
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
        productCategoryId: "cat-electronics",
        productDealType: "goods",
      };
    },
    assertProduct: (product) =>
      assertCatalogPurchaseAllowedForAccess(
        product,
        ios,
        async () => electronicsBreadcrumb,
      ),
  });
  assert.equal(fetches, 1);
});

test("iOS баннер на премиум остаётся внутри приложения", () => {
  const resolved = resolveIosSafeExternalHref("https://gitorg.ru/premium", ios);
  assert.equal(resolved.kind, "in-app");
});

test("Android внешняя ссылка не переписывается iOS-контуром", () => {
  const href = "https://gitorg.ru/premium";
  assert.deepEqual(resolveIosSafeExternalHref(href, android), {
    kind: "external",
    href,
  });
});
