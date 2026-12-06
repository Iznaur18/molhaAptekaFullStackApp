import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CURATED_LIST_CAROUSEL_UI } from "../../../shared/config/appUiCopy.js";
import { renderWithProviders } from "../../../test/renderWithProviders.jsx";
import { CuratedListViewAllSheet } from "./CuratedListViewAllSheet.jsx";

vi.mock("./CuratedSheetProductCard.jsx", () => ({
  CuratedSheetProductCard: ({ product, onOpen }) => (
    <>
      <span>{product.productName}</span>
      <button type="button" onClick={() => onOpen(product)}>
        {`Открыть товар ${product.productName}`}
      </button>
    </>
  ),
}));

const PRODUCTS = [
  {
    _id: "p1",
    productName: "Товар один",
    productPrice: 100,
    productImageUrls: [],
  },
  {
    _id: "p2",
    productName: "Товар два",
    productPrice: 200,
    productImageUrls: [],
  },
];

const waitEnterUnlocked = async () => {
  await waitFor(
    () => {
      expect(
        screen.getByRole("button", {
          name: CURATED_LIST_CAROUSEL_UI.SHEET_CLOSE_ARIA,
        }),
      ).not.toBeDisabled();
    },
    { timeout: 2000 },
  );
};

describe("CuratedListViewAllSheet", () => {
  it("открывается с заголовком и закрывается по dismiss", async () => {
    const onClose = vi.fn();
    const { rerender } = renderWithProviders(
      <CuratedListViewAllSheet isOpen title="ТОП ТОП ТОП" onClose={onClose} />,
    );

    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "ТОП ТОП ТОП" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /понятно/i })).toBeNull();

    await waitEnterUnlocked();
    fireEvent.click(
      screen.getByRole("button", { name: CURATED_LIST_CAROUSEL_UI.SHEET_CLOSE_ARIA }),
    );
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(
      <CuratedListViewAllSheet isOpen={false} title="ТОП ТОП ТОП" onClose={onClose} />,
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  it("фиксированная высота: скелетон → товары после enter; клик закрывает sheet", async () => {
    const onClose = vi.fn();
    const onOpenProduct = vi.fn();
    renderWithProviders(
      <CuratedListViewAllSheet
        isOpen
        title="Подборка"
        products={PRODUCTS}
        onOpenProduct={onOpenProduct}
        onClose={onClose}
      />,
    );

    expect(screen.getByLabelText("Загрузка товаров")).toBeTruthy();
    expect(
      document.querySelector(".curated-list-view-all-sheet__panel--products"),
    ).toBeTruthy();

    await waitFor(
      () => {
        expect(
          screen.getByRole("button", { name: /открыть товар товар один/i }),
        ).toBeTruthy();
      },
      { timeout: 2000 },
    );

    fireEvent.click(screen.getByRole("button", { name: /открыть товар товар один/i }));
    expect(onOpenProduct).toHaveBeenCalledWith(PRODUCTS[0]);
    expect(onClose).toHaveBeenCalled();
    expect(screen.getByText("Товар один")).toBeTruthy();
    expect(screen.getByText("Товар два")).toBeTruthy();
  });

  it("показывает категории сеткой и закрывает sheet при открытии", async () => {
    const onClose = vi.fn();
    const onOpenCategory = vi.fn();
    const categories = [
      { itemKey: "c1", label: "Категория А", imageUrl: "" },
      { itemKey: "c2", label: "Категория Б", imageUrl: "" },
    ];
    renderWithProviders(
      <CuratedListViewAllSheet
        isOpen
        title="ТОП"
        categories={categories}
        onOpenCategory={onOpenCategory}
        onClose={onClose}
      />,
    );

    await waitEnterUnlocked();
    fireEvent.click(screen.getByRole("button", { name: "Категория А" }));
    expect(onOpenCategory).toHaveBeenCalledWith(categories[0]);
    expect(onClose).toHaveBeenCalled();
  });
});
