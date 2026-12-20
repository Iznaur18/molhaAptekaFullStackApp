import type { PlatformFeatureAccess } from "@/shared/config/platformFeatureAccess";

import type { FaqItem, FaqSection } from "../model/faqTypes";

const IOS_HIDDEN_FAQ_ITEM_IDS = new Set([
  "raffle-participate",
  "raffle",
  "create-raffle",
  "raffle-participation-toggle",
  "buy-points",
  "promotion",
  "intro-ad",
]);

const IOS_FAQ_ANSWER_BY_ID: Record<string, string> = {
  sell: "Войдите в аккаунт и нажмите «Разместить товар» в нижней панели. Пройдите шаги мастера: название, описание, фото (и при желании ссылку на Instagram), цена, категория, адрес продажи. После отправки товар проходит модерацию — когда одобрят, он появится в каталоге. У аккаунта есть лимит товаров; активный премиум увеличивает лимит.",
  "product-limit":
    "У обычного аккаунта есть лимит активных товаров в каталоге. Активный премиум увеличивает лимит. Товары на модерации и отклонённые в лимит не входят.",
  "catalog-promoted":
    "Товары с уже оплаченным продвижением (Буст, ТОП, Баннер) выделяются в выдаче и помечены соответствующими бейджами.",
  premium:
    "Активный премиум даёт увеличенный лимит товаров, золотую обводку и галочку у имени, сторис и фон профиля, попадание в фильтр «Только премиум» и просмотр покупок других пользователей. Статус смотрите в «Мой профиль» → «Премиум».",
  "loyalty-points":
    "1 балл = 1 ₽. Подтверждённый покупатель получает баллы после подтверждения получения заказа — размер бонуса задаёт продавец. На iOS уже начисленные баллы можно потратить на подтверждённые физические товары. Баланс — «Мой профиль» → «Баллы».",
  "partner-program":
    "«Мой профиль» → «Партнёрская программа» — ваша ссылка-приглашение. Когда друзья регистрируются по ней, вам может начисляться кэшбэк процентом на баллы по правилам программы. Отдельно — партнёрский % на конкретных объявлениях (раздел «Продажа»).",
};

const resolveIosFaqItem = (item: FaqItem): FaqItem | null => {
  if (IOS_HIDDEN_FAQ_ITEM_IDS.has(item.id)) {
    return null;
  }
  const answer = IOS_FAQ_ANSWER_BY_ID[item.id];
  return answer ? { ...item, answer } : item;
};

export const resolveFaqSectionsForPlatform = (
  sections: FaqSection[],
  access: PlatformFeatureAccess,
): FaqSection[] => {
  if (access.digitalGoodsCheckoutEnabled) {
    return sections;
  }

  return sections
    .map((section) => ({
      ...section,
      items: section.items
        .map(resolveIosFaqItem)
        .filter((item): item is FaqItem => item != null),
    }))
    .filter((section) => section.items.length > 0);
};
