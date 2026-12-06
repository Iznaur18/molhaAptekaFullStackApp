import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const MOBILE_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const readMobileFile = (relativePath) =>
  readFileSync(join(MOBILE_ROOT, relativePath), "utf8");

test("product promotion modal mirrors web tier and action colors", () => {
  const modal = readMobileFile(
    "features/product-promotion/ui/ProductPromotionModal.tsx",
  );
  const tabs = readMobileFile(
    "features/product-promotion/ui/ProductPromotionModalTabs.tsx",
  );
  const styles = readMobileFile("shared/theme/modalChromeStyles.ts");
  const chrome = readMobileFile("entities/product/lib/productPromotionTierChrome.ts");
  const manage = readMobileFile("entities/product/ui/ProductEditManageSection.tsx");
  const copy = readMobileFile("shared/config/appUiCopy.ts");

  assert.match(modal, /resolveProductPromotionTierCardStyle/);
  assert.match(modal, /resolveProductPromotionDurationChipStyle/);
  assert.match(modal, /getProductPromotionTierChrome/);
  assert.match(modal, /styles\.productLine/);
  assert.match(modal, /styles\.section/);
  assert.match(modal, /styles\.summary/);
  assert.match(modal, /styles\.tierCheck/);
  assert.doesNotMatch(modal, /styles\.planCard/);
  assert.doesNotMatch(modal, /styles\.overviewCard/);
  assert.match(modal, /ProductModalShell/);
  assert.match(modal, /hideTitle/);
  assert.match(modal, /hideCloseButton/);
  assert.match(modal, /headerAddon/);
  assert.match(modal, /fullScreen/);
  assert.match(modal, /animationType=\{Platform\.OS === "web" \? "none" : "fade"\}/);
  assert.doesNotMatch(modal, /animationType=\{[^}]*"slide"/);

  const modalShell = readMobileFile("shared/ui/ProductModalShell.tsx");
  assert.match(modalShell, /SafeAreaProvider/);
  assert.match(modalShell, /resolveFullScreenHeaderPaddingTop/);
  assert.match(modalShell, /env\(safe-area-inset-top/);
  assert.match(modalShell, /FULL_SCREEN_HEADER_TOP_GAP/);
  assert.match(modal, /styles\.footerActions/);
  assert.match(modal, /PRODUCT_PROMOTION_UI\.CANCEL/);
  assert.match(modal, /payWithPoints/);
  assert.match(modal, /ProductManageToggleRow/);
  assert.match(modal, /PAY_WITH_POINTS_LABEL/);
  assert.match(modal, /loyaltyPointsAvailable/);
  assert.match(modal, /onTopUpPoints/);
  assert.match(modal, /SUBMIT_RUB/);
  assert.match(modal, /ProductPromotionModalTabs/);
  assert.match(modal, /ProductPromotionManageTab/);
  assert.match(modal, /onToggleRaffleParticipation/);
  assert.match(modal, /InstallmentProgramModal/);
  assert.match(modal, /isInstallmentProgramOpen/);
  assert.match(modal, /embedSettings/);
  assert.match(modal, /settingsHost/);
  assert.match(modal, /onOpenWholesaleSettings/);
  assert.match(modal, /onOpenBuyNFreeSettings/);
  assert.match(modal, /onOpenRentalSettings/);
  assert.match(modal, /embedded=\{embedSettings\}/);

  const pointsSale = readMobileFile("entities/product/ui/ProductPointsSaleModal.tsx");
  assert.match(pointsSale, /useWholesalePriceSheetStyles/);
  assert.match(pointsSale, /useWholesalePriceSheetAnimation/);
  assert.match(pointsSale, /ModalSheetGradientBackdrop/);
  assert.match(pointsSale, /maxHeight|styles\.panel/);
  assert.doesNotMatch(pointsSale, /useInstallmentProgramModalStyles/);

  const wholesale = readMobileFile("entities/product/ui/WholesalePriceModal.tsx");
  assert.match(wholesale, /useWholesalePriceSheetStyles/);
  assert.match(wholesale, /useWholesalePriceSheetAnimation/);
  assert.match(wholesale, /ModalSheetGradientBackdrop/);
  assert.doesNotMatch(wholesale, /useInstallmentProgramModalStyles/);

  const buyNFree = readMobileFile("entities/product/ui/ProductBuyNFreeModal.tsx");
  assert.match(buyNFree, /useWholesalePriceSheetStyles/);
  assert.match(buyNFree, /useWholesalePriceSheetAnimation/);
  assert.match(buyNFree, /ModalSheetGradientBackdrop/);
  assert.doesNotMatch(buyNFree, /useInstallmentProgramModalStyles/);

  const rental = readMobileFile("entities/product/ui/ProductRentalManageModal.tsx");
  assert.match(rental, /useWholesalePriceSheetStyles/);
  assert.match(rental, /useWholesalePriceSheetAnimation/);
  assert.match(rental, /ModalSheetGradientBackdrop/);
  assert.doesNotMatch(rental, /useInstallmentProgramModalStyles/);

  const flashSale = readMobileFile("entities/product/ui/ProductFlashSaleModal.tsx");
  assert.match(flashSale, /useWholesalePriceSheetStyles/);
  assert.match(flashSale, /useWholesalePriceSheetAnimation/);
  assert.match(flashSale, /ModalSheetGradientBackdrop/);
  assert.doesNotMatch(flashSale, /useInstallmentProgramModalStyles/);

  const promoCodes = readMobileFile("entities/product/ui/ProductPromoCodesModal.tsx");
  assert.match(promoCodes, /useWholesalePriceSheetStyles/);
  assert.match(promoCodes, /useWholesalePriceSheetAnimation/);
  assert.match(promoCodes, /ModalSheetGradientBackdrop/);
  assert.doesNotMatch(promoCodes, /useInstallmentProgramModalStyles/);

  const loyalty = readMobileFile("entities/product/ui/ProductLoyaltyPointsModal.tsx");
  assert.match(loyalty, /useWholesalePriceSheetStyles/);
  assert.match(loyalty, /useWholesalePriceSheetAnimation/);
  assert.match(loyalty, /ModalSheetGradientBackdrop/);
  assert.doesNotMatch(loyalty, /useInstallmentProgramModalStyles/);

  const affiliate = readMobileFile("entities/product/ui/AffiliatePercentModal.tsx");
  assert.match(affiliate, /useWholesalePriceSheetStyles/);
  assert.match(affiliate, /useWholesalePriceSheetAnimation/);
  assert.match(affiliate, /ModalSheetGradientBackdrop/);
  assert.doesNotMatch(affiliate, /useInstallmentProgramModalStyles/);

  const outOfStock = readMobileFile(
    "entities/product/ui/ProductOutOfStockLabelModal.tsx",
  );
  assert.match(outOfStock, /useWholesalePriceSheetStyles/);
  assert.match(outOfStock, /useWholesalePriceSheetAnimation/);
  assert.match(outOfStock, /ModalSheetGradientBackdrop/);
  assert.doesNotMatch(outOfStock, /useInstallmentProgramModalStyles/);
  assert.match(tabs, /variant="segment"/);
  assert.match(tabs, /TAB_MANAGE/);
  assert.match(copy, /MODAL_TITLE: "Продвижение товара"/);
  assert.match(copy, /PAY_WITH_POINTS_LABEL/);
  assert.match(copy, /SUBMIT_RUB/);
  assert.match(manage, /warningBanner/);
  assert.doesNotMatch(manage, /styles\.title/);

  const promotionStyles = styles.slice(
    styles.indexOf("export const useProductPromotionModalStyles"),
    styles.indexOf("export const useSellerProductsLimitModalStyles"),
  );

  assert.match(promotionStyles, /bodyStack/);
  assert.match(promotionStyles, /gap: theme\.spacing\[4\]/);
  assert.match(promotionStyles, /productLine/);
  assert.match(promotionStyles, /summary:/);
  assert.match(promotionStyles, /durationRowStacked/);
  assert.match(promotionStyles, /footerActions/);
  assert.match(modal, /styles\.bodyStack/);
  assert.match(promotionStyles, /backgroundColor: theme\.colors\.action/);
  assert.doesNotMatch(promotionStyles, /tierCardSelected/);
  assert.doesNotMatch(promotionStyles, /nearBlack/);
  assert.doesNotMatch(promotionStyles, /planCard:/);
  assert.doesNotMatch(promotionStyles, /overviewCard:/);

  assert.match(chrome, /PRODUCT_PROMOTION_TIER_GOLD/);
  assert.match(chrome, /PRODUCT_PROMOTION_TIER_TOP/);
  assert.match(chrome, /PRODUCT_PROMOTION_TIER_BANNER/);
  assert.match(chrome, /borderWidth: 2/);
});
