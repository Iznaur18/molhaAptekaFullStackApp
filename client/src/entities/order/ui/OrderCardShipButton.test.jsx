import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ORDER_CARD_UI } from "../../../shared/config/appUiCopy.js";
import { renderWithProviders } from "../../../test/renderWithProviders.jsx";

const { OrderCard } = await import("./OrderCard.jsx");

const SELLER = "aaaaaaaaaaaaaaaaaaaaaaaa";

/**
 * Заказ продавца на ступени «Готов к отгрузке» — там живёт кнопка отгрузки.
 *
 * @param {{ method: string; carrier?: string; courierDelivery?: boolean }} shipment
 */
const makeOrder = ({
  method,
  carrier = "",
  courierDelivery = false,
  status = "ready_to_ship",
}) => ({
  _id: "order-1",
  status,
  createdAt: new Date().toISOString(),
  totalAmount: 1000,
  fulfillmentMethod: method,
  paymentMethod: "cardOnDelivery",
  userBuyerId: { _id: "buyer-1", userName: "Покупатель" },
  items: [
    {
      sellerIdAtOrder: SELLER,
      status,
      quantity: 1,
      unitPriceAtOrder: 1000,
      productNameAtOrder: "Товар",
      productId: { _id: "p1", productName: "Товар" },
      itemIndex: 0,
    },
  ],
  shipments: [
    {
      sellerId: SELLER,
      fulfillmentMethod: method,
      courierDelivery,
      deliveryCarrier: carrier,
    },
  ],
});

/** @param {any} order */
const renderCard = (order) =>
  renderWithProviders(
    <OrderCard
      order={order}
      attentionRole="seller"
      onMarkShipped={vi.fn()}
      onMarkDelivered={vi.fn()}
      onCancelItem={vi.fn()}
    />,
  );

const shipButton = () =>
  screen.queryByRole("button", { name: ORDER_CARD_UI.ACTION_SHIPPED });

