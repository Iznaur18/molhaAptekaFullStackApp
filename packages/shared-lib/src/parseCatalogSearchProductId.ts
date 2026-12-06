/** Mongo ObjectId — как `mongoIdSchema` в `@molha/api-contract`. */
const MONGO_OBJECT_ID_RE = /^[a-f\d]{24}$/i;

/**
 * Достаёт id товара из строки поиска на главной:
 * - ровно 24 hex;
 * - URL/path с `/product/<24hex>` (query/hash после id ок).
 *
 * @returns нормализованный lowercase id или `null`
 */
export function parseCatalogSearchProductId(raw: unknown): string | null {
  const trimmed = String(raw ?? "")
    .trim()
    .replace(/\s+/g, " ");
  if (!trimmed) {
    return null;
  }

  if (MONGO_OBJECT_ID_RE.test(trimmed)) {
    return trimmed.toLowerCase();
  }

  const fromPath = trimmed.match(/\/product\/([a-f\d]{24})(?=[/?#]|$)/i);
  if (fromPath?.[1]) {
    return fromPath[1].toLowerCase();
  }

  return null;
}
