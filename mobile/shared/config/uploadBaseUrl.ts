import { API_BASE_URL } from "./apiBaseUrl";

const trimTrailingSlash = (url: string) => url.replace(/\/$/, "");

/**
 * Origin для `/uploads/...`. Если env пустой — берём API_BASE_URL.
 * Prod: EXPO_PUBLIC_UPLOAD_BASE_URL=https://gitorg.ru
 */
export const UPLOAD_BASE_URL = (() => {
  const fromEnv = process.env.EXPO_PUBLIC_UPLOAD_BASE_URL?.trim();
  if (fromEnv) {
    return trimTrailingSlash(fromEnv);
  }
  return API_BASE_URL;
})();