describe("кнопка «Отгрузить»", () => {
  it("есть, когда продавец везёт сам", () => {
    renderCard(makeOrder({ method: "delivery", carrier: "seller" }));

    expect(shipButton()).not.toBeNull();
  });

  it("нет при самовывозе: покупатель придёт на точку", () => {
    renderCard(makeOrder({ method: "pickup" }));

    expect(shipButton()).toBeNull();
  });

  it("нет на курьерском отправлении: отгружает курьер", () => {
    renderCard(
      makeOrder({
        method: "delivery",
        carrier: "gitorg_courier",
        courierDelivery: true,
      }),
    );

    expect(shipButton()).toBeNull();
  });

  it("нет, когда везёт внешняя служба", () => {
    renderCard(makeOrder({ method: "delivery", carrier: "lobo" }));

    expect(shipButton()).toBeNull();
  });

  it("на старом заказе без перевозчика доставка считается продавцовой", () => {
    // Отправления до появления поля: доставка есть, службы нет.
    renderCard(makeOrder({ method: "delivery" }));

    expect(shipButton()).not.toBeNull();
  });

  it("на самовывозе «Выдал покупателю» справа от отмены в primary-actions", () => {
    const { container } = renderCard(
      makeOrder({ method: "pickup", status: "ready_for_pickup" }),
    );

    expect(shipButton()).toBeNull();
    const primary = container.querySelector(".order-card__shipment-primary-actions");
    const shipmentRow = container.querySelector(".order-card__shipment-row");
    expect(primary?.textContent ?? "").toContain(ORDER_CARD_UI.ACTION_HANDED_TO_BUYER);
    expect(shipmentRow?.textContent ?? "").not.toContain(
      ORDER_CARD_UI.ACTION_HANDED_TO_BUYER,
    );
  });

  it("у доставки на той же ступени выдачи нет — товар ещё повезут", () => {
    renderCard(
      makeOrder({ method: "delivery", carrier: "seller", status: "ready_to_ship" }),
    );

    expect(
      screen.queryByRole("button", { name: ORDER_CARD_UI.ACTION_HANDED_TO_BUYER }),
    ).toBeNull();
  });

  it("«Оплата получена» только у курьера, не при доставке продавцом", () => {
    const onConfirmPayment = vi.fn();
    renderWithProviders(
      <OrderCard
        order={makeOrder({
          method: "delivery",
          carrier: "seller",
          status: "delivered",
        })}
        attentionRole="seller"
        onConfirmPayment={onConfirmPayment}
        onCancelItem={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole("button", { name: ORDER_CARD_UI.SHIPMENT_PAYMENT_CONFIRM }),
    ).toBeNull();
  });

  it("«Оплата получена» есть на курьерском in_delivery", () => {
    renderWithProviders(
      <OrderCard
        order={makeOrder({
          method: "delivery",
          carrier: "gitorg_courier",
          courierDelivery: true,
          status: "in_delivery",
        })}
        attentionRole="seller"
        onConfirmPayment={vi.fn()}
        onCancelItem={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: ORDER_CARD_UI.SHIPMENT_PAYMENT_CONFIRM }),
    ).toBeTruthy();
  });
  it("«Отгрузить» стоит над способом получения, не у позиции", () => {
    const { container } = renderCard(
      makeOrder({ method: "delivery", carrier: "seller", status: "ready_to_ship" }),
    );

    const primary = container.querySelector(".order-card__shipment-primary-actions");
    const itemRow = container.querySelector(".order-card__item-actions-row");
    expect(
      primary?.querySelector(".order-card__shipment-actions button")?.textContent,
    ).toContain(ORDER_CARD_UI.ACTION_SHIPPED);
    expect(itemRow?.textContent ?? "").not.toContain(ORDER_CARD_UI.ACTION_SHIPPED);
  });

  it("«Доставлен» стоит над способом получения после отгрузки", () => {
    const { container } = renderCard(
      makeOrder({ method: "delivery", carrier: "seller", status: "shipped" }),
    );

    const primary = container.querySelector(".order-card__shipment-primary-actions");
    const itemRow = container.querySelector(".order-card__item-actions-row");
    expect(primary?.textContent ?? "").toContain(ORDER_CARD_UI.ACTION_DELIVERED);
    expect(itemRow?.textContent ?? "").not.toContain(ORDER_CARD_UI.ACTION_DELIVERED);
  });

  it("«Подтвердить» у покупателя в primary-actions над способом получения", () => {
    const { container } = renderWithProviders(
      <OrderCard
        order={makeOrder({
          method: "delivery",
          carrier: "seller",
          status: "delivered",
        })}
        attentionRole="buyer"
        onConfirmDelivered={vi.fn()}
        onCancelItem={vi.fn()}
      />,
    );

    const primary = container.querySelector(".order-card__shipment-primary-actions");
    const shipmentRow = container.querySelector(".order-card__shipment-row");
    const itemRow = container.querySelector(".order-card__item-actions-row");
    expect(primary?.textContent ?? "").toContain(ORDER_CARD_UI.ACTION_CONFIRM);
    expect(shipmentRow?.textContent ?? "").not.toContain(ORDER_CARD_UI.ACTION_CONFIRM);
    expect(itemRow?.textContent ?? "").not.toContain(ORDER_CARD_UI.ACTION_CONFIRM);
  });

  it("на курьере Gitorg «Подтвердить» у покупателя нет", () => {
    renderWithProviders(
      <OrderCard
        order={makeOrder({
          method: "delivery",
          carrier: "gitorg_courier",
          courierDelivery: true,
          status: "delivered",
        })}
        attentionRole="buyer"
        onConfirmDelivered={vi.fn()}
        onCancelItem={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole("button", { name: ORDER_CARD_UI.ACTION_CONFIRM }),
    ).toBeNull();
    expect(screen.getByText(ORDER_CARD_UI.COURIER_CONFIRM_VIA_CODE_HINT)).toBeTruthy();
  });

  it("при поиске курьера Gitorg показывает «Ищем курьера»", () => {
    renderWithProviders(
      <OrderCard
        order={makeOrder({
          method: "delivery",
          carrier: "gitorg_courier",
          courierDelivery: true,
          status: "ready_to_ship",
        })}
        attentionRole="buyer"
        onCancelItem={vi.fn()}
      />,
    );

    expect(
      screen.getAllByText(ORDER_CARD_UI.AWAITING_COURIER).length,
    ).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(ORDER_CARD_UI.AWAITING_COURIER_BUYER_HINT)).toBeTruthy();
  });

  it("продавцу при поиске курьера — свой текст", () => {
    renderWithProviders(
      <OrderCard
        order={makeOrder({
          method: "delivery",
          carrier: "gitorg_courier",
          courierDelivery: true,
          status: "ready_to_ship",
        })}
        attentionRole="seller"
        onCancelItem={vi.fn()}
      />,
    );

    expect(screen.getByText(ORDER_CARD_UI.AWAITING_COURIER_SELLER_HINT)).toBeTruthy();
  });
});

