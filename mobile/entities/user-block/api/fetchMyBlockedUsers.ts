import { apiClient } from "@/shared/api";
import { API_CLIENT_UI } from "@/shared/config";
import { formatApiErrorMessage } from "@/shared/lib";

export const fetchMyBlockedUsers = async () => {
  try {
    const { data } = await apiClient.get("/user/me/blocked-users");
    if (!data?.success || !Array.isArray(data.data?.users)) {
      throw new Error(API_CLIENT_UI.INVALID_SERVER_RESPONSE);
    }
    return data.data as {
      users: Array<{ _id: string; userName?: string }>;
    };
  } catch (error) {
    throw new Error(formatApiErrorMessage(error, API_CLIENT_UI.BLOCK_USER_FALLBACK));
  }
};
