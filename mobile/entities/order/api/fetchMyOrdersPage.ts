import { apiClient, parseMyOrdersData } from "@/shared/api";
import { API_CLIENT_UI } from "@/shared/config";
import { formatApiErrorMessage } from "@/shared/lib";

const MY_ORDERS_PAGE_LIMIT = 100;

export const fetchMyOrdersPage = async (page: number) => {
  try {
    const { data } = await apiClient.get("/order", {
      params: { page, limit: MY_ORDERS_PAGE_LIMIT },
    });
    return parseMyOrdersData(data);
  } catch (error) {
    throw new Error(
      formatApiErrorMessage(error, API_CLIENT_UI.FETCH_MY_ORDERS_FALLBACK),
    );
  }
};
