import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PRODUCT_CARD_UI } from "../../../../shared/config/appUiCopy.js";
import { ProductCardStatusSlot } from "./ProductCardStatusSlot.jsx";

/** @param {Partial<ReturnType<import('./useProductCardViewModel.js').useProductCardViewModel>>} overrides */
function buildVm(overrides = {}) {
  return {
    isMineMode: false,
    isModerationQueue: false,
    product: { productIsAvailable: true },
    purchaseLimit: 5,
    isPromotionActive: false,
    isLoyaltyPointsOvercommitted: false,
    getPromotionTierLabel: () => "Золото",
    getPromotionUntil: () => "до 01.01",
    ...overrides,
  };
}

describe("ProductCardStatusSlot", () => {
  it("показывает бейдж только при открытом сборе", () => {
    const { rerender } = render(
      <ProductCardStatusSlot
        vm={buildVm({ product: { productGroupBuyActive: true } })}
      />,
    );
    expect(screen.getByText("Групповая покупка")).toBeInTheDocument();
    rerender(<ProductCardStatusSlot vm={buildVm()} />);
    expect(screen.queryByText("Групповая покупка")).toBeNull();
  });
  it("shows Нет категории only for unmapped 1C products", () => {
    const product = { productFromOneC: true, productCategoryId: null };
    const { rerender } = render(<ProductCardStatusSlot vm={buildVm({ product })} />);
    expect(screen.getByText("Нет категории")).toBeInTheDocument();
    rerender(
      <ProductCardStatusSlot
        vm={buildVm({ product: { ...product, productCategoryId: "mapped" } })}
      />,
    );
    expect(screen.queryByText("Нет категории")).toBeNull();
    rerender(<ProductCardStatusSlot vm={buildVm()} />);
    expect(screen.queryByText("Нет категории")).toBeNull();
  });

  it("renders hidden badge for unavailable catalog product", () => {
    render(
      <ProductCardStatusSlot
        vm={buildVm({
          product: { productIsAvailable: false },
        })}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      PRODUCT_CARD_UI.HIDDEN_FROM_CATALOG_BADGE,
    );
  });

  it("renders promotion badge in mine mode", () => {
    render(
      <ProductCardStatusSlot
        vm={buildVm({
          isMineMode: true,
          isPromotionActive: true,
        })}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Золото");
    expect(screen.getByRole("status")).toHaveTextContent("до 01.01");
  });

  it("renders nothing when no status applies", () => {
    const { container } = render(<ProductCardStatusSlot vm={buildVm()} />);
    expect(container).toBeEmptyDOMElement();
  });
});
