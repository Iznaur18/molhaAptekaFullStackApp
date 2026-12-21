/**
 * Контекстный фильтр публикаций. Совпадение одного бытового слова
 * («ствол», «соль», «закладка») само по себе ничего не блокирует.
 */

const SELL_MARKERS = [
  "продам",
  "продаю",
  "продажа",
  "продаётся",
  "продается",
  "купить",
  "куплю",
  "заказать",
];

const DRUG_MARKERS = ["героин", "кокаин", "мефедрон", "амфетамин", "гашиш", "наркотик"];

const WEAPON_MARKERS = [
  "огнестрельное оружие",
  "боевое оружие",
  "автомат калашникова",
  "боеприпасы без лицензии",
];

const HARD_PHRASES = [
  "детская порнография",
  "детское порно",
  "порнография с участием детей",
];

/**
 * @param {unknown} value
 * @returns {string}
 */
export const normalizeUgcPublicationText = (value) =>
  String(value ?? "")
    .toLowerCase()
    .replaceAll("ё", "е")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * @param {string} haystack
 * @param {string} needle
 */
const includesPhrase = (haystack, needle) => {
  if (!needle) {
    return false;
  }
  return ` ${haystack} `.includes(` ${needle} `);
};

/**
 * @param {string} text
 * @param {readonly string[]} markers
 */
const hasAnyMarker = (text, markers) =>
  markers.some((marker) => includesPhrase(text, marker));

/**
 * @param {unknown} value
 * @returns {{ blocked: boolean; reason: string | null }}
 */
export const inspectUgcPublicationText = (value) => {
  const text = normalizeUgcPublicationText(value);
  if (!text) {
    return { blocked: false, reason: null };
  }

  if (HARD_PHRASES.some((phrase) => includesPhrase(text, phrase))) {
    return { blocked: true, reason: "prohibited_phrase" };
  }

  const sells = hasAnyMarker(text, SELL_MARKERS);
  if (sells && hasAnyMarker(text, DRUG_MARKERS)) {
    return { blocked: true, reason: "drug_offer" };
  }
  if (sells && hasAnyMarker(text, WEAPON_MARKERS)) {
    return { blocked: true, reason: "weapon_offer" };
  }

  return { blocked: false, reason: null };
};

export const UGC_PUBLICATION_BLOCKED_MESSAGE =
  "Текст содержит запрещённое предложение. Измените формулировку.";
