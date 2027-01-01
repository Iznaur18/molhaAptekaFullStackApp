import { resolveOrderShippingTrackingUrl } from "@molha/api-contract";
import { useState } from "react";
import { Bike, Phone, Store, Truck } from "lucide-react";

import {
  ORDER_STATUS_DELIVERED,
  ORDER_STATUS_SHIPPED,
  ORDER_PAYMENT_METHOD_LABEL_RU,
} from "../model/constants.js";
import {
  orderNeedsBuyerAttention,
  resolveOrderCollapsedPreview,
} from "../lib/orderNeedsBuyerAttention.js";
import {
  orderNeedsSellerAttention,
  resolveSellerOrderCollapsedPreview,
} from "../lib/orderNeedsSellerAttention.js";
import {
  buildOrderStatusFromItems,
  canCancelOrderItem,
  canMarkOrderItemReturned,
  isOrderShipmentTrackedByCarrier,
} from "@izibuy/shared-lib";

import {
  ORDER_STATUS_CANCELLED,
  ORDER_STATUS_READY_FOR_PICKUP,
  ORDER_STATUS_READY_TO_SHIP,
  ORDER_STATUS_RETURNED,
} from "../model/constants.js";
import { resolveShipmentAdvanceAction } from "../lib/resolveNextShipmentStatus.js";
import { canCancelOrderShipment } from "../lib/canCancelOrderShipment.js";

import { resolveOrderStatusLabelRu } from "../lib/resolveOrderStatusLabelRu.js";
import { resolveOrderSellers } from "../lib/resolveOrderSellers.js";
import {
  COMMON_UI,
  INSTALLMENT_UI,
  MY_ORDERS_PAGE_UI,
  ORDER_CARD_UI,
  ORDER_LOBO_UI,
  PRODUCT_CARD_UI,
  SHIPMENT_DISPUTE_UI,
} from "../../../shared/config/appUiCopy.js";
import { resolveOrderLineSellerId, summarizeOrderItems } from "@izibuy/shared-lib";
import {
  PRODUCT_DELIVERY_CARRIER_LOBO,
  PRODUCT_DELIVERY_CARRIER_SELLER,
  resolveOrderPrepaymentAmountRub,
  resolveProductDeliveryCarrier,
} from "@molha/api-contract";
import { ConfirmButton } from "../../../shared/ui/ConfirmButton/ConfirmButton.jsx";
import {
  isOrderLineItemProductClickable,
  resolveOrderLineItemProductName,
} from "../lib/resolveOrderLineItemProductName.js";
import { OrderCardLineItemThumb } from "./OrderCardLineItemThumb.jsx";
import { OrderCardLoboShipment } from "./OrderCardLoboShipment.jsx";
import { OrderCardCdekShipment } from "./OrderCardCdekShipment.jsx";
import { resolveOrderLineAffiliateSellerLine } from "../lib/resolveOrderLineAffiliateSellerLine.js";
import { formatOrderNumber } from "../lib/formatOrderNumber.js";
import { isAwaitingGitorgCourier } from "../lib/isAwaitingGitorgCourier.js";
import { BuyerPassportSharePanel } from "../../installment/ui/BuyerPassportSharePanel.jsx";
import { formatIsoDateTime } from "../../../shared/lib/formatIsoDateTime.js";
import { formatPriceRub } from "../../../shared/lib/formatPriceRub.js";
import { formatLoyaltyPointsAmount } from "@molha/api-contract";
import {
  formatRuPhoneDisplayOrEmpty,
  toRuPhoneTelHref,
} from "../../user/lib/ruPhone.js";

import { AppIcon } from "../../../shared/ui/icon/index.js";
import "./OrderCard.css";

const formatPaymentMethod = (method) =>
  ORDER_PAYMENT_METHOD_LABEL_RU[method] ?? method ?? COMMON_UI.EM_DASH;

/**
 * «4 октября, 15:30» — срок оплаты по СБП во времени устройства покупателя.
 *
 * @param {unknown} value
 * @returns {string} пусто, если срока нет
 */
const formatPrepaymentDue = (value) => {
  if (!value) return "";
  const date = new Date(/** @type {string | number | Date} */ (value));
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  })
    .format(date)
    .replace(" в ", ", ");
};

const formatCounterparty = (user) => {
  if (user == null || typeof user === "string") return COMMON_UI.EM_DASH;
  return user.userName?.trim() || user.email || COMMON_UI.EM_DASH;
};

/**
 * @param {{
 *   user: { _id?: string; userName?: string; email?: string; userPhoneNumber?: string } | string | null | undefined;
 *   onNameClick?: (userId: string) => void;
 * }} props
 */
function renderCounterpartyValue(user, onNameClick) {
  if (user == null || typeof user === "string") {
    return COMMON_UI.EM_DASH;
  }
  const label = formatCounterparty(user);
  const canLink = typeof onNameClick === "function" && user._id != null;
  const phoneDisplay = formatRuPhoneDisplayOrEmpty(user.userPhoneNumber);
  const phoneHref = toRuPhoneTelHref(user.userPhoneNumber);

  return (
    <span className="order-card__counterparty">
      {canLink ? (
        <button
          type="button"
          className="order-card__buyer-link"
          onClick={() => onNameClick(String(user._id))}
        >
          {label}
        </button>
      ) : (
        <span className="order-card__counterparty-name">{label}</span>
      )}
      {phoneHref ? (
        <a className="order-card__counterparty-phone" href={phoneHref}>
          {phoneDisplay}
        </a>
      ) : phoneDisplay ? (
        <span className="order-card__counterparty-phone-text">{phoneDisplay}</span>
      ) : null}
    </span>
  );
}

/**
 * @param {{
 *   order: import("../model/types.js").Order;
 *   showBuyer?: boolean;
 *   showSeller?: boolean;
 *   onBuyerNameClick?: (userId: string) => void;
 *   onSellerNameClick?: (userId: string) => void;
 *   isInstallmentOrder: boolean;
 *   loboPickup?: { address: string; canChange: boolean } | null;
 * }} props
 */
