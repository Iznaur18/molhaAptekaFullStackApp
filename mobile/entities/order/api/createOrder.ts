import {
  ORDER_FULFILLMENT_DELIVERY,
  ORDER_FULFILLMENT_PICKUP,
} from "@molha/api-contract";

import type {
  CdekOrderSelection,
  YandexDeliveryOrderSelection,
} from "@izibuy/shared-lib";

import { fetchCatalogProductById } from "@/entities/product/api/fetchCatalogProductById";
import { apiClient, parseCreateOrderData } from "@/shared/api";
import { API_CLIENT_UI } from "@/shared/config";
import { getMobilePlatformFeatureAccess } from "@/shared/config/getMobilePlatformFeatureAccess";
import { formatApiErrorMessage } from "@/shared/lib";
import { assertIosCatalogPurchaseAllowed } from "@/shared/lib/assertIosCatalogPurchaseAllowed";

import { assertCreateOrderItemsAllowedForAccess } from "../lib/iosOrderPaymentGate";

import type { OrderPaymentMethod } from "../model/constants";

export type OrderFulfillmentMethod =
  | typeof ORDER_FULFILLMENT_PICKUP
  | typeof ORDER_FULFILLMENT_DELIVERY;

export type CreateOrderPayload = {
  items: { productId: string; quantity: number }[];
  fulfillmentMethod?: OrderFulfillmentMethod;
  /** Способ получения на продавца: заказ распадается на отправления. */
  fulfillmentBySellerId?: Record<string, OrderFulfillmentMethod>;
  /** Сумма курьеру Gitorg по продавцу — паритет web `deliveryFeeBySellerId`. */
  deliveryFeeBySellerId?: Record<string, number>;
  deliveryAddress: string;
  deliveryAddressFlat?: string;
  paymentMethod: OrderPaymentMethod;
  priceOfferId?: string;
  groupBuyId?: string;
  affiliateCode?: string;
  pickupSelections?: Array<{ productId: string; pickupLocationId: string }>;
  /**
   * Доставка СДЭК до пункта выдачи. Клиент шлёт только выбор: цену сервер
   * пересчитывает сам, адрес заказа берёт из пункта.
   */
  cdekShipment?: CdekOrderSelection;
  /** Яндекс Доставка до пункта выдачи — так же, как СДЭК: только выбор. */
  yandexDeliveryShipment?: YandexDeliveryOrderSelection;
  /** «Экспресс» Яндекса до двери: только получатель, адрес идёт обычным путём. */
  yandexExpressShipment?: { recipient: { name: string; phone: string } };
  /**
   * Точка адреса, выбранная покупателем (подсказка или карта). По ней едет
   * курьер; деньги от неё не зависят — тариф сервер считает по своим.
   */
  deliveryAddressGeo?: { lat: number; lon: number } | null;
  idempotencyKey: string;
};

export const createOrder = async (payload: CreateOrderPayload) => {
  try {
    await assertCreateOrderItemsAllowedForAccess({
      access: getMobilePlatformFeatureAccess(),
      items: payload.items,
      fetchProduct: fetchCatalogProductById,
      assertProduct: assertIosCatalogPurchaseAllowed,
    });
    const body: Record<string, unknown> = {
      ...payload,
      deliveryAddressFlat: payload.deliveryAddressFlat ?? "",
    };
    const code = String(payload.affiliateCode ?? "").trim();
    if (!code) {
      delete body.affiliateCode;
    }
    const { data } = await apiClient.post("/order", body);
    const parsed = parseCreateOrderData(data);
    return parsed.order;
  } catch (error) {
    throw new Error(formatApiErrorMessage(error, API_CLIENT_UI.CREATE_ORDER_FALLBACK));
  }
};
