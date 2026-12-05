import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const MOBILE_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLIENT_ROOT = join(MOBILE_ROOT, "..", "client", "src");

const readMobileFile = (relativePath) =>
  readFileSync(join(MOBILE_ROOT, relativePath), "utf8");

const readClientFile = (relativePath) =>
  readFileSync(join(CLIENT_ROOT, relativePath), "utf8");

test("my orders page mirrors web toolbar and compact buyer order card", () => {
  const page = readMobileFile("features/my-orders-page/ui/MyOrdersPage.tsx");
  const toolbar = readMobileFile("features/my-orders-page/ui/MyOrdersPageToolbar.tsx");
  const orderCard = readMobileFile("entities/order/ui/OrderCard.tsx");
  const webPage = readClientFile("pages/my-orders/ui/MyOrdersPage.jsx");
  const webCss = readClientFile("pages/my-orders/ui/MyOrdersPage.css");

  assert.match(page, /ProfileMobileSectionToggle/);
  assert.match(page, /MyOrdersPageToolbar/);
  assert.doesNotMatch(page, /MyOrdersPageOverview/);
  assert.doesNotMatch(webPage, /MyOrdersPageOverview/);
  assert.match(page, /projectMyOrdersSellerBlocks/);
  assert.match(page, /orderMatchesMyOrdersFilters/);
  assert.doesNotMatch(page, /summarizeMyOrders/);
  assert.doesNotMatch(webPage, /summarizeMyOrders/);
  assert.match(page, /blockKey/);
  assert.doesNotMatch(page, /EXPAND_ALL/);
  assert.doesNotMatch(page, /collapsible/);
  assert.match(page, /COUNT_FILTERED/);
  assert.match(page, /ListHeaderComponent/);
  assert.match(page, /contentPaddingBottom/);
  assert.match(page, /listInAccountShell/);
  assert.match(page, /useProfileAdaptiveLayout/);
  assert.match(page, /listItemFirst/);
  assert.match(page, /ProfileAccountList/);
  assert.match(page, /compact/);

  // Дефолт «В работе» — web и mobile.
  assert.match(page, /useState\(MY_ORDERS_LIST_FILTER_IN_PROGRESS\)/);
  assert.match(webPage, /useState\(MY_ORDERS_LIST_FILTER_IN_PROGRESS\)/);

  const pageStyles = readMobileFile("shared/theme/myOrdersPageStyles.ts");
  assert.match(pageStyles, /MY_ORDERS_PAGE_LAYOUT/);
  assert.match(pageStyles, /listInAccountShell/);
  assert.match(pageStyles, /paddingTop:\s*0/);
  assert.match(pageStyles, /listItemFirst/);
  assert.doesNotMatch(pageStyles, /overviewTile:/);

  const layout = readMobileFile("shared/lib/guestProfileLayout.ts");
  assert.match(layout, /MY_ORDERS_PAGE_LAYOUT/);
  assert.match(layout, /stackGap: 13\.6/);

  assert.match(page, /onProductClick/);
  assert.match(page, /onConfirmDelivered/);
  assert.match(page, /loyaltyFlash/);
  assert.match(page, /ATTENTION_FILTER_HINT/);
  assert.doesNotMatch(page, /useOrdersScreenStyles/);

  assert.match(toolbar, /MY_ORDERS_PAGE_UI\.TITLE/);
  assert.match(toolbar, /summaryCountLabel/);
  assert.match(toolbar, /resolveMyOrdersStatusFilterChipActiveColors/);
  assert.match(toolbar, /STATUS_FILTER_LABEL/);
  assert.match(toolbar, /OrderStatusChipRow/);

  assert.match(webCss, /overflow-x:\s*auto/);
  assert.match(webCss, /flex-wrap:\s*nowrap/);
  assert.doesNotMatch(webPage, /my-orders-page__refresh/);

  assert.match(orderCard, /collapsible/);
  assert.match(orderCard, /orderNeedsBuyerAttention/);
});

test("my orders page ui copy matches web purchases wording", () => {
  const copy = readMobileFile("shared/config/appUiCopy.ts");
  const ordersUi = copy.match(
    /export const MY_ORDERS_PAGE_UI = \{[\s\S]*?\n\} as const;/,
  );

  assert.ok(ordersUi);
  assert.match(ordersUi[0], /TITLE: "Мои покупки"/);
  assert.match(ordersUi[0], /EMPTY: "У вас пока нет покупок\."/);
  assert.match(ordersUi[0], /LOADING: "Загрузка покупок…"/);
  assert.match(ordersUi[0], /COUNT_FILTERED:/);
  assert.doesNotMatch(ordersUi[0], /EXPAND_ALL/);
  assert.doesNotMatch(ordersUi[0], /COLLAPSE_ALL/);
  assert.match(ordersUi[0], /AUTH_REQUIRED: "Войдите, чтобы видеть покупки"/);
});

test("my orders guest CTA matches cart centered + AppButton", () => {
  const page = readMobileFile("features/my-orders-page/ui/MyOrdersPage.tsx");
  const styles = readMobileFile("shared/theme/myOrdersPageStyles.ts");
  assert.match(page, /MY_ORDERS_PAGE_UI\.AUTH_REQUIRED/);
  assert.match(page, /AppButton/);
  assert.match(page, /AUTH_UI\.LOGIN_BUTTON/);
  assert.match(page, /styles\.centered/);
  assert.match(styles, /centered:/);
});
