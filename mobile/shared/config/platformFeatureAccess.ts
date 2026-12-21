export type MobileAppPlatform = "ios" | "android" | "web" | string;

export type PlatformFeatureAccess = {
  loyaltyTopUpEnabled: boolean;
  premiumPurchaseEnabled: boolean;
  productPromotionPurchaseEnabled: boolean;
  advertisingDigitalPurchaseEnabled: boolean;
  rafflesEnabled: boolean;
  luckyBoxEnabled: boolean;
  fortuneWheelEnabled: boolean;
  digitalGoodsCheckoutEnabled: boolean;
  paidPromotionDisplayEnabled: boolean;
};

export const PLATFORM_FEATURE_BLOCKED_MESSAGE = {
  loyaltyTopUp: "Пополнение баллов в этом приложении недоступно",
  premiumPurchase: "Оформление премиума в этом приложении недоступно",
  productPromotion: "Покупка продвижения в этом приложении недоступна",
  advertisingDigital: "Покупка рекламных услуг в этом приложении недоступна",
  raffle: "Розыгрыши в этом приложении недоступны",
  luckyBox: "Игра недоступна в этом приложении",
  fortuneWheel: "Игра недоступна в этом приложении",
  digitalGoods: "Этот товар нельзя купить в этом приложении",
  unconfirmedPhysical: "Категория товара не подтверждена как физическая",
  serviceCheckout: "Оформление услуг в этом приложении недоступно",
} as const;

/**
 * Доступность функций по платформе.
 * iOS-бинарь App Store: без цифровых продаж и механик 5.3.
 * Android / Expo web сохраняют текущий контур.
 * Это продуктовая граница клиента, не серверная авторизация.
 */
export const resolvePlatformFeatureAccess = (
  platform: MobileAppPlatform,
): PlatformFeatureAccess => {
  const iosAppStoreContour = platform === "ios";
  return {
    loyaltyTopUpEnabled: !iosAppStoreContour,
    premiumPurchaseEnabled: !iosAppStoreContour,
    productPromotionPurchaseEnabled: !iosAppStoreContour,
    advertisingDigitalPurchaseEnabled: !iosAppStoreContour,
    rafflesEnabled: !iosAppStoreContour,
    luckyBoxEnabled: !iosAppStoreContour,
    fortuneWheelEnabled: !iosAppStoreContour,
    digitalGoodsCheckoutEnabled: !iosAppStoreContour,
    paidPromotionDisplayEnabled: true,
  };
};

export const assertPlatformFeatureEnabled = (
  enabled: boolean,
  message: string,
): void => {
  if (!enabled) {
    throw new Error(message);
  }
};
