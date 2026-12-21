import { apiClient } from "../../../shared/api/index.js";
import { API_CLIENT_UI } from "../../../shared/config/appUiCopy.js";

export async function fetchMyBlockedUsers() {
  try {
    const { data } = await apiClient.get("/user/me/blocked-users");
    if (!data?.success || !Array.isArray(data.data?.users)) {
      throw new Error(API_CLIENT_UI.INVALID_SERVER_RESPONSE);
    }
    return data.data;
  } catch (error) {
    const message =
      error?.response?.data?.message ??
      error?.message ??
      API_CLIENT_UI.BLOCK_USER_FALLBACK;
    throw new Error(message);
  }
}
