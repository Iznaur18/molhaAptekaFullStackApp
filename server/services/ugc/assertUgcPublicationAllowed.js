import {
  inspectUgcPublicationText,
  UGC_PUBLICATION_BLOCKED_MESSAGE,
} from "@molha/api-contract";

import { AppError } from "../../errors/AppError.js";

/**
 * @param {...unknown} parts
 */
export function assertUgcPublicationAllowed(...parts) {
  const text = parts
    .map((part) => String(part ?? "").trim())
    .filter(Boolean)
    .join(" ");
  const verdict = inspectUgcPublicationText(text);
  if (verdict.blocked) {
    throw new AppError(400, UGC_PUBLICATION_BLOCKED_MESSAGE);
  }
}
