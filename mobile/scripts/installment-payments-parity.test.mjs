import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const MOBILE_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const readMobileFile = (relativePath) =>
  readFileSync(join(MOBILE_ROOT, relativePath), "utf8");

test("installment hub page has purchases/sales chips like auction", () => {
  const hub = readMobileFile("features/installment-page/ui/InstallmentPage.tsx");
  const toolbar = readMobileFile(
    "features/installment-page/ui/InstallmentPageToolbar.tsx",
  );
  const nav = readMobileFile("features/profile-hub/model/buildProfileNavGroups.ts");

  assert.match(hub, /InstallmentPageToolbar/);
  assert.match(hub, /InstallmentPaymentsPage/);
  assert.match(hub, /InstallmentSalesPage/);
  assert.match(hub, /INSTALLMENT_VIEW_FILTER_SALES/);
  assert.match(toolbar, /VIEW_FILTER_PURCHASES/);
  assert.match(toolbar, /VIEW_FILTER_SALES/);
  assert.match(toolbar, /useAuctionPageStyles/);
  assert.match(nav, /TAB_INSTALLMENT/);
  assert.match(nav, /sectionId === "installment"/);
  assert.doesNotMatch(nav, /installment-payments/);
  assert.doesNotMatch(nav, /installment-sales/);
});

test("installment payments page mirrors web toolbar and compact contract card", () => {
  const page = readMobileFile(
    "features/installment-payments-page/ui/InstallmentPaymentsPage.tsx",
  );
  const toolbar = readMobileFile(
    "features/installment-payments-page/ui/InstallmentPaymentsPageToolbar.tsx",
  );
  const card = readMobileFile("entities/installment/ui/InstallmentContractCard.tsx");

  assert.match(page, /PAGE_TITLE/);
  assert.match(page, /ProfileMobileSectionToggle/);
  assert.match(page, /InstallmentPaymentsPageToolbar/);
  assert.match(page, /leadingSlot/);
  assert.match(page, /collapsible/);
  assert.match(page, /ListHeaderComponent/);
  assert.match(page, /contentPaddingBottom/);
  assert.match(page, /compact/);
  assert.match(page, /useProfileAdaptiveLayout/);
  assert.match(page, /listInAccountShell/);
  assert.match(page, /listItemFirst/);
  assert.match(page, /ProfileAccountList/);
  assert.match(page, /onCounterpartyClick/);
  assert.match(page, /onProductClick/);
  assert.doesNotMatch(page, /useOrdersScreenStyles/);

  const pageStyles = readMobileFile("shared/theme/installmentPaymentsPageStyles.ts");
  assert.match(pageStyles, /INSTALLMENT_PAGE_LAYOUT/);
  assert.match(pageStyles, /listInAccountShell/);
  assert.match(pageStyles, /listItemFirst/);

  const layout = readMobileFile("shared/lib/guestProfileLayout.ts");
  assert.match(layout, /INSTALLMENT_PAGE_LAYOUT/);

  assert.match(toolbar, /contractsCountLabel/);
  assert.match(page, /COUNT_FILTERED/);
  assert.match(toolbar, /resolveInstallmentStatusFilterChipActiveColors/);
  assert.match(toolbar, /CONTRACT_STATUS_FILTER_LABEL/);

  assert.match(card, /InstallmentContractCardSummary/);
  assert.match(card, /headerBadges/);
  assert.match(card, /InstallmentContractCardPayments/);
  assert.match(card, /EARLY_PAYOFF/);
  assert.match(card, /OPEN_DISPUTE/);
});

test("installment payments ui copy matches web contracts toolbar", () => {
  const copy = readMobileFile("shared/config/appUiCopy.ts");

  assert.match(copy, /COUNT_CONTRACTS: \(count: number\) => `\$\{count\} договоров`/);
  assert.match(copy, /PAYMENTS_FOCUS_HEADING: "Сейчас"/);
  assert.match(copy, /CONTRACT_STATUS_FILTER_LABEL: "Статус"/);
  assert.match(copy, /VIEW_FILTER_PURCHASES: "Покупки"/);
  assert.match(copy, /VIEW_FILTER_SALES: "Продажи"/);
});