describe("«Отгрузить» — последняя ступень, а не ярлык", () => {
  it("нет на «Принят»: сначала сборка", () => {
    renderCard(
      makeOrder({ method: "delivery", carrier: "seller", status: "accepted" }),
    );

    expect(shipButton()).toBeNull();
  });

  it("нет на «Собирается»: товар ещё собирают", () => {
    renderCard(
      makeOrder({ method: "delivery", carrier: "seller", status: "assembling" }),
    );

    expect(shipButton()).toBeNull();
  });

  it("появляется на «Готов к отгрузке»", () => {
    renderCard(
      makeOrder({ method: "delivery", carrier: "seller", status: "ready_to_ship" }),
    );

    expect(shipButton()).not.toBeNull();
  });

  it("на ранних ступенях остаётся одно действие вперёд — ступень сборки", () => {
    renderCard(
      makeOrder({ method: "delivery", carrier: "seller", status: "accepted" }),
    );

    // Ради этого всё и затевалось: два «вперёд» рядом сбивали продавца.
    expect(shipButton()).toBeNull();
    expect(
      screen.queryByRole("button", { name: ORDER_CARD_UI.ACTION_CANCEL }),
    ).not.toBeNull();
  });
});

describe("отправление Яндекс Доставкой", () => {
  it("ни «Отгрузить», ни «Доставлен»: ступени ставит Яндекс", () => {
    renderCard(makeOrder({ method: "delivery", carrier: "yandex_delivery" }));
    expect(shipButton()).toBeNull();
  });
});

describe("отправление СДЭК", () => {
  it("«Отгрузить» нет: ступень ставит статус СДЭК", () => {
    renderCard(makeOrder({ method: "delivery", carrier: "cdek" }));

    expect(shipButton()).toBeNull();
  });

  it("«Доставлен» нет: вручение подтверждает СДЭК", () => {
    renderCard(makeOrder({ method: "delivery", carrier: "cdek", status: "shipped" }));

    expect(
      screen.queryByRole("button", { name: ORDER_CARD_UI.ACTION_DELIVERED }),
    ).toBeNull();
  });
});

describe("«Отказаться» / «Вернулся» у посылки в пути", () => {
  /** @param {"buyer" | "seller"} role @param {string} carrier */
  const renderShipped = (role, carrier) =>
    renderWithProviders(
      <OrderCard
        order={makeOrder({ method: "delivery", carrier, status: "shipped" })}
        attentionRole={role}
        onMarkReturned={vi.fn()}
      />,
    );

  it("своя доставка — кнопки есть", () => {
    renderShipped("buyer", "seller");
    expect(
      screen.queryByRole("button", { name: ORDER_CARD_UI.ACTION_REFUSE }),
    ).not.toBeNull();
  });

  it("СДЭК — возврат ставит сама служба, кнопок нет", () => {
    renderShipped("buyer", "cdek");
    expect(
      screen.queryByRole("button", { name: ORDER_CARD_UI.ACTION_REFUSE }),
    ).toBeNull();
  });

  it("Яндекс у продавца — «Вернулся» тоже нет", () => {
    renderShipped("seller", "yandex_delivery");
    expect(
      screen.queryByRole("button", { name: ORDER_CARD_UI.ACTION_RETURN }),
    ).toBeNull();
  });
});
