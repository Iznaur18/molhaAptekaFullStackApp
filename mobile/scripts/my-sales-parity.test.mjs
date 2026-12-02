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

test("my sales page mirrors web toolbar, search and seller order card", () => {
  const page = readMobileFile("features/my-sales-page/ui/MySalesPage.tsx");
  const toolbar = readMobileFile("features/my-sales-page/ui/MySalesPageToolbar.tsx");
  const orderCard = readMobileFile("entities/order/ui/OrderCard.tsx");
  const webPage = readClientFile("pages/my-sales/ui/MySalesPage.jsx");

  assert.match(page, /ProfileMobileSectionToggle/);
  assert.match(page, /MySalesPageToolbar/);
  assert.doesNotMatch(page, /MySalesPageOverview/);
  assert.doesNotMatch(webPage, /MySalesPageOverview/);
  assert.match(page, /filterMySales/);
  assert.doesNotMatch(page, /summarizeMySales/);
  assert.doesNotMatch(webPage, /summarizeMySales/);
  assert.doesNotMatch(page, /EXPAND_ALL/);
  assert.doesNotMatch(page, /collapsible/);
  assert.doesNotMatch(page, /summaryCountLabel/);
  assert.doesNotMatch(webPage, /summaryCountLabel/);
  assert.doesNotMatch(webPage, /toolbar-meta-row/);
  assert.match(page, /ListHeaderComponent/);
  assert.match(page, /useDebouncedValue/);
  assert.match(page, /normalizeTotalSalesCount/);
  assert.match(page, /contentPaddingBottom/);
  assert.match(page, /listInAccountShell/);
  assert.match(page, /useProfileAdaptiveLayout/);
  assert.match(page, /listItemFirst/);
  assert.match(page, /ProfileAccountList/);
  assert.match(page, /compact/);

  // Дефолт «В работе» — web и mobile.
  assert.match(page, /useState\(MY_ORDERS_LIST_FILTER_IN_PROGRESS\)/);
  assert.match(
    webPage,
    /useState\(MY_ORDERS_LIST_FILTER_IN_PROGRESS\)/,
  );

  const pageStyles = readMobileFile("shared/theme/mySalesPageStyles.ts");
  assert.match(pageStyles, /MY_SALES_PAGE_LAYOUT/);
  assert.match(pageStyles, /listInAccountShell/);
  assert.match(pageStyles, /paddingTop:\s*0/);
  assert.match(pageStyles, /listItemFirst/);
  assert.doesNotMatch(pageStyles, /overviewTile:/);

  const layout = readMobileFile("shared/lib/guestProfileLayout.ts");
  assert.match(layout, /MY_SALES_PAGE_LAYOUT/);
  assert.match(layout, /stackGap: 13\.6/);
  assert.match(page, /attentionRole="seller"/);
  assert.match(page, /showBuyer/);
  assert.match(page, /onBuyerNameClick/);
  assert.match(page, /onProductClick/);
  assert.match(page, /salesActionCount/);
  assert.match(page, /EMPTY_BY_SEARCH/);
  assert.match(page, /ATTENTION_FILTER_HINT/);

  assert.match(toolbar, /MY_SALES_PAGE_UI\.TITLE/);
  assert.doesNotMatch(toolbar, /summaryCountLabel/);
  assert.match(toolbar, /TOTAL_SALES_COUNT/);
  assert.match(toolbar, /SEARCH_PLACEHOLDER/);
  assert.match(toolbar, /resolveMySalesStatusFilterChipActiveColors/);
  assert.match(toolbar, /OrderStatusChipRow/);

  const webCss = readClientFile("pages/my-sales/ui/MySalesPage.css");
  assert.match(webCss, /overflow-x:\s*auto/);
  assert.match(webCss, /flex-wrap:\s*nowrap/);

  assert.match(orderCard, /OrderCardLineItemThumb/);
  assert.match(orderCard, /itemsList/);
  assert.doesNotMatch(orderCard, /ITEMS_HEADING/);
  assert.match(orderCard, /showBuyer/);
  assert.match(orderCard, /compact/);
  assert.match(orderCard, /collapsible/);
  assert.match(orderCard, /orderNeedsSellerAttention/);
  assert.match(orderCard, /OrderCardDetailsFold/);
  assert.match(orderCard, /resolveOrderStatusBadgeStyle/);
});

test("my sales query passes status and search filters", () => {
  const query = readMobileFile("entities/order/model/useMySalesQuery.ts");

  assert.match(query, /search/);
  assert.match(query, /status/);
});

test("my sales page ui copy matches web sales dashboard", () => {
  const copy = readMobileFile("shared/config/appUiCopy.ts");
  const salesUi = copy.match(
    /export const MY_SALES_PAGE_UI = \{[\s\S]*?\n\} as const;/,
  );

  assert.ok(salesUi);
  assert.match(salesUi[0], /TITLE: "Мои продажи"/);
  assert.doesNotMatch(salesUi[0], /EXPAND_ALL/);
  assert.doesNotMatch(salesUi[0], /COLLAPSE_ALL/);
  assert.match(salesUi[0], /COLLAPSED_SHIP: "Отметьте отправку"/);
});