function OrderCardMeta({
  order,
  showBuyer = false,
  showSeller = false,
  onBuyerNameClick,
  onSellerNameClick,
  isInstallmentOrder,
  loboPickup = null,
}) {
  const trackingUrl = order.shippingTrackingNumber
    ? resolveOrderShippingTrackingUrl(order)
    : null;
  const sellers = showSeller ? resolveOrderSellers(order) : [];

  // Блок покупателя — это отправление одного продавца, и способ у него свой.
  const isPickupShipment = order.fulfillmentMethod !== "delivery";
  const pickupAddresses = isPickupShipment
    ? [
        ...new Set(
          (order.items ?? [])
            .map((item) => String(item?.pickupAddressAtOrder ?? "").trim())
            .filter(Boolean),
        ),
      ]
    : [];
  const shipmentAddress = isPickupShipment
    ? pickupAddresses.join("; ") || order.deliveryAddress
    : order.deliveryAddress;
  // «Комментарий» из корзины хранится в `deliveryAddressFlat`. У старых заказов
  // сервер подставлял туда весь адрес — такой дубль не показываем.
  const rawComment = String(order.deliveryAddressFlat ?? "").trim();
  const deliveryComment =
    rawComment && rawComment !== String(order.deliveryAddress ?? "").trim()
      ? rawComment
      : "";

  return (
    <dl className="order-card__meta">
      {showBuyer ? (
        <div className="order-card__meta-row">
          <dt>{ORDER_CARD_UI.BUYER_LABEL}</dt>
          <dd>{renderCounterpartyValue(order.userBuyerId, onBuyerNameClick)}</dd>
        </div>
      ) : null}
      {showSeller ? (
        <div className="order-card__meta-row">
          <dt>{ORDER_CARD_UI.SELLER_LABEL}</dt>
          <dd>
            {sellers.length === 0
              ? COMMON_UI.EM_DASH
              : sellers.map((seller, index) => (
                  <span key={seller._id}>
                    {index > 0 ? ", " : null}
                    {renderCounterpartyValue(seller, onSellerNameClick)}
                  </span>
                ))}
          </dd>
        </div>
      ) : null}
      <div className="order-card__meta-row">
        <dt>{ORDER_CARD_UI.ORDER_NUMBER_LABEL}</dt>
        <dd>{ORDER_CARD_UI.ORDER_NUMBER(formatOrderNumber(order._id))}</dd>
      </div>
      <div className="order-card__meta-row">
        <dt>{ORDER_CARD_UI.CREATED_LABEL}</dt>
        <dd>{formatIsoDateTime(order.createdAt)}</dd>
      </div>
      {/* У самовывозного отправления адрес свой — точка выдачи. Показывать
          там адрес покупателя было бы враньём: он туда ничего не везёт. */}
      <div className="order-card__meta-row">
        <dt>
          {isPickupShipment
            ? ORDER_CARD_UI.PICKUP_ADDRESS_LABEL
            : ORDER_CARD_UI.ADDRESS_LABEL}
        </dt>
        <dd>{shipmentAddress || COMMON_UI.EM_DASH}</dd>
      </div>
      {/* Откуда курьер ЛОБО заберёт заказ — продавцу, в подробностях. */}
      {loboPickup?.address ? (
        <div className="order-card__meta-row">
          <dt>{ORDER_LOBO_UI.PICKUP_FROM}</dt>
          <dd>
            {loboPickup.address}
            {loboPickup.canChange ? (
              <span className="order-card__meta-hint">
                {ORDER_LOBO_UI.PICKUP_FROM_HINT}
              </span>
            ) : null}
          </dd>
        </div>
      ) : null}
      {deliveryComment ? (
        <div className="order-card__meta-row">
          <dt>{ORDER_CARD_UI.DELIVERY_COMMENT_LABEL}</dt>
          <dd className="order-card__meta-comment">{deliveryComment}</dd>
        </div>
      ) : null}
      {order.shippingTrackingNumber ? (
        <div className="order-card__meta-row">
          <dt>{ORDER_CARD_UI.TRACKING_LABEL}</dt>
          <dd>
            {trackingUrl ? (
              <a href={trackingUrl} target="_blank" rel="noopener noreferrer">
                {order.shippingTrackingNumber}
              </a>
            ) : (
              order.shippingTrackingNumber
            )}
          </dd>
        </div>
      ) : null}
      <div className="order-card__meta-row">
        <dt>{ORDER_CARD_UI.PAYMENT_LABEL}</dt>
        <dd>
          {/* Заказ за баллы: товар оплачен баллами, рублями — только доставка. */}
          {order.paidWithLoyaltyPoints === true
            ? isPickupShipment
              ? ORDER_CARD_UI.PAYMENT_POINTS
              : ORDER_CARD_UI.PAYMENT_POINTS_WITH_DELIVERY(
                  formatPaymentMethod(order.paymentMethod),
                )
            : formatPaymentMethod(order.paymentMethod)}
        </dd>
      </div>
      {isInstallmentOrder && order.installmentContract ? (
        <div className="order-card__meta-row">
          <dt>{INSTALLMENT_UI.CONTRACT_PLAN}</dt>
          <dd>
            {order.installmentContract.planTitle} ·{" "}
            {order.installmentContract.monthsCount} мес ×{" "}
            {formatPriceRub(order.installmentContract.monthlyPaymentRub)}
          </dd>
        </div>
      ) : null}
    </dl>
  );
}

/**
 * @param {{
 *   orderId: string;
 *   item: import("../model/types.js").OrderLineItem;
 *   index: number;
 *   compact?: boolean;
 *   showSecondaryOnly?: boolean;
 *   onProductClick?: (item: import("../model/types.js").OrderLineItem) => void;
 *   onMarkReturned?: (ctx: { orderId: string; itemIndex: number }) => void | Promise<void>;
 *   onCancelItem?: (ctx: { orderId: string; itemIndex: number }) => void | Promise<void>;
 *   pendingActionKey?: string | null;
 *   itemActionErrors?: Record<string, string>;
 *   itemsCount?: number;
 *   carrierTracksShipment?: boolean;
 * }} props
 */
