import { describe, it, expect, vi, afterEach } from "vitest";
import { fireEvent, screen, within, waitFor, cleanup } from "@testing-library/react";
import { renderWithProviders } from "../../../test/renderWithProviders.jsx";
import { apiClient } from "../../../shared/api/index.js";
import { GroupBuy } from "./GroupBuy.jsx";
vi.mock("../../../shared/api/index.js", () => ({
  apiClient: { get: vi.fn(), post: vi.fn() },
}));
const row = {
  id: "round",
  productId: "p",
  name: "Товар",
  tiers: [
    { qty: 5, price: 800 },
    { qty: 10, price: 600 },
  ],
  units: 10,
  count: 2,
  qty: 7,
  price: 600,
  deadline: "2027-01-02T10:00:00Z",
};
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
describe("Групповая покупка", () => {
  it("занимает одно место сразу из карточки", async () => {
    const group = { ...row, phase: "collect", qty: 0, count: 8, units: 8 };
    apiClient.get
      .mockResolvedValueOnce({ data: { data: { group } } })
      .mockResolvedValue({
        data: { data: { group: { ...group, qty: 1, count: 9, units: 9 } } },
      });
    apiClient.post.mockResolvedValue({
      data: { data: { group: { ...group, qty: 1, count: 9, units: 9 } } },
    });
    renderWithProviders(<GroupBuy productId="p" />);
    fireEvent.click(await screen.findByRole("button", { name: "Купить группой" }));
    expect(await screen.findByRole("button", { name: "В корзине" })).toBeTruthy();
    expect(screen.getByText("Покупатель 9 из 10")).toBeTruthy();
    expect(apiClient.post).toHaveBeenCalledWith("/product/group-buy/p", {
      action: "join",
      id: "round",
      qty: 1,
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Условия продажи" }));
    expect(await screen.findByRole("dialog")).toBeTruthy();
  });
  it("показывает цену уровня и раскрывает условия по нажатию", async () => {
    renderWithProviders(
      <GroupBuy
        productId="p"
        product={{ productSeller: { userName: "Тестовый продавец" } }}
        row={{ ...row, phase: "collect", units: 7 }}
      />,
    );
    expect(screen.getByRole("button", { name: "Оформить" }).disabled).toBe(true);
    expect(screen.getByText("Тестовый продавец")).toBeTruthy();
    expect(screen.getByText("Ждём ещё 3 чел.")).toBeTruthy();
    expect(screen.getByText("800 ₽")).toBeTruthy();
    expect(screen.getByText("Покупатель 2 из 10")).toBeTruthy();
    expect(screen.queryByText(/Товар не резервируется/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Условия продажи/ }));
    expect(await screen.findByText(/Товар не резервируется/)).toBeTruthy();
  });
  it("предзаказ отправляет только идентификатор группы и действие", async () => {
    apiClient.post.mockResolvedValue({ data: { data: {} } });
    renderWithProviders(
      <GroupBuy productId="p" row={{ ...row, phase: "confirm", confirmed: 0 }} />,
    );
    expect(screen.getByText("Предзаказ без оплаты")).toBeTruthy();
    fireEvent.click(screen.getByText("Оформить"));
    fireEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Оформить",
      }),
    );
    await waitFor(() =>
      expect(apiClient.post).toHaveBeenCalledWith("/product/group-buy/p", {
        action: "submit",
        id: "round",
      }),
    );
  });
  it("отделяет статус предзаказа от кнопки подробностей", async () => {
    renderWithProviders(
      <GroupBuy
        productId="p"
        row={{ ...row, phase: "confirm", submitted: true, confirmed: 7 }}
      />,
    );
    expect(screen.getByText("Предзаказ оформлен")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Предзаказ оформлен" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Подробнее" }));
    expect(await screen.findByRole("dialog")).toBeTruthy();
  });
  it("после пересчёта показывает итог перед оформлением", () => {
    const checkout = vi.fn();
    renderWithProviders(
      <GroupBuy
        productId="p"
        row={{ ...row, phase: "ready", price: 800 }}
        product={{ productSeller: { userName: "Магазин тест" } }}
        checkout={checkout}
      />,
    );
    expect(screen.getByText(/5\s?600 ₽/)).toBeTruthy();
    expect(screen.getByText("Магазин тест")).toBeTruthy();
    fireEvent.click(screen.getByText("Перейти к оплате"));
    expect(checkout).toHaveBeenCalledWith(
      expect.objectContaining({ groupBuyId: "round", quantity: 7, productId: "p" }),
    );
  });
  it("продавец настраивает срок и цену", async () => {
    apiClient.get.mockResolvedValue({ data: { data: { group: null } } });
    apiClient.post.mockResolvedValue({ data: { data: { group: null } } });
    renderWithProviders(<GroupBuy productId="p" manage />);
    const toggle = screen.getByRole("checkbox", { name: "Групповая покупка" });
    await waitFor(() => expect(toggle.disabled).toBe(false));
    expect(toggle.checked).toBe(false);
    fireEvent.click(toggle);
    const dialog = await screen.findByRole("dialog", { name: "Групповая покупка" });
    expect(dialog.classList.contains("wholesale-price-modal__panel")).toBe(true);
    expect(dialog.contains(toggle)).toBe(false);
    for (let i = 1; i < 5; i++) fireEvent.click(screen.getByText("+ Добавить уровень"));
    expect(screen.getAllByLabelText("Цена ₽")).toHaveLength(5);
    expect(screen.queryByText("+ Добавить уровень")).toBeNull();
    for (let i = 5; i > 1; i--)
      fireEvent.click(screen.getByLabelText("Удалить уровень " + i));
    expect(screen.getByText("+ Добавить уровень")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Дни"), { target: { value: "30" } });
    fireEvent.change(screen.getByLabelText("Цена ₽"), { target: { value: "500" } });
    fireEvent.click(screen.getByText("Запустить сбор"));
    await waitFor(() =>
      expect(apiClient.post).toHaveBeenCalledWith("/product/group-buy/p", {
        action: "launch",
        days: 30,
        repeat: false,
        tiers: [{ qty: 2, price: 500 }],
      }),
    );
  });
});
