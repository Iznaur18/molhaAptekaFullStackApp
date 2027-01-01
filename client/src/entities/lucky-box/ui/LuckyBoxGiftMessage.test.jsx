import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { LuckyBoxGiftMessage } from "./SellerLuckyBoxSheet.jsx";

vi.mock("../../cart/model/useCart.js", () => ({
  useCart: () => ({ items: { gift: 1 } }),
}));

const prize = { prizeProductId: "gift", prizeProductName: "Приз" };
const title = "Ваш подарок уже в корзине!";

it("показывает подтверждение после выигрыша и при открытии истории", () => {
  const { rerender } = render(
    <LuckyBoxGiftMessage prize={prize} cartPrize={{ ok: true }} />,
  );
  expect(screen.getByText(title)).toBeInTheDocument();
  rerender(<LuckyBoxGiftMessage prize={prize} />);
  expect(screen.getByText(title)).toBeInTheDocument();
});

it("не обещает наличие подарка при ошибке или удалении из корзины", () => {
  const { rerender } = render(
    <LuckyBoxGiftMessage
      prize={prize}
      cartPrize={{ ok: false, message: "Ошибка добавления" }}
    />,
  );
  expect(screen.getByText("Ошибка добавления")).toBeInTheDocument();
  expect(screen.queryByText(title)).toBeNull();
  rerender(<LuckyBoxGiftMessage prize={{ ...prize, prizeProductId: "removed" }} />);
  expect(screen.queryByText(title)).toBeNull();
});