function OrderCardLineItem({
  orderId,
  item,
  index,
  compact = false,
  showSecondaryOnly = false,
  itemsCount = 1,
  onProductClick,
  onMarkReturned,
  buyerUserId,
  onCancelItem,
  pendingActionKey = null,
  itemActionErrors = {},
  attentionRole = "buyer",
  carrierTracksShipment = false,
}) {
  const itemIndex = typeof item.itemIndex === "number" ? item.itemIndex : index;
  const actionKey = `${orderId}:${itemIndex}`;
  const isActionPending = pendingActionKey === actionKey;
  const actionError = itemActionErrors[actionKey] ?? "";
  // Отменить можно на любой ступени, пока товар не уехал: это отдельное право,
  // и с отгрузкой его связывать нельзя — иначе кнопка отмены пропадала вместе
  // с ярлыком отгрузки.
  const canCancelItem = canCancelOrderItem(item.status);
  // «Отгрузить» / «Доставлен» / «Выдал» / «Подтвердить» — в верхнем ряду.
  // Возврат оформляется, пока покупатель не подтвердил получение: товар уже
  // уехал, но сделка не состоялась — отказ у двери, неудачное вручение.
  // СДЭК и Яндекс сами отмечают возврат, когда посылка вернулась к продавцу.
  // Кнопка тут расходилась со службой: покупатель «отказался», а посылка
  // продолжала ехать в пункт, и заказ застревал в «Возвращён».
  const canMarkReturned = canMarkOrderItemReturned({
    status: item.status,
    carrierTracksShipment,
  });
  // Для продавца «клиент отказался» и «я принял назад» — разные ситуации:
  // в первом случае товар ещё едет обратно.
  const returnedByLabel =
    item.status === ORDER_STATUS_RETURNED && item.returnedBy
      ? String(item.returnedBy) === String(buyerUserId)
        ? ORDER_CARD_UI.ITEM_RETURNED_BY_BUYER
        : ORDER_CARD_UI.ITEM_RETURNED_BY_SELLER
      : "";
  const deliveredAtText = item.deliveredAt ? formatIsoDateTime(item.deliveredAt) : "";
  const confirmedAtText = item.confirmedAt ? formatIsoDateTime(item.confirmedAt) : "";
  const loyaltyPoints = Math.floor(Number(item.loyaltyPointsPerUnitAtOrder));
  const quantity = Math.max(0, Math.floor(Number(item.quantity) || 0));
  const unitPriceRub = Number(item.unitPriceAtOrder) || 0;
  const lineTotalRub = unitPriceRub * quantity;
  // Позиция за баллы: рублёвая цена у неё 0, показываем цену в баллах.
  const pointsUnitPrice = Math.max(0, Math.floor(Number(item.pointsPriceAtOrder) || 0));
  const isPointsLine = pointsUnitPrice > 0;
  const unitPriceText = isPointsLine
    ? formatLoyaltyPointsAmount(pointsUnitPrice)
    : formatPriceRub(unitPriceRub);
  const lineTotalText = isPointsLine
    ? formatLoyaltyPointsAmount(pointsUnitPrice * quantity)
    : formatPriceRub(lineTotalRub);
  const productName = resolveOrderLineItemProductName(item);
  const affiliateSellerLine = resolveOrderLineAffiliateSellerLine({
    item,
    attentionRole,
  });
  const showPrimary = !showSecondaryOnly;
  const showSecondary = !compact || showSecondaryOnly;
  // В компактной карточке статус строки не печатается, поэтому отменённую
  // позицию видно только по метке: без неё обе стороны гадали, что именно
  // выпало из заказа.
  const isCancelled = item.status === ORDER_STATUS_CANCELLED;

  if (showSecondaryOnly) {
    // Сами позиции уже видны выше. Название здесь — только подпись к
    // дополнительным сведениям, одно оно было бы повтором списка товаров.
    const hasSecondary =
      loyaltyPoints > 0 ||
      Boolean(deliveredAtText) ||
      Boolean(confirmedAtText) ||
      Boolean(returnedByLabel) ||
      Boolean(affiliateSellerLine);

    if (!hasSecondary) {
      return null;
    }

    return (
      <div className="order-card__item-extras">
        {itemsCount > 1 ? (
          <span className="order-card__item-extras-name">{productName}</span>
        ) : null}
        {loyaltyPoints > 0 ? (
          <span className="order-card__item-loyalty">
            {ORDER_CARD_UI.LOYALTY_POINTS_LINE(loyaltyPoints)}
            {item.quantity > 1
              ? ` · всего ${Math.floor(Number(item.loyaltyPointsReservedTotal) || 0)}`
              : ""}
          </span>
        ) : null}
        {affiliateSellerLine ? (
          <span
            className="order-card__item-affiliate"
            aria-label={ORDER_CARD_UI.AFFILIATE_LINE_ARIA}
          >
            {affiliateSellerLine}
          </span>
        ) : null}
        {deliveredAtText ? (
          <span className="order-card__item-timestamp">
            {ORDER_CARD_UI.ITEM_DELIVERED_AT_LABEL}: {deliveredAtText}
          </span>
        ) : null}
        {confirmedAtText ? (
          <span className="order-card__item-timestamp">
            {ORDER_CARD_UI.ITEM_CONFIRMED_AT_LABEL}: {confirmedAtText}
          </span>
        ) : null}
        {returnedByLabel ? (
          <span className="order-card__item-timestamp">
            {ORDER_CARD_UI.ITEM_RETURNED_AT_LABEL}: {returnedByLabel}
          </span>
        ) : null}
      </div>
    );
  }

  const hasItemActions =
    (canCancelItem && onCancelItem) || (canMarkReturned && onMarkReturned);

  return (
    <li
      className={
        isCancelled ? "order-card__item order-card__item_cancelled" : "order-card__item"
      }
      role="listitem"
    >
      <OrderCardLineItemThumb
        item={item}
        productName={productName}
        onProductClick={onProductClick}
      />
      <div className="order-card__item-body">
        {showPrimary ? (
          <div className="order-card__item-main">
            <div className="order-card__item-title-row">
              {isOrderLineItemProductClickable(item) ? (
                <button
                  type="button"
                  className="order-card__item-name-button"
                  onClick={() => onProductClick?.(item)}
                >
                  {productName}
                </button>
              ) : (
                <span className="order-card__item-name">{productName}</span>
              )}
              {isCancelled ? (
                <span className="order-card__item-cancelled-badge">
                  {ORDER_CARD_UI.ITEM_CANCELLED_BADGE}
                </span>
              ) : null}
              {!compact ? (
                <>
                  <span className="order-card__item-quantity">×{item.quantity}</span>
                  <span className="order-card__item-price">{unitPriceText}</span>
                </>
              ) : null}
            </div>
            {compact ? (
              // Сумма под названием; при qty>1 — ещё «N × цена/шт».
              <span className="order-card__item-price-block">
                <span className="order-card__item-price">{lineTotalText}</span>
                {quantity > 1 ? (
                  <span className="order-card__item-price-unit">
                    {ORDER_CARD_UI.ITEM_QUANTITY_UNIT_PRICE(quantity, unitPriceText)}
                  </span>
                ) : null}
              </span>
            ) : null}
          </div>
        ) : null}
        {showSecondary && !compact ? (
          <>
            {loyaltyPoints > 0 ? (
              <span className="order-card__item-loyalty">
                {ORDER_CARD_UI.LOYALTY_POINTS_LINE(loyaltyPoints)}
                {item.quantity > 1
                  ? ` · всего ${Math.floor(Number(item.loyaltyPointsReservedTotal) || 0)}`
                  : ""}
              </span>
            ) : null}
            {affiliateSellerLine ? (
              <span
                className="order-card__item-affiliate"
                aria-label={ORDER_CARD_UI.AFFILIATE_LINE_ARIA}
              >
                {affiliateSellerLine}
              </span>
            ) : null}
            {deliveredAtText ? (
              <span className="order-card__item-timestamp">
                {ORDER_CARD_UI.ITEM_DELIVERED_AT_LABEL}: {deliveredAtText}
              </span>
            ) : null}
            {confirmedAtText ? (
              <span className="order-card__item-timestamp">
                {ORDER_CARD_UI.ITEM_CONFIRMED_AT_LABEL}: {confirmedAtText}
              </span>
            ) : null}
          </>
        ) : null}
        {compact && affiliateSellerLine ? (
          <span
            className="order-card__item-affiliate"
            aria-label={ORDER_CARD_UI.AFFILIATE_LINE_ARIA}
          >
            {affiliateSellerLine}
          </span>
        ) : null}
      </div>
      {hasItemActions || actionError ? (
        <div className="order-card__item-actions-row">
          {canCancelItem && onCancelItem ? (
            <ConfirmButton
              className="order-card__item-action-button order-card__item-action-button_cancel"
              label={ORDER_CARD_UI.ACTION_CANCEL}
              pendingLabel={ORDER_CARD_UI.ACTION_PENDING}
              isPending={isActionPending}
              question={ORDER_CARD_UI.ITEM_CANCEL_CONFIRM}
              onConfirm={() => onCancelItem({ orderId, itemIndex })}
              disabled={isActionPending}
              variant="popover"
            />
          ) : null}
          {canMarkReturned && onMarkReturned ? (
            <ConfirmButton
              className="order-card__item-action-button order-card__item-action-button_cancel"
              label={
                attentionRole === "seller"
                  ? ORDER_CARD_UI.ACTION_RETURN
                  : ORDER_CARD_UI.ACTION_REFUSE
              }
              pendingLabel={ORDER_CARD_UI.ACTION_PENDING}
              isPending={isActionPending}
              question={
                attentionRole === "seller"
                  ? ORDER_CARD_UI.ACTION_RETURN_CONFIRM
                  : ORDER_CARD_UI.ACTION_REFUSE_CONFIRM
              }
              onConfirm={() => onMarkReturned({ orderId, itemIndex })}
              disabled={isActionPending}
              variant="popover"
            />
          ) : null}
          {actionError ? (
            <span className="order-card__item-action-error" role="alert">
              {actionError}
            </span>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

/**
 * @param {{
 *   order: import('../model/types.js').Order;
 *   showBuyer?: boolean;
 *   showSeller?: boolean;
 *   statusSlot?: import('react').ReactNode;
 *   onProductClick?: (item: import('../model/types.js').OrderLineItem) => void;
 *   onMarkShipped?: (ctx: { orderId: string; itemIndex: number }) => void | Promise<void>;
 *   onMarkDelivered?: (ctx: { orderId: string; itemIndex: number }) => void | Promise<void>;
 *   onMarkReturned?: (ctx: { orderId: string; itemIndex: number }) => void | Promise<void>;
 *   onCancelItem?: (ctx: { orderId: string; itemIndex: number }) => void | Promise<void>;
 *   onCancelOrder?: (ctx: { orderId: string; sellerId: string }) => void | Promise<void>;
 *   onConfirmDelivered?: (ctx: { orderId: string; itemIndex: number }) => void | Promise<void>;
 *   pendingActionKey?: string | null;
 *   itemActionErrors?: Record<string, string>;
 *   onBuyerNameClick?: (userId: string) => void;
 *   onSellerNameClick?: (userId: string) => void;
 *   compact?: boolean;
 *   collapsible?: boolean;
 *   expanded?: boolean;
 *   onExpandedChange?: (expanded: boolean) => void;
 *   attentionRole?: "buyer" | "seller";
 *   renderShipmentExtra?: (ctx: { order: import('../model/types.js').Order; shipment: Record<string, any> | null }) => import('react').ReactNode;
 * }} props
 */
export function OrderCard({
  order,
  showBuyer = false,
  showSeller = false,
  compact = false,
  statusSlot = null,
  onProductClick,
  onMarkShipped,
  onMarkDelivered,
  onMarkReturned,
  onCancelItem,
  onCancelOrder,
  onConfirmDelivered,
  onAdvanceShipment,
  onIssueHandoverCode,
  onReplaceCourier,
  onConfirmPayment,
  onOpenDispute,
  onCourierNameClick,
  onRaiseDeliveryFee,
  onPayOrder,
  isPayOrderPending = false,
  issuedHandoverCode = "",
  pendingActionKey = null,
  itemActionErrors = {},
  onBuyerNameClick,
  onSellerNameClick,
  collapsible = false,
  expanded = true,
  onExpandedChange,
  attentionRole = "buyer",
  renderShipmentExtra,
}) {
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const isInstallmentOrder = Boolean(order.installmentContractId);
  const isAuctionOrder = Boolean(order.priceOfferId);
  const isExpanded = !collapsible || expanded;
  const needsAttention =
    attentionRole === "seller"
      ? orderNeedsSellerAttention(order)
      : orderNeedsBuyerAttention(order);
  const collapsedPreview =
    attentionRole === "seller"
      ? resolveSellerOrderCollapsedPreview(order)
      : resolveOrderCollapsedPreview(order);

  const toggleExpanded = () => {
    onExpandedChange?.(!expanded);
  };

  // Отправление ищем по продавцу позиций, а не по «единственному в массиве»:
  // в смешанном заказе блок покупателя несёт все отправления сразу, и
  // shipments[0] мог оказаться чужим — тогда покупатель не видел ни своего
  // кода вручения, ни реквизитов для перевода.
  const cardSellerId = order.items?.length
    ? resolveOrderLineSellerId(order.items[0])
    : "";
  const shipmentOwn =
    (order.shipments ?? []).find(
      (row) => row?.sellerId != null && String(row.sellerId) === cardSellerId,
    ) ?? null;

  // Везёт ли этот товар сам продавец. Способ берём с отправления, а на
  // заказах до отправлений — с общего поля заказа.
  const shipmentMethod = shipmentOwn?.fulfillmentMethod ?? order.fulfillmentMethod;
  const shipmentCarrier = resolveProductDeliveryCarrier({
    productDeliveryCarrier: shipmentOwn?.deliveryCarrier,
    productCourierDeliveryEnabled: shipmentOwn?.courierDelivery === true,
    productDeliveryEnabled: shipmentMethod === "delivery",
  });
  // Откуда курьер заберёт заказ — снимок с позиции: продавец должен видеть
  // адрес до вызова, иначе ошибку в точке отправления замечают только по
  // приезду курьера не туда.
  const shipmentPickupAddress = String(
    (order.items ?? []).find(
      (item) =>
        resolveOrderLineSellerId(item) === String(shipmentOwn?.sellerId ?? "") &&
        String(item?.pickupAddressAtOrder ?? "").trim(),
    )?.pickupAddressAtOrder ?? "",
  ).trim();
  const loboPickup =
    attentionRole === "seller" &&
    shipmentOwn?.deliveryCarrier === PRODUCT_DELIVERY_CARRIER_LOBO &&
    shipmentPickupAddress
      ? {
          address: shipmentPickupAddress,
          // Точку отправления меняют до вызова курьера — потом поздно.
          canChange: !shipmentOwn?.shippingExternalId,
        }
      : null;

  // СДЭК, Яндекс и «Экспресс»: «Отгружен» и «Доставлен» ставит опрос статусов службы, не продавец.
  const cdekTracksThisShipment = isOrderShipmentTrackedByCarrier({
    fulfillment: shipmentMethod,
    deliveryCarrier: shipmentOwn?.deliveryCarrier,
  });
  const sellerDeliversThisShipment =
    shipmentMethod === "delivery" &&
    shipmentCarrier === PRODUCT_DELIVERY_CARRIER_SELLER &&
    !cdekTracksThisShipment;

  const shipmentStatusNow = buildOrderStatusFromItems(order.items);
  // Заказ оформлен с предоплатой, а деньги не пришли: продавцу не показываем
  // кнопки сборки, покупателю — кнопку оплаты, но только после подтверждения.
  // Отменённый заказ платить не нужно: без этой проверки у него висели
  // «Ожидает оплаты» и «Оплатить» — отметки об оплате у него так и нет.
  const awaitingPrepayment =
    order.paymentMethod === "cardPrepaid" &&
    !order.prepaidPaidAt &&
    shipmentStatusNow !== ORDER_STATUS_CANCELLED;
  // Оплата открывается после подтверждения продавцом: сначала он проверяет,
  // что товар есть, и только потом покупатель платит.
  const acceptedBySeller = shipmentStatusNow !== "pending";
  const awaitingSellerAccept = awaitingPrepayment && !acceptedBySeller;
  // Та же формула, что и счёт на сервере: на кнопке ровно то, что спишут.
  const prepaymentAmountRub = resolveOrderPrepaymentAmountRub(order);
  // Срок оплаты ставит сервер при подтверждении — после него заказ отменится.
  const prepaymentDueText = formatPrepaymentDue(order.prepaymentDueAt);
  const awaitingPaymentAfterAccept = awaitingPrepayment && acceptedBySeller;

  const lineItemProps = {
    orderId: order._id,
    compact,
    itemsCount: order.items.length,
    onProductClick,
    // Ступени отправления — над способом получения; у позиции остаются отмена/возврат.
    onMarkReturned,
    onCancelItem,
    buyerUserId: order.userBuyerId?._id ?? order.userBuyerId,
    pendingActionKey,
    itemActionErrors,
    attentionRole,
    carrierTracksShipment: cdekTracksThisShipment,
  };

  // Свод считаем по позициям, а не берём `order.totalAmount`: после отмены
  // строки сохранённая при оформлении сумма показывала бы старый чек.
  const itemsSummary = summarizeOrderItems(order.items);

  // Продавцу в «Мои продажи» приходят только его позиции, поэтому их свод и
  // есть статус его отправления. Способ получения берём с самого отправления,
  // а на заказах до отправлений — с общего поля.
  const shipmentFulfillment = shipmentOwn?.fulfillmentMethod ?? order.fulfillmentMethod;
  const shipmentAdvanceCandidate =
    attentionRole === "seller" && onAdvanceShipment
      ? resolveShipmentAdvanceAction(shipmentStatusNow, shipmentFulfillment)
      : null;
  // Подтвердить заказ продавец может и до оплаты — это его «товар есть».
  // Всё, что дальше по лестнице, сервер всё равно отклонит, поэтому и кнопку
  // не показываем: мёртвая кнопка хуже, чем её отсутствие.
  const shipmentAdvance =
    shipmentAdvanceCandidate &&
    awaitingPrepayment &&
    shipmentAdvanceCandidate.nextStatus !== "accepted"
      ? null
      : shipmentAdvanceCandidate;
  // Самовывоз: после «Готов к выдаче» продавец жмёт здесь же справа —
  // рядом со способом получения, а не у строки товара.
  const pickupHandOverIndexes =
    attentionRole === "seller" &&
    shipmentFulfillment !== "delivery" &&
    !awaitingPrepayment &&
    onMarkDelivered
      ? order.items
          .map((item, index) => ({
            itemIndex: typeof item.itemIndex === "number" ? item.itemIndex : index,
            status: item.status,
          }))
          .filter((row) => row.status === ORDER_STATUS_READY_FOR_PICKUP)
          .map((row) => row.itemIndex)
      : [];
  const canHandPickupToBuyer = pickupHandOverIndexes.length > 0;
  const isHandPickupPending = pickupHandOverIndexes.some(
    (itemIndex) => pendingActionKey === `${order._id}:${itemIndex}`,
  );
  const handleHandPickupToBuyer = async () => {
    for (const itemIndex of pickupHandOverIndexes) {
      await onMarkDelivered?.({ orderId: order._id, itemIndex });
    }
  };
  // Доставка продавцом: «Отгрузить» справа в верхнем ряду — на
  // «Готов к отгрузке», целиком по отправлению, не у каждой позиции.
  const shipItemIndexes =
    attentionRole === "seller" &&
    sellerDeliversThisShipment &&
    !awaitingPrepayment &&
    onMarkShipped
      ? order.items
          .map((item, index) => ({
            itemIndex: typeof item.itemIndex === "number" ? item.itemIndex : index,
            status: item.status,
          }))
          .filter((row) => row.status === ORDER_STATUS_READY_TO_SHIP)
          .map((row) => row.itemIndex)
      : [];
  const canShipSellerDelivery = shipItemIndexes.length > 0;
  const isShipPending = shipItemIndexes.some(
    (itemIndex) => pendingActionKey === `${order._id}:${itemIndex}`,
  );
  const handleShipSellerDelivery = async () => {
    for (const itemIndex of shipItemIndexes) {
      await onMarkShipped?.({ orderId: order._id, itemIndex });
    }
  };
  // Доставка продавцом: «Доставлен» после «Отгружен» — тоже в верхнем ряду.
  const deliverItemIndexes =
    attentionRole === "seller" &&
    sellerDeliversThisShipment &&
    !awaitingPrepayment &&
    onMarkDelivered
      ? order.items
          .map((item, index) => ({
            itemIndex: typeof item.itemIndex === "number" ? item.itemIndex : index,
            status: item.status,
          }))
          .filter((row) => row.status === ORDER_STATUS_SHIPPED)
          .map((row) => row.itemIndex)
      : [];
  const canMarkSellerDelivered = deliverItemIndexes.length > 0;
  const isDeliverPending = deliverItemIndexes.some(
    (itemIndex) => pendingActionKey === `${order._id}:${itemIndex}`,
  );
  const handleMarkSellerDelivered = async () => {
    for (const itemIndex of deliverItemIndexes) {
      await onMarkDelivered?.({ orderId: order._id, itemIndex });
    }
  };
  // Покупатель подтверждает получение — справа в верхнем ряду.
  // Курьеры Gitorg: закрытие только кодом у курьера, кнопка здесь обходила бы оплату.
  const confirmItemIndexes =
    attentionRole === "buyer" &&
    onConfirmDelivered &&
    shipmentOwn?.courierDelivery !== true
      ? order.items
          .map((item, index) => ({
            itemIndex: typeof item.itemIndex === "number" ? item.itemIndex : index,
            status: item.status,
          }))
          .filter((row) => row.status === ORDER_STATUS_DELIVERED)
          .map((row) => row.itemIndex)
      : [];
  const canConfirmShipment = confirmItemIndexes.length > 0;
  const isConfirmPending = confirmItemIndexes.some(
    (itemIndex) => pendingActionKey === `${order._id}:${itemIndex}`,
  );
  const handleConfirmShipment = async () => {
    for (const itemIndex of confirmItemIndexes) {
      await onConfirmDelivered?.({ orderId: order._id, itemIndex });
    }
  };
  // Продавец выдаёт код, когда курьер уже приехал за заказом. Покупателю его
  // код сервер отдаёт только на «Доставлен» — раньше он не нужен, а лишний
  // повод показать код это лишний повод его слить.
  const canIssueCode =
    attentionRole === "seller" &&
    Boolean(onIssueHandoverCode) &&
    buildOrderStatusFromItems(order.items) === "courier_assigned";
  const buyerDeliveryCode =
    attentionRole === "buyer" ? (shipmentOwn?.deliveryCode ?? "") : "";
  // Сменить курьера можно только до передачи товара: дальше он уже в машине,
  // и это возврат, а не смена.
  // Продавец подтверждает перевод, когда курьер уже привёз заказ.
  // Только курьерское отправление: при доставке продавцом рукопожатия нет,
  // а API отвечает 409 «продавец везёт сам» — кнопка выглядела мёртвой.
  const canConfirmPayment =
    attentionRole === "seller" &&
    Boolean(onConfirmPayment) &&
    order.paymentMethod === "cardOnDelivery" &&
    shipmentOwn?.courierDelivery === true &&
    !shipmentOwn?.paymentConfirmedAt &&
    (shipmentStatusNow === "in_delivery" || shipmentStatusNow === "delivered");
  const paymentConfirmed = Boolean(shipmentOwn?.paymentConfirmedAt);
  const payToRequisites =
    attentionRole === "buyer" ? (shipmentOwn?.sellerPayoutRequisites ?? "") : "";
  // Только курьер + «картой при получении»: иначе при доставке продавцом /
  // наличке всплывал чужой блок «Перевести продавцу» (ещё и с кодом carrier).
  const showBuyerPayToSeller =
    attentionRole === "buyer" &&
    order.paymentMethod === "cardOnDelivery" &&
    shipmentOwn?.courierDelivery === true &&
    Boolean(String(payToRequisites).trim()) &&
    !paymentConfirmed;
  const showBuyerPaymentReceived =
    attentionRole === "buyer" &&
    order.paymentMethod === "cardOnDelivery" &&
    shipmentOwn?.courierDelivery === true &&
    paymentConfirmed;
  const canReplaceCourier =
    Boolean(onReplaceCourier) &&
    buildOrderStatusFromItems(order.items) === "courier_assigned";
  // Товар уже уехал, а курьер молчит. До передачи спора нет: там курьера
  // просто меняют кнопкой выше.
  const canOpenDispute =
    Boolean(onOpenDispute) &&
    (shipmentStatusNow === "courier_holding" || shipmentStatusNow === "in_delivery");
  // Закрытый спор больше не спор: иначе строка про модератора висела бы на
  // заказе вечно.
  // Сумму поднимает покупатель — он за неё и платит, — и только пока никто
  // не взялся везти: после назначения курьера уговор уже состоялся.
  const deliveryFeeRub = Number(shipmentOwn?.deliveryFeeRub) || 0;
  // Тариф продавца: отдельная сумма и отдельная строка — её платят
  // продавцу, а не курьеру, и поднимать её покупатель не может.
  const sellerDeliveryFeeRub = Number(shipmentOwn?.sellerDeliveryFeeRub) || 0;
  // Покупатель платит и за товары, и за доставку (продавцу или курьеру), а в
  // `totalAmount` доставка не входит — складываем сами. Все позиции
  // отменены — отправления нет, и доставку не показываем.
  const courierDeliveryFeeRub =
    shipmentOwn?.courierDelivery === true ? deliveryFeeRub : 0;
  const hasBillableItems = itemsSummary.totalAmount > 0 || itemsSummary.pointsTotal > 0;
  const orderDeliveryRub = hasBillableItems
    ? sellerDeliveryFeeRub + courierDeliveryFeeRub
    : 0;
  const orderTotalWithDeliveryRub = itemsSummary.totalAmount + orderDeliveryRub;
  // Заказ за баллы: товар — баллами, доставка (если есть) — рублями отдельно.
  const orderTotalText =
    itemsSummary.pointsTotal > 0
      ? orderDeliveryRub > 0
        ? `${formatLoyaltyPointsAmount(itemsSummary.pointsTotal)} + ${formatPriceRub(orderDeliveryRub)}`
        : formatLoyaltyPointsAmount(itemsSummary.pointsTotal)
      : formatPriceRub(orderTotalWithDeliveryRub);
  const awaitingGitorgCourier = isAwaitingGitorgCourier({
    status: shipmentStatusNow,
    shipment: shipmentOwn,
  });
  const canRaiseFee =
    attentionRole === "buyer" &&
    Boolean(onRaiseDeliveryFee) &&
    shipmentOwn?.courierDelivery === true &&
    !shipmentOwn?.courierId &&
    // Ступени, на которых заказ ещё ищет курьера.
    (shipmentStatusNow === "pending" ||
      shipmentStatusNow === "accepted" ||
      shipmentStatusNow === "assembling" ||
      shipmentStatusNow === "ready_to_ship");
  const disputeOpened =
    Boolean(shipmentOwn?.disputeOpenedAt) && !shipmentOwn?.disputeResolvedAt;
  const shipmentActionKey = `${order._id}:shipment`;
  const isShipmentActionPending = pendingActionKey === shipmentActionKey;
  const shipmentActionError = itemActionErrors[shipmentActionKey] ?? "";
  // Одна кнопка на весь заказ: раньше отменять приходилось построчно, и
  // отмена «заказа» из нескольких позиций требовала нескольких кликов.
  const canCancelOrder =
    Boolean(onCancelOrder) &&
    canCancelOrderShipment({ sellerId: cardSellerId, items: order.items });

  const expandedBody = (
    <>
      {compact ? null : (
        <>
          <OrderCardMeta
            order={order}
            showBuyer={showBuyer}
            showSeller={showSeller}
            onBuyerNameClick={onBuyerNameClick}
            onSellerNameClick={onSellerNameClick}
            isInstallmentOrder={isInstallmentOrder}
            loboPickup={loboPickup}
          />
          {showBuyer && order.buyerPassportShare ? (
            <BuyerPassportSharePanel share={order.buyerPassportShare} />
          ) : null}
        </>
      )}

      {/* Отменить слева / принять справа — над способом получения. */}
      <div className="order-card__shipment-block">
        {canCancelOrder ||
        canShipSellerDelivery ||
        canMarkSellerDelivered ||
        shipmentAdvance ||
        canHandPickupToBuyer ||
        canConfirmShipment ? (
          <div className="order-card__shipment-primary-actions">
            {canCancelOrder ? (
              <ConfirmButton
                className="order-card__item-action-button order-card__item-action-button_cancel"
                label={ORDER_CARD_UI.ACTION_CANCEL_ORDER}
                pendingLabel={ORDER_CARD_UI.ACTION_PENDING}
                isPending={isShipmentActionPending}
                question={
                  attentionRole === "buyer"
                    ? ORDER_CARD_UI.BUYER_CANCEL_CONFIRM
                    : ORDER_CARD_UI.CANCEL_CONFIRM
                }
                onConfirm={() =>
                  onCancelOrder({ orderId: order._id, sellerId: cardSellerId })
                }
                disabled={isShipmentActionPending}
                variant="popover"
              />
            ) : null}
            {(canShipSellerDelivery || canMarkSellerDelivered) && (
              <div className="order-card__shipment-actions">
                {canShipSellerDelivery ? (
                  <button
                    type="button"
                    className="order-card__item-action-button"
                    onClick={() => {
                      void handleShipSellerDelivery();
                    }}
                    disabled={isShipPending || isShipmentActionPending}
                  >
                    {isShipPending
                      ? ORDER_CARD_UI.ACTION_PENDING
                      : ORDER_CARD_UI.ACTION_SHIPPED}
                  </button>
                ) : null}
                {canMarkSellerDelivered ? (
                  <button
                    type="button"
                    className="order-card__item-action-button"
                    onClick={() => {
                      void handleMarkSellerDelivered();
                    }}
                    disabled={isDeliverPending || isShipmentActionPending}
                  >
                    {isDeliverPending
                      ? ORDER_CARD_UI.ACTION_PENDING
                      : ORDER_CARD_UI.ACTION_DELIVERED}
                  </button>
                ) : null}
              </div>
            )}
            {shipmentAdvance ? (
              <button
                type="button"
                className="order-card__item-action-button"
                onClick={() =>
                  onAdvanceShipment({
                    orderId: order._id,
                    nextStatus: shipmentAdvance.nextStatus,
                  })
                }
                disabled={isShipmentActionPending}
              >
                {isShipmentActionPending
                  ? ORDER_CARD_UI.ACTION_PENDING
                  : shipmentAdvance.label}
              </button>
            ) : null}
            {canHandPickupToBuyer ? (
              <button
                type="button"
                className="order-card__item-action-button"
                onClick={() => {
                  void handleHandPickupToBuyer();
                }}
                disabled={isHandPickupPending || isShipmentActionPending}
              >
                {isHandPickupPending
                  ? ORDER_CARD_UI.ACTION_PENDING
                  : ORDER_CARD_UI.ACTION_HANDED_TO_BUYER}
              </button>
            ) : null}
            {canConfirmShipment ? (
              <button
                type="button"
                className="order-card__item-action-button"
                onClick={() => {
                  void handleConfirmShipment();
                }}
                disabled={isConfirmPending || isShipmentActionPending}
              >
                {isConfirmPending
                  ? ORDER_CARD_UI.ACTION_PENDING
                  : ORDER_CARD_UI.ACTION_CONFIRM}
              </button>
            ) : null}
          </div>
        ) : null}
        {/* Сменить слева / выдать код справа — над способом получения.
            Выданный код уезжает над блоком курьера. */}
        {canReplaceCourier || (canIssueCode && !issuedHandoverCode) ? (
          <div className="order-card__shipment-primary-actions">
            {canReplaceCourier ? (
              <ConfirmButton
                className="order-card__item-action-button order-card__item-action-button_cancel"
                label={ORDER_CARD_UI.SHIPMENT_REPLACE_COURIER}
                pendingLabel={ORDER_CARD_UI.ACTION_PENDING}
                isPending={isShipmentActionPending}
                question={ORDER_CARD_UI.SHIPMENT_REPLACE_CONFIRM}
                onConfirm={() => onReplaceCourier({ orderId: order._id })}
                disabled={isShipmentActionPending}
                variant="popover"
              />
            ) : null}
            {canIssueCode && !issuedHandoverCode ? (
              <button
                type="button"
                className="order-card__item-action-button"
                onClick={() => onIssueHandoverCode({ orderId: order._id })}
                disabled={isShipmentActionPending}
              >
                {isShipmentActionPending
                  ? ORDER_CARD_UI.ACTION_PENDING
                  : ORDER_CARD_UI.SHIPMENT_ISSUE_CODE}
              </button>
            ) : null}
          </div>
        ) : null}
        {/* «Оплата получена» — на всю ширину над способом получения. */}
        {canConfirmPayment ? (
          <button
            type="button"
            className="order-card__item-action-button order-card__shipment-payment-action"
            onClick={() => onConfirmPayment({ orderId: order._id })}
            disabled={isShipmentActionPending}
          >
            {isShipmentActionPending
              ? ORDER_CARD_UI.ACTION_PENDING
              : ORDER_CARD_UI.SHIPMENT_PAYMENT_CONFIRM}
          </button>
        ) : null}
        {/* Способ показываем всегда: в смешанном заказе покупателю надо видеть,
            какую часть он забирает сам, а какую ему везут. */}
        <div className="order-card__shipment-row">
          <div className="order-card__shipment-method">
            <span className="order-card__shipment-icon" aria-hidden="true">
              {shipmentFulfillment === "delivery" ? (
                <Truck size={18} strokeWidth={2} />
              ) : (
                <Store size={18} strokeWidth={2} />
              )}
            </span>
            <span className="order-card__shipment-method-copy">
              <span className="order-card__shipment-method-caption">
                {ORDER_CARD_UI.SHIPMENT_HEADING}
              </span>
              <span className="order-card__shipment-method-value">
                {shipmentFulfillment === "delivery"
                  ? ORDER_CARD_UI.SHIPMENT_DELIVERY
                  : ORDER_CARD_UI.SHIPMENT_PICKUP}
              </span>
            </span>
          </div>
          <div className="order-card__shipment-actions">
            {disputeOpened ? (
              <span className="order-card__shipment-label">
                {SHIPMENT_DISPUTE_UI.OPENED}
              </span>
            ) : canOpenDispute ? (
              <ConfirmButton
                className="order-card__item-action-button order-card__item-action-button_cancel"
                label={SHIPMENT_DISPUTE_UI.OPEN}
                pendingLabel={ORDER_CARD_UI.ACTION_PENDING}
                isPending={isShipmentActionPending}
                question={SHIPMENT_DISPUTE_UI.OPEN_CONFIRM}
                onConfirm={() => onOpenDispute({ orderId: order._id })}
                disabled={isShipmentActionPending}
                variant="popover"
              />
            ) : null}
            {shipmentActionError ? (
              <span className="order-card__item-action-error" role="alert">
                {shipmentActionError}
              </span>
            ) : null}
          </div>
        </div>
      </div>
      {renderShipmentExtra?.({ order, shipment: shipmentOwn }) ?? null}

      {issuedHandoverCode ? (
        <span className="order-card__handover-code">
          {ORDER_CARD_UI.SHIPMENT_CODE_SHOWN(issuedHandoverCode)}
        </span>
      ) : null}

      {/* Кто приедет: имя, рейтинг и авто. Паспорта курьера тут нет и быть
          не должно — сторонам сделки хватает того, что видно у машины. */}
      {shipmentOwn?.courier ? (
        <div className="order-card__courier">
          <span className="order-card__courier-avatar" aria-hidden="true">
            <AppIcon icon={Bike} size="sm" strokeWidth={2.25} />
          </span>
          <div className="order-card__courier-body">
            <span className="order-card__courier-label">
              {ORDER_CARD_UI.SHIPMENT_COURIER}
            </span>
            <span className="order-card__courier-name">
              {onCourierNameClick && shipmentOwn.courierId ? (
                <button
                  type="button"
                  className="order-card__courier-link"
                  onClick={() => onCourierNameClick(String(shipmentOwn.courierId))}
                >
                  {shipmentOwn.courier.userName}
                </button>
              ) : (
                <strong>{shipmentOwn.courier.userName}</strong>
              )}
              {shipmentOwn.courier.rating != null ? (
                <span className="order-card__courier-rating">
                  {ORDER_CARD_UI.SHIPMENT_COURIER_RATING(shipmentOwn.courier.rating)}
                </span>
              ) : null}
            </span>
            {ORDER_CARD_UI.SHIPMENT_COURIER_CAR(
              shipmentOwn.courier.vehicleMake,
              shipmentOwn.courier.vehicleColor,
              shipmentOwn.courier.vehiclePlate,
            ) ? (
              <span className="order-card__courier-car">
                {ORDER_CARD_UI.SHIPMENT_COURIER_CAR(
                  shipmentOwn.courier.vehicleMake,
                  shipmentOwn.courier.vehicleColor,
                  shipmentOwn.courier.vehiclePlate,
                )}
              </span>
            ) : null}
          </div>
          {/* Телефон есть только у курьера внешней службы: своего курьера
              стороны вызывают внутри заказа, чужому нужно звонить. */}
          {toRuPhoneTelHref(shipmentOwn.courier.phone) ? (
            <a
              className="order-card__courier-phone"
              href={toRuPhoneTelHref(shipmentOwn.courier.phone)}
              aria-label={`${ORDER_CARD_UI.SHIPMENT_COURIER_CALL} ${formatRuPhoneDisplayOrEmpty(shipmentOwn.courier.phone)}`}
            >
              <AppIcon icon={Phone} size="sm" strokeWidth={2.25} />
              <span>{formatRuPhoneDisplayOrEmpty(shipmentOwn.courier.phone)}</span>
            </a>
          ) : null}
        </div>
      ) : null}

      <OrderCardLoboShipment shipment={shipmentOwn} role={attentionRole} />
      <OrderCardCdekShipment shipment={shipmentOwn} role={attentionRole} />

      {awaitingGitorgCourier ? (
        <div className="order-card__awaiting-courier">
          <strong>{ORDER_CARD_UI.AWAITING_COURIER}</strong>
          <span>
            {attentionRole === "seller"
              ? ORDER_CARD_UI.AWAITING_COURIER_SELLER_HINT
              : ORDER_CARD_UI.AWAITING_COURIER_BUYER_HINT}
          </span>
        </div>
      ) : null}

      {sellerDeliveryFeeRub > 0 && orderDeliveryRub > 0 ? (
        <dl className="order-card__delivery-total">
          <div className="order-card__delivery-total-row order-card__delivery-total-row_fee">
            <dt>{ORDER_CARD_UI.SELLER_DELIVERY_FEE_LABEL}</dt>
            <dd>{formatPriceRub(sellerDeliveryFeeRub)}</dd>
          </div>
        </dl>
      ) : null}

      {canRaiseFee ? (
        <div className="order-card__fee">
          <div className="order-card__fee-copy">
            <span className="order-card__fee-label">
              {ORDER_CARD_UI.SHIPMENT_FEE_LABEL}
            </span>
            <span className="order-card__fee-value">
              {formatPriceRub(deliveryFeeRub)}
            </span>
          </div>
          <button
            type="button"
            className="order-card__fee-raise"
            onClick={() =>
              onRaiseDeliveryFee({
                orderId: order._id,
                deliveryFeeRub: Math.max(100, deliveryFeeRub) + 25,
              })
            }
            disabled={isShipmentActionPending}
          >
            {isShipmentActionPending
              ? ORDER_CARD_UI.ACTION_PENDING
              : ORDER_CARD_UI.SHIPMENT_FEE_RAISE}
          </button>
          <span className="order-card__fee-hint">
            {ORDER_CARD_UI.SHIPMENT_FEE_HINT}
          </span>
        </div>
      ) : null}

      {awaitingPrepayment ? (
        <div className="order-card__awaiting-prepayment">
          <strong>
            {awaitingSellerAccept
              ? ORDER_CARD_UI.AWAITING_ACCEPT
              : ORDER_CARD_UI.AWAITING_PREPAYMENT}
          </strong>
          <span>
            {awaitingSellerAccept
              ? attentionRole === "seller"
                ? ORDER_CARD_UI.AWAITING_ACCEPT_SELLER_HINT
                : ORDER_CARD_UI.AWAITING_ACCEPT_BUYER_HINT
              : attentionRole === "seller"
                ? ORDER_CARD_UI.AWAITING_PREPAYMENT_SELLER_HINT
                : ORDER_CARD_UI.AWAITING_PREPAYMENT_BUYER_HINT}
          </span>
          {awaitingPaymentAfterAccept &&
          attentionRole === "buyer" &&
          prepaymentDueText ? (
            <span className="order-card__prepayment-due">
              {ORDER_CARD_UI.PREPAYMENT_DUE(prepaymentDueText)}
            </span>
          ) : null}
          {awaitingPaymentAfterAccept && attentionRole === "buyer" && onPayOrder ? (
            <button
              type="button"
              className="order-card__pay-now"
              onClick={() => onPayOrder({ orderId: order._id })}
              disabled={isPayOrderPending}
            >
              {isPayOrderPending
                ? ORDER_CARD_UI.PAY_NOW_PENDING
                : prepaymentAmountRub > 0
                  ? ORDER_CARD_UI.PAY_NOW_AMOUNT(formatPriceRub(prepaymentAmountRub))
                  : ORDER_CARD_UI.PAY_NOW}
            </button>
          ) : null}
        </div>
      ) : null}

      {showBuyerPaymentReceived ? (
        <div className="order-card__payment-done">
          <strong>{ORDER_CARD_UI.SHIPMENT_PAYMENT_RECEIVED_BY_SELLER}</strong>
          <span>{ORDER_CARD_UI.SHIPMENT_PAYMENT_RECEIVED_HINT}</span>
        </div>
      ) : showBuyerPayToSeller ? (
        <div className="order-card__buyer-code">
          <strong>{ORDER_CARD_UI.SHIPMENT_PAY_TO(payToRequisites)}</strong>
          <span>{ORDER_CARD_UI.SHIPMENT_PAY_TO_HINT}</span>
        </div>
      ) : null}

      {buyerDeliveryCode ? (
        <div className="order-card__buyer-code">
          <strong>{ORDER_CARD_UI.SHIPMENT_BUYER_CODE(buyerDeliveryCode)}</strong>
          <span>{ORDER_CARD_UI.SHIPMENT_BUYER_CODE_HINT}</span>
        </div>
      ) : attentionRole === "buyer" &&
        shipmentOwn?.courierDelivery === true &&
        shipmentStatusNow === ORDER_STATUS_DELIVERED ? (
        <div className="order-card__buyer-code">
          <span>{ORDER_CARD_UI.COURIER_CONFIRM_VIA_CODE_HINT}</span>
        </div>
      ) : null}

      <h3 className="order-card__items-heading">{ORDER_CARD_UI.ITEMS_HEADING}</h3>
      <ul className="order-card__items" role="list">
        {order.items.map((item, index) => (
          <OrderCardLineItem
            key={`${order._id}-${index}`}
            item={item}
            index={index}
            {...lineItemProps}
          />
        ))}
      </ul>

      {compact ? (
        <div
          className={[
            "order-card__details-fold",
            detailsExpanded ? "order-card__details-fold_open" : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <button
            type="button"
            className="order-card__details-fold-summary"
            aria-expanded={detailsExpanded}
            onClick={() => setDetailsExpanded((value) => !value)}
          >
            {ORDER_CARD_UI.DETAILS_FOLD_SUMMARY}
          </button>
          <div
            className={[
              "order-card__details-fold-panel",
              detailsExpanded ? "order-card__details-fold-panel_open" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <div className="order-card__details-fold-panel-inner">
              <div className="order-card__details-fold-body">
                <OrderCardMeta
                  order={order}
                  showBuyer={showBuyer}
                  showSeller={showSeller}
                  onBuyerNameClick={onBuyerNameClick}
                  onSellerNameClick={onSellerNameClick}
                  isInstallmentOrder={isInstallmentOrder}
                  loboPickup={loboPickup}
                />
                {showBuyer && order.buyerPassportShare ? (
                  <BuyerPassportSharePanel share={order.buyerPassportShare} />
                ) : null}
                {order.items.map((item, index) => (
                  <OrderCardLineItem
                    key={`${order._id}-extras-${index}`}
                    item={item}
                    index={index}
                    showSecondaryOnly
                    {...lineItemProps}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );

  return (
    <article
      className={[
        "order-card",
        compact ? "order-card--compact" : "",
        collapsible ? "order-card--collapsible" : "",
        needsAttention ? "order-card_attention" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <header className="order-card__header">
        <div className="order-card__header-main">
          <div className="order-card__header-badges">
            <span
              className={[
                "order-card__status",
                `order-card__status_${order.status}`,
                awaitingGitorgCourier ? "order-card__status_awaiting-courier" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              {resolveOrderStatusLabelRu(order.status, attentionRole, {
                awaitingGitorgCourier,
              })}
            </span>
            {formatOrderNumber(order._id) ? (
              <span
                className="order-card__order-number"
                title={ORDER_CARD_UI.ORDER_NUMBER_LABEL}
              >
                {ORDER_CARD_UI.ORDER_NUMBER(formatOrderNumber(order._id))}
              </span>
            ) : null}
            {isAuctionOrder ? (
              <span className="order-card__auction-badge">
                {PRODUCT_CARD_UI.AUCTION_BADGE}
              </span>
            ) : null}
            {isInstallmentOrder ? (
              <span className="order-card__installment-badge">
                {INSTALLMENT_UI.BADGE}
              </span>
            ) : null}
          </div>
          {collapsible ? (
            <button
              type="button"
              className="order-card__chevron-button"
              aria-label={MY_ORDERS_PAGE_UI.EXPAND_TOGGLE(isExpanded)}
              aria-expanded={isExpanded}
              onClick={toggleExpanded}
            >
              <span
                className={[
                  "order-card__chevron",
                  isExpanded ? "order-card__chevron_expanded" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-hidden="true"
              >
                ▸
              </span>
            </button>
          ) : null}
        </div>
        <div className="order-card__header-totals">
          {compact && itemsSummary.quantity > 0 ? (
            <span className="order-card__quantity">×{itemsSummary.quantity}</span>
          ) : null}
          <span className="order-card__total-block">
            <span className="order-card__total">{orderTotalText}</span>
            {orderDeliveryRub > 0 ? (
              <span className="order-card__total-note">
                {ORDER_CARD_UI.TOTAL_WITH_DELIVERY_NOTE}
              </span>
            ) : null}
          </span>
        </div>
      </header>

      {collapsible ? (
        <div className="order-card__collapsible-region">
          {collapsedPreview ? (
            <div
              className={[
                "order-card__fold",
                !isExpanded ? "order-card__fold_open" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              aria-hidden={isExpanded}
              inert={isExpanded ? true : undefined}
            >
              <div className="order-card__fold-inner">
                <p className="order-card__collapsed-preview">{collapsedPreview}</p>
              </div>
            </div>
          ) : null}
          <div
            className={["order-card__fold", isExpanded ? "order-card__fold_open" : ""]
              .filter(Boolean)
              .join(" ")}
            aria-hidden={!isExpanded}
            inert={!isExpanded ? true : undefined}
          >
            <div className="order-card__fold-inner order-card__fold-inner_body">
              {expandedBody}
            </div>
          </div>
        </div>
      ) : (
        expandedBody
      )}

      {statusSlot ? <footer className="order-card__footer">{statusSlot}</footer> : null}
    </article>
  );
}
