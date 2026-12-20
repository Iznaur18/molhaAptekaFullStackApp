import type { PlatformFeatureAccess } from "@/shared/config/platformFeatureAccess";

import type { LegalSection } from "../model/legalSectionTypes";

const IOS_OFFER_SECTIONS: LegalSection[] = [
  {
    title: "1. Общие положения",
    paragraphs: [
      "В iOS-приложении Gitorg заказ платных цифровых услуг оператора (премиум, продвижение, реклама, пополнение баллов) из этого приложения недоступен.",
      "Оферта не регулирует куплю-продажу товаров между пользователями. Сделки по физическим товарам оформляются между покупателем и продавцом.",
    ],
  },
  {
    title: "2. Уже оказанные услуги",
    paragraphs: [
      "Если премиум или продвижение уже активны, их статус и показ в каталоге сохраняются до окончания оплаченного срока.",
      "Баланс баллов, история заказов, отмены и возвраты остаются доступны в профиле.",
    ],
  },
  {
    title: "3. Контакты",
    paragraphs: [
      "По вопросам уже оказанных услуг и настоящей оферты используйте контактный email, указанный в документе.",
    ],
  },
];

const IOS_TERMS_PAID_SERVICES =
  "В iOS-приложении заказ платных цифровых услуг оператора из этого приложения недоступен. Уже активный премиум и уже оплаченное продвижение отображаются до окончания срока.";

const IOS_LISTING_PROMOTION =
  "Продвижение товаров, если оно уже оплачено и активно, отображается в каталоге до окончания срока и не гарантирует конкретный объём продаж.";

const IOS_RANKING_PROMOTION =
  "Товары с уже активным продвижением отмечаются в каталоге значками «Буст», «Топ» или «Баннер».";

const mapSectionParagraphs = (
  sections: LegalSection[],
  replace: (paragraph: string) => string,
): LegalSection[] =>
  sections.map((section) => ({
    ...section,
    paragraphs: section.paragraphs.map(replace),
  }));

export const resolveLegalSectionsForPlatform = (
  kind: string,
  sections: LegalSection[],
  access: PlatformFeatureAccess,
): LegalSection[] => {
  if (access.digitalGoodsCheckoutEnabled) {
    return sections;
  }

  if (kind === "offer") {
    return IOS_OFFER_SECTIONS;
  }

  if (kind === "terms") {
    return mapSectionParagraphs(sections, (paragraph) =>
      paragraph.includes("Платные услуги самого оператора")
        ? IOS_TERMS_PAID_SERVICES
        : paragraph,
    );
  }

  if (kind === "listing") {
    return mapSectionParagraphs(sections, (paragraph) =>
      paragraph.includes("Продвижение товаров") ? IOS_LISTING_PROMOTION : paragraph,
    );
  }

  if (kind === "ranking") {
    return mapSectionParagraphs(sections, (paragraph) =>
      paragraph.includes("Продавец может оплатить продвижение")
        ? IOS_RANKING_PROMOTION
        : paragraph,
    );
  }

  return sections;
};
