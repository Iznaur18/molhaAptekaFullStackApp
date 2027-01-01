import { useMyGroups } from "../../../entities/product/model/useMyGroups.js";
import { GroupBuy } from "../../../entities/product/ui/GroupBuy.jsx";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  PRODUCT_DELIVERY_CARRIER_GITORG,
  doProductsSupportPickup,
  doProductsSupportAnyDelivery,
} from "@molha/api-contract";
import { isProductBuyNFreeActive } from "@izibuy/shared-lib";
import { ChevronLeft } from "lucide-react";

import { buildCheckoutPickupLocations } from "../../../entities/cart/lib/buildCheckoutPickupLocations.js";
import { resolveCartAllowedPaymentMethods } from "../../../entities/cart/lib/resolveCartAllowedPaymentMethods.js";
import { resolveCartSellerDelivery } from "../../../entities/cart/lib/resolveCartSellerDelivery.js";
import { fetchSellerDeliveryQuote } from "../../../entities/cart/api/sellerDeliveryQuote.js";
import { fetchCdekAvailability } from "../../../entities/cdek/api/cdekCheckoutApi.js";
import { CdekPickupPointPicker } from "../../../features/checkout/ui/CdekPickupPointPicker.jsx";
import { ORDER_PAYMENT_METHOD_CARD_ON_DELIVERY } from "../../../entities/order/model/constants.js";
import { fetchYandexDeliveryAvailability } from "../../../entities/yandex-delivery/api/yandexDeliveryCheckoutApi.js";
import { YandexPickupPointPicker } from "../../../features/checkout/ui/YandexPickupPointPicker.jsx";
import { YandexExpressPanel } from "../../../features/checkout/ui/YandexExpressPanel.jsx";
import { getCartLineExclusionReason } from "../../../entities/cart/lib/getCartLineExclusionReason.js";
import {
  groupCartLinesBySeller,
  resolveCartFulfillmentBySeller,
} from "../../../entities/cart/lib/groupCartLinesBySeller.js";
import { hasMixedDeliveryCarriers } from "../../../entities/cart/lib/hasMixedDeliveryCarriers.js";
import { scopeRecordBySellerId } from "../../../entities/cart/lib/scopeRecordBySellerId.js";
import { useCardPrepaidAvailable } from "../../../entities/payment/model/paymentQueries.js";
import { selectCartCheckoutSummary } from "../../../entities/cart/lib/selectCartCheckoutSummary.js";
import { selectCartLines } from "../../../entities/cart/lib/selectCartLines.js";
import { useCart } from "../../../entities/cart/model/useCart.js";
import { useCartSelection } from "../../../entities/cart/model/useCartSelection.js";
import { useCartFlashSalePriceTick } from "../../../entities/cart/model/useCartFlashSalePriceTick.js";
import { useCreateOrderMutation } from "../../../entities/order/model/useCreateOrderMutation.js";
import { useCartProductsQuery } from "../../../entities/product/model/useCartProductsQuery.js";
import { navigateToProductDetails } from "../../../entities/product/lib/navigateToProductDetails.js";
import { fetchMyProductBuyNFreeProgress } from "../../../entities/product/api/fetchMyProductBuyNFreeProgress.js";
import { fetchMyAppliedProductPromos } from "../../../entities/product-promo-code/api/productPromoCodeApi.js";
import { productPromoCodeQueryKeys } from "../../../entities/product-promo-code/model/productPromoCodeQueryKeys.js";
import { invalidatePriceOfferQueries } from "../../../entities/product-price-offer/lib/priceOfferQueryCache.js";
import { useMyAcceptedBidsQuery } from "../../../entities/product-price-offer/model/useMyAcceptedBidsQuery.js";
import { useMyLuckyBoxWinsQuery } from "../../../entities/lucky-box/model/useMyLuckyBoxWinsQuery.js";
import { mergeLuckyBoxWinsIntoAppliedPromos } from "../../../entities/lucky-box/lib/mergeLuckyBoxWinsIntoAppliedPromos.js";
import { useMyFortuneWheelWinsQuery } from "../../../entities/fortune-wheel/model/useMyFortuneWheelWinsQuery.js";
import { mergeFortuneWheelWinsIntoAppliedPromos } from "../../../entities/fortune-wheel/lib/mergeFortuneWheelWinsIntoAppliedPromos.js";
import { useAuthSession } from "../../../entities/user/model/useAuthSession.js";
import { userSavedAddressesFromUser } from "../../../entities/address/lib/userSavedAddressesFromUser.js";
import { CheckoutForm } from "../../../shared/ui/CheckoutForm/CheckoutForm.jsx";
import { CheckoutSheetModal } from "../../../features/checkout/ui/CheckoutSheetModal.jsx";
import { useTrackCheckoutStarted } from "../../../features/checkout/model/useTrackCheckoutStarted.js";
import {
  CART_AUCTION_UI,
  CART_DELIVERY_FEE_UI,
  CART_PAGE_UI,
  CHECKOUT_FORM_UI,
} from "../../../shared/config/appUiCopy.js";
import { AppIcon } from "../../../shared/ui/icon/index.js";
import { useDebouncedValue } from "../../../shared/lib/useDebouncedValue.js";

import { CartAuctionSection } from "./CartAuctionSection.jsx";
import { CartFulfillmentSection } from "./CartFulfillmentSection.jsx";
import { CartSellerList } from "./CartSellerList.jsx";
import { CartPageSkeleton } from "./CartPageSkeleton.jsx";

import "./CartPage.css";

const SELLER_CHECKOUT_FORM_ID = "cart-seller-checkout-form";

/**
 * @param {{
 *   isAuthorized: boolean;
 *   currentUserId?: string | null;
 *   onRequestLogin: () => void;
 *   onGoToCatalog: () => void;
 *   onCheckoutSuccess: () => void;
 * }} props
 */
export function CartPage({
  isAuthorized,
  currentUserId = null,
  onRequestLogin,
  onGoToCatalog,
  onCheckoutSuccess,
}) {
  const { items, clearCart, removeItems, priceSnapshots, addItem } = useCart();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const createOrderMutation = useCreateOrderMutation();
  const mine = useMyGroups(isAuthorized, currentUserId);
  const groups = useMemo(
    () => (isAuthorized ? (mine.data ?? []) : []),
    [mine.data, isAuthorized],
  );
  const cartProductIds = useMemo(() => Object.keys(items), [items]);
  const groupIds = useMemo(
    () => Array.from(new Set(groups.map((g) => g.productId))),
    [groups],
  );
  const groupQuery = useCartProductsQuery({ productIds: groupIds });
  const groupProducts = groupQuery.data;
  const productsQuery = useCartProductsQuery({ productIds: cartProductIds });
  const cartPriceNowMs = useCartFlashSalePriceTick(items, productsQuery.data ?? []);
  const acceptedBidsQuery = useMyAcceptedBidsQuery({ enabled: isAuthorized });
  const appliedPromosQuery = useQuery({
    queryKey: productPromoCodeQueryKeys.appliedMine(),
    queryFn: fetchMyAppliedProductPromos,
    enabled: isAuthorized,
    staleTime: 60_000,
  });
  const { user } = useAuthSession();

  const auctionBids = acceptedBidsQuery.data ?? [];
  const phase =
    cartProductIds.length === 0
      ? "success"
      : productsQuery.isLoading
        ? "loading"
        : productsQuery.isError
          ? "error"
          : "success";
  const error =
    productsQuery.error instanceof Error
      ? productsQuery.error.message
      : CART_PAGE_UI.LOADING;

  const defaultAddress = useMemo(() => {
    if (!isAuthorized || !user) {
      return {};
    }
    return {
      userAddress: user.userAddress,
      userAddressFlat: user.userAddressFlat,
      userAddressFiasId: user.userAddressFiasId,
      userAddressGeo: user.userAddressGeo,
    };
  }, [isAuthorized, user]);

  const savedDeliveryAddresses = useMemo(() => {
    if (!isAuthorized || !user) {
      return [];
    }
    return userSavedAddressesFromUser(user);
  }, [isAuthorized, user]);

  /**
   * Внутренняя корзина продавца — ключ группы (`cartGroupId`): у продавца их
   * две, если в корзине есть его товары и за рубли, и за баллы. null — общий
   * список продавцов.
   */
  const [activeSellerCartId, setActiveSellerCartId] = useState(
    /** @type {string | null} */ (null),
  );
  /** Сумма курьеру по продавцам; минимум задаёт контракт. */
  const [deliveryFeeBySeller, setDeliveryFeeBySeller] = useState(
    /** @type {Record<string, number>} */ ({}),
  );
  /** Выбор покупателя по продавцам; пустое значение = дефолт отправления. */
  const [chosenFulfillmentBySeller, setChosenFulfillmentBySeller] = useState(
    /** @type {Record<string, "pickup" | "delivery">} */ ({}),
  );
  const [auctionCheckoutBid, setAuctionCheckoutBid] = useState(
    /** @type {import('../../../entities/product-price-offer/model/types.js').PriceOfferBuyerBidRow | null} */ (
      null
    ),
  );
  const [submitState, setSubmitState] = useState({
    isSubmitting: false,
    error: "",
    success: "",
  });
  /** Хост для «Способа оплаты» вне карточки получения. */
  const [paymentMethodHostEl, setPaymentMethodHostEl] = useState(
    /** @type {HTMLDivElement | null} */ (null),
  );
  /** Хост для «Способа получения» вне карточки деталей. */
  const [fulfillmentMethodHostEl, setFulfillmentMethodHostEl] = useState(
    /** @type {HTMLDivElement | null} */ (null),
  );

  /** Оформление обычной корзины — на странице продавца; sheet только у аукциона. */
  const checkoutGroupId = auctionCheckoutBid ? null : activeSellerCartId;

  const handleProductClick = useCallback(
    (product) => {
      navigateToProductDetails(navigate, product);
    },
    [navigate],
  );

  const buyNFreeProductIds = useMemo(() => {
    const products = productsQuery.data ?? [];
    return products
      .filter(
        (product) => isProductBuyNFreeActive(product) && items[String(product._id)],
      )
      .map((product) => String(product._id));
  }, [items, productsQuery.data]);

  const buyNFreeProgressQueries = useQueries({
    queries: buyNFreeProductIds.map((productId) => ({
      queryKey: ["product-buy-n-free-progress", productId],
      queryFn: () => fetchMyProductBuyNFreeProgress(productId),
      enabled: isAuthorized && productId.length > 0,
      staleTime: 15_000,
    })),
  });

  const buyNFreeProgressByProductId = useMemo(() => {
    /** @type {Record<string, { completedPaidOrderCount?: number; freeClaimPending?: boolean }>} */
    const map = {};
    buyNFreeProductIds.forEach((productId, index) => {
      const data = buyNFreeProgressQueries[index]?.data;
      if (data) {
        map[productId] = {
          completedPaidOrderCount: data.completedPaidOrderCount,
          freeClaimPending: data.freeClaimPending,
        };
      }
    });
    return map;
  }, [buyNFreeProductIds, buyNFreeProgressQueries]);

  const luckyBoxWinsQuery = useMyLuckyBoxWinsQuery({ enabled: isAuthorized });
  const fortuneWheelWinsQuery = useMyFortuneWheelWinsQuery({ enabled: isAuthorized });

  // Товар-приз из игр: автоматически кладём в корзину по 1 шт (сервер при
  // оформлении сделает её бесплатной). После ручного удаления в этой сессии
  // повторно не добавляем — не спорим с покупателем.
  const prizeAutoAddedRef = useRef(new Set());
  useEffect(() => {
    const productWins = [
      ...(luckyBoxWinsQuery.data ?? []),
      ...(fortuneWheelWinsQuery.data ?? []),
    ].filter((win) => win?.prizeProductId);
    for (const win of productWins) {
      const productId = String(win.prizeProductId);
      if (prizeAutoAddedRef.current.has(productId) || items[productId]) {
        continue;
      }
      prizeAutoAddedRef.current.add(productId);
      addItem(productId, 1);
    }
  }, [luckyBoxWinsQuery.data, fortuneWheelWinsQuery.data, items, addItem]);

  // Бесплатные единицы-приз по товару — для цен строк корзины (зеркало
  // createOrder: 1 шт товара-приза за 0 ₽).
  const prizeFreeUnitsByProductId = useMemo(() => {
    const map = {};
    for (const win of [
      ...(luckyBoxWinsQuery.data ?? []),
      ...(fortuneWheelWinsQuery.data ?? []),
    ]) {
      if (!win?.prizeProductId) {
        continue;
      }
      const productId = String(win.prizeProductId);
      map[productId] = (map[productId] ?? 0) + 1;
    }
    return map;
  }, [luckyBoxWinsQuery.data, fortuneWheelWinsQuery.data]);

  // Выигрыши игр показываем в корзине как обычные промо-строки: скидка
  // применится автоматически при оформлении (зеркало createOrder).
  const appliedPromosWithGameWins = useMemo(
    () =>
      mergeFortuneWheelWinsIntoAppliedPromos(
        mergeLuckyBoxWinsIntoAppliedPromos(
          appliedPromosQuery.data?.appliedPromos ?? [],
          luckyBoxWinsQuery.data ?? [],
          productsQuery.data ?? [],
        ),
        fortuneWheelWinsQuery.data ?? [],
        productsQuery.data ?? [],
      ),
    [
      appliedPromosQuery.data,
      luckyBoxWinsQuery.data,
      fortuneWheelWinsQuery.data,
      productsQuery.data,
    ],
  );

  const { lines } = useMemo(
    () =>
      selectCartLines(
        items,
        productsQuery.data ?? [],
        appliedPromosWithGameWins,
        priceSnapshots,
        cartPriceNowMs,
        buyNFreeProgressByProductId,
        prizeFreeUnitsByProductId,
      ),
    [
      items,
      productsQuery.data,
      appliedPromosWithGameWins,
      priceSnapshots,
      cartPriceNowMs,
      buyNFreeProgressByProductId,
      prizeFreeUnitsByProductId,
    ],
  );

  const visibleLines = useMemo(
    () =>
      lines.filter((line) => getCartLineExclusionReason(line, currentUserId) == null),
    [lines, currentUserId],
  );

  // Корзина делится на отправления — по одному на продавца. Способ получения
  // выбирает покупатель у каждого; раньше его выбирала сама корзина, и товар
  // с обоими способами всегда уезжал в самовывоз.

  const [groupOrderId, setGroupOrderId] = useState(null);
  const groupOrder = groups.find((g) => g.id === groupOrderId && g.phase === "ready");
  const groupCheckout = useMemo(() => {
    if (!groupOrder || groupOrder.price == null) return null;
    const product = groupProducts?.find((p) => String(p._id) === groupOrder.productId);
    if (!product) return null;
    // Отдельное отправление с зафиксированной ценой, без повторных скидок.
    const fixedProduct = {
      ...product,
      productPrice: groupOrder.price,
      productOldPrice: null,
      productFlashSaleEnabled: false,
      productWholesaleEnabled: false,
      productBuyNFreeEnabled: false,
      productPointsSaleEnabled: false,
    };
    const result = selectCartLines({ [groupOrder.productId]: groupOrder.qty }, [
      fixedProduct,
    ]);
    return groupCartLinesBySeller(result.lines)[0] ?? null;
  }, [groupOrder, groupProducts]);
  const sellerGroups = useMemo(
    () => groupCartLinesBySeller(visibleLines),
    [visibleLines],
  );
  const checkoutGroup = useMemo(
    () =>
      checkoutGroupId
        ? (sellerGroups.find(
            (group) => String(group.cartGroupId) === String(checkoutGroupId),
          ) ?? null)
        : null,
    [checkoutGroupId, sellerGroups],
  );
  /** Продавец оформляемой группы — для всего, что на сервере ключуется продавцом. */
  const checkoutSellerId = groupCheckout?.sellerId ?? checkoutGroup?.sellerId ?? null;
  /** Группа товаров за баллы: предоплаты нет, итог в баллах. */
  const isPointsCheckout = checkoutGroup?.paidWithLoyaltyPoints === true;

  // Предоплата картой — только товары площадки; в sheet смотрим активного продавца.
  const prepaidSellerIds = useMemo(() => {
    if (checkoutSellerId) {
      return [String(checkoutSellerId)];
    }
    return sellerGroups.map((group) => String(group.sellerId));
  }, [checkoutSellerId, sellerGroups]);
  const cardPrepaidAvailableForSellers = useCardPrepaidAvailable({
    sellerIds: prepaidSellerIds,
  });
  // Заказ за баллы предоплатой не оформляется: рублями там только доставка,
  // и платят её при получении (сервер предоплату отклонит).
  const cardPrepaidAvailable = cardPrepaidAvailableForSellers && !isPointsCheckout;

  const purchasableIds = useMemo(
    () => visibleLines.map((line) => line.productId),
    [visibleLines],
  );

  const {
    deselectedIds,
    isLineSelected,
    toggleLine,
    toggleAllIn,
    areAllSelectedIn,
    selectedCountIn,
  } = useCartSelection(purchasableIds);

  const cartSummary = useMemo(
    () => selectCartCheckoutSummary(visibleLines, currentUserId, deselectedIds),
    [visibleLines, currentUserId, deselectedIds],
  );

  /** Свод на каждое отправление — чтобы у продавца были свои итоги и чекбоксы. */
  const groupSummaries = useMemo(
    () =>
      sellerGroups.map((group) => ({
        group,
        summary: selectCartCheckoutSummary(group.lines, currentUserId, deselectedIds),
        productIds: group.lines.map((line) => line.productId),
      })),
    [sellerGroups, currentUserId, deselectedIds],
  );

  useEffect(() => {
    if (!activeSellerCartId) {
      return;
    }
    const stillThere = sellerGroups.some(
      (group) => String(group.cartGroupId) === String(activeSellerCartId),
    );
    if (!stillThere) {
      setActiveSellerCartId(null);
    }
  }, [activeSellerCartId, sellerGroups]);

  const regularSellerEntry = useMemo(() => {
    if (!activeSellerCartId) {
      return null;
    }
    return (
      groupSummaries.find(
        (entry) => String(entry.group.cartGroupId) === String(activeSellerCartId),
      ) ?? null
    );
  }, [activeSellerCartId, groupSummaries]);

  const activeSellerEntry = useMemo(
    () =>
      groupCheckout && groupOrder
        ? {
            group: groupCheckout,
            summary: selectCartCheckoutSummary(groupCheckout.lines, currentUserId),
            productIds: [groupOrder.productId],
          }
        : regularSellerEntry,
    [groupCheckout, groupOrder, currentUserId, regularSellerEntry],
  );
  const activeSummary = useMemo(() => {
    if (checkoutGroupId) {
      const found = groupSummaries.find(
        (entry) => String(entry.group.cartGroupId) === String(checkoutGroupId),
      );
      return (
        found?.summary ?? selectCartCheckoutSummary([], currentUserId, deselectedIds)
      );
    }
    if (activeSellerEntry) {
      return activeSellerEntry.summary;
    }
    return cartSummary;
  }, [
    checkoutGroupId,
    groupSummaries,
    activeSellerEntry,
    cartSummary,
    currentUserId,
    deselectedIds,
  ]);

  const isCartEmpty =
    lines.length === 0 && auctionBids.length === 0 && groups.length === 0;
  const isAuctionCheckoutOpen = auctionCheckoutBid != null;
  useTrackCheckoutStarted(
    Boolean(checkoutGroupId || groupCheckout) || isAuctionCheckoutOpen,
    currentUserId,
  );

  const scopedDeliveryFeeBySellerId = useMemo(
    () => scopeRecordBySellerId(deliveryFeeBySeller, checkoutSellerId),
    [checkoutSellerId, deliveryFeeBySeller],
  );

  /**
   * Отправление продавца по ОТМЕЧЕННЫМ товарам: кто везёт, чей тариф.
   *
   * Покупатель снимает галочки с товаров другой службы, чтобы оформить
   * остальное, — и оформление должно считать уже по оставшимся. Иначе
   * курьерский товар, оставшийся один, считался бы «смешанным», и
   * «Наличными» не пряталось бы, хотя сервер их отклонит.
   */
  const selectedCheckoutGroup = useMemo(() => {
    if (groupCheckout) return groupCheckout;
    if (!checkoutGroupId || activeSummary.selectedLines.length === 0) {
      return null;
    }
    return (
      groupCartLinesBySeller(activeSummary.selectedLines).find(
        (group) => String(group.cartGroupId) === String(checkoutGroupId),
      ) ?? null
    );
  }, [checkoutGroupId, activeSummary.selectedLines, groupCheckout]);

  /**
   * Способ получения: для активного чекаута — по ОТМЕЧЕННЫМ товарам.
   * Иначе «только самовывоз» в полной группе гасит deliveryAvailable, выбор
   * «Доставка» откатывается, courierDelivery/productCarrier = null, и вместо
   * плашки «Курьеры Gitorg» остаётся мёртвый список «Продавцом / …».
   */
  const fulfillmentBySellerId = useMemo(() => {
    const base = resolveCartFulfillmentBySeller(
      sellerGroups,
      chosenFulfillmentBySeller,
    );
    if (!selectedCheckoutGroup?.sellerId) {
      return base;
    }
    const overlay = resolveCartFulfillmentBySeller(
      [selectedCheckoutGroup],
      chosenFulfillmentBySeller,
    );
    return { ...base, ...overlay };
  }, [sellerGroups, selectedCheckoutGroup, chosenFulfillmentBySeller]);

  const scopedFulfillmentBySellerId = useMemo(
    () => scopeRecordBySellerId(fulfillmentBySellerId, checkoutSellerId),
    [checkoutSellerId, fulfillmentBySellerId],
  );

  const checkoutSellerGroups = useMemo(() => {
    if (groupCheckout) return [groupCheckout];
    if (!checkoutGroupId) {
      return sellerGroups;
    }
    if (selectedCheckoutGroup) {
      return [selectedCheckoutGroup];
    }
    return sellerGroups.filter(
      (group) => String(group.cartGroupId) === String(checkoutGroupId),
    );
  }, [checkoutGroupId, selectedCheckoutGroup, sellerGroups, groupCheckout]);

  /** Отмеченные товары везут разные службы — одной доставкой не оформить. */
  const checkoutMixedCarriers = useMemo(
    () =>
      hasMixedDeliveryCarriers(activeSummary.selectedLines.map((line) => line.product)),
    [activeSummary.selectedLines],
  );

  // Покупатель видит только те оплаты, что принимает продавец этого
  // отправления. На аукционном чекауте групп нет — там остаются все.
  const allowedPaymentMethods = useMemo(
    () => resolveCartAllowedPaymentMethods(checkoutSellerGroups),
    [checkoutSellerGroups],
  );

  // Тариф собственной доставки продавца. Сумму собирает функция контракта,
  // расстояние по дорогам приходит котировкой с сервера — ниже.
  const sellerDelivery = useMemo(
    () =>
      resolveCartSellerDelivery({
        sellerGroups: checkoutSellerGroups,
        fulfillmentBySellerId,
        goodsTotalRub: activeSummary.selectedTotal,
      }),
    [checkoutSellerGroups, fulfillmentBySellerId, activeSummary.selectedTotal],
  );

  const [checkoutDeliveryAddress, setCheckoutDeliveryAddress] = useState(
    /** @type {{ line: string; flat: string; geo: { lat: number; lon: number } | null; isValid: boolean } | null} */ (
      null
    ),
  );

  const handleDeliveryAddressChange = useCallback((address) => {
    setCheckoutDeliveryAddress(address);
  }, []);

  const pickupLocations = useMemo(() => {
    if (auctionCheckoutBid) {
      const product = (productsQuery.data ?? []).find(
        (item) => String(item._id) === String(auctionCheckoutBid.productId),
      );
      return buildCheckoutPickupLocations([{ product }]);
    }
    // Точки самовывоза / отправления всегда с выбранных строк. Раньше при
    // «доставке продавцом» их выкидывали — и при самовывозе чекаут мог
    // остаться с пустым списком («адреса нет»), хотя на товаре он есть.
    return buildCheckoutPickupLocations(activeSummary.selectedLines);
  }, [auctionCheckoutBid, activeSummary.selectedLines, productsQuery.data]);

  const deliveryAvailable = useMemo(() => {
    if (auctionCheckoutBid) {
      const product = (productsQuery.data ?? []).find(
        (item) => String(item._id) === String(auctionCheckoutBid.productId),
      );
      return doProductsSupportAnyDelivery([product]);
    }
    return doProductsSupportAnyDelivery(
      activeSummary.selectedLines.map((line) => line.product),
    );
  }, [auctionCheckoutBid, activeSummary.selectedLines, productsQuery.data]);

  const pickupAvailable = useMemo(() => {
    if (auctionCheckoutBid) {
      const product = (productsQuery.data ?? []).find(
        (item) => String(item._id) === String(auctionCheckoutBid.productId),
      );
      return doProductsSupportPickup([product]);
    }
    return doProductsSupportPickup(
      activeSummary.selectedLines.map((line) => line.product),
    );
  }, [auctionCheckoutBid, activeSummary.selectedLines, productsQuery.data]);

  /**
   * Кто везёт выбранное: курьеры Gitorg или сам продавец.
   *
   * Решает продавец на товаре, покупатель это только видит.
   */
  const checkoutCourierDelivery = useMemo(() => {
    const deliveryGroups = checkoutSellerGroups.filter(
      (group) => fulfillmentBySellerId[String(group.sellerId)] === "delivery",
    );
    if (deliveryGroups.length === 0) return null;
    // courierDelivery + deliveryCarrier=gitorg: иначе товар только с полем
    // перевозчика считался «продавцом» и карточка Gitorg пропадала.
    const withCourier = deliveryGroups.filter(
      (group) =>
        group.courierDelivery === true ||
        group.deliveryCarrier === PRODUCT_DELIVERY_CARRIER_GITORG,
    );
    if (withCourier.length === deliveryGroups.length) return "courier";
    if (withCourier.length === 0) return "seller";
    return "mixed";
  }, [checkoutSellerGroups, fulfillmentBySellerId]);

  /** Перевозчик выбранного: его карточку чекаут показывает выбранной. */
  const checkoutProductCarrier = useMemo(() => {
    const carriers = new Set(
      checkoutSellerGroups
        .filter((group) => fulfillmentBySellerId[String(group.sellerId)] === "delivery")
        .map((group) => group.deliveryCarrier ?? null),
    );
    if (carriers.size !== 1) return null;
    return [...carriers][0];
  }, [checkoutSellerGroups, fulfillmentBySellerId]);

  /** Товары, которые везут: по ним считается стоимость доставки. */
  const deliveryProductIds = useMemo(() => {
    if (auctionCheckoutBid) return [];
    return activeSummary.selectedLines
      .filter((line) => {
        const sellerId = String(
          line?.product?.productSeller?._id ?? line?.product?.productSeller ?? "",
        );
        return fulfillmentBySellerId[sellerId] === "delivery";
      })
      .map((line) => String(line.productId))
      .filter(Boolean);
  }, [auctionCheckoutBid, activeSummary.selectedLines, fulfillmentBySellerId]);

  // Расстояние по дорогам для тарифа продавца считает сервер — тем же путём,
  // что и заказ. Раньше корзина мерила его сама по своей точке, заказ — по
  // точке DaData, и покупатель видел 180 ₽, а платил 210 ₽.
  const debouncedDeliveryAddress = useDebouncedValue(checkoutDeliveryAddress, 500);
  const sellerDeliveryNeedsDistance = Boolean(
    sellerDelivery && sellerDelivery.tariff.perKmRub > 0,
  );
  const quoteProductIdsKey = useMemo(
    () => [...deliveryProductIds].sort().join(","),
    [deliveryProductIds],
  );
  const quoteGeoLat = debouncedDeliveryAddress?.geo?.lat ?? null;
  const quoteGeoLon = debouncedDeliveryAddress?.geo?.lon ?? null;
  // СДЭК предлагаем, только если продавец подключил свой договор: спрашиваем
  // дёшево, из базы, без похода в саму службу.
  const cdekSellerId = activeSellerEntry?.group?.sellerId ?? "";
  const cdekAvailabilityQuery = useQuery({
    queryKey: ["cdek-availability", cdekSellerId],
    queryFn: () => fetchCdekAvailability(cdekSellerId),
    enabled: Boolean(cdekSellerId),
    staleTime: 60_000,
  });
  const cdekAvailable = cdekAvailabilityQuery.data === true && !auctionCheckoutBid;
  const [cdekSelection, setCdekSelection] = useState(null);
  useEffect(() => {
    setCdekSelection(null);
  }, [cdekSellerId]);
  // Яндекс Доставка — так же по договору продавца. Платят с ней только картой
  // в пункте, поэтому без «картой при получении» у продавца её не предлагаем.
  const yandexAvailabilityQuery = useQuery({
    queryKey: ["yandex-delivery-availability", cdekSellerId],
    queryFn: () => fetchYandexDeliveryAvailability(cdekSellerId),
    enabled: Boolean(cdekSellerId),
    staleTime: 60_000,
  });
  // И пункты, и «Экспресс» у Яндекса — только оплата картой при получении.
  const yandexCardAccepted =
    !auctionCheckoutBid &&
    (!Array.isArray(allowedPaymentMethods) ||
      allowedPaymentMethods.includes(ORDER_PAYMENT_METHOD_CARD_ON_DELIVERY));
  const yandexAvailable =
    yandexAvailabilityQuery.data?.available === true && yandexCardAccepted;
  const expressAvailable =
    yandexAvailabilityQuery.data?.expressAvailable === true && yandexCardAccepted;
  const [yandexSelection, setYandexSelection] = useState(null);
  /** Цена службы для итога корзины: её называет сама служба. */
  const [carrierDeliveryCost, setCarrierDeliveryCost] = useState(
    /** @type {{ feeRub: number; label: string; approximate: boolean } | null} */ (
      null
    ),
  );
  const [expressSelection, setExpressSelection] = useState(null);
  useEffect(() => {
    setExpressSelection(null);
  }, [cdekSellerId]);
  useEffect(() => {
    setYandexSelection(null);
  }, [cdekSellerId]);

  const sellerDeliveryQuoteQuery = useQuery({
    queryKey: [
      "seller-delivery-quote",
      quoteProductIdsKey,
      debouncedDeliveryAddress?.line ?? "",
      debouncedDeliveryAddress?.flat ?? "",
      quoteGeoLat,
      quoteGeoLon,
    ],
    queryFn: () =>
      fetchSellerDeliveryQuote({
        productIds: quoteProductIdsKey.split(","),
        deliveryAddress: debouncedDeliveryAddress?.line ?? "",
        deliveryAddressFlat: debouncedDeliveryAddress?.flat ?? "",
        deliveryAddressGeo:
          quoteGeoLat != null && quoteGeoLon != null
            ? { lat: quoteGeoLat, lon: quoteGeoLon }
            : null,
      }),
    enabled:
      sellerDeliveryNeedsDistance &&
      quoteProductIdsKey.length > 0 &&
      debouncedDeliveryAddress?.isValid === true,
    staleTime: 5 * 60_000,
    retry: false,
  });

  const sellerDeliveryDistance = useMemo(() => {
    if (!sellerDeliveryNeedsDistance) {
      return null;
    }
    const addressReady = checkoutDeliveryAddress?.isValid === true;
    const entry = (sellerDeliveryQuoteQuery.data?.sellers ?? []).find(
      (row) => String(row.sellerId) === String(sellerDelivery?.sellerId),
    );
    const km = Number(entry?.distanceKm);
    return {
      distanceKm: addressReady && entry && Number.isFinite(km) ? km : null,
      distanceSource: entry?.distanceSource ?? null,
      isLoading:
        addressReady &&
        (sellerDeliveryQuoteQuery.isFetching ||
          checkoutDeliveryAddress !== debouncedDeliveryAddress),
      errorMessage:
        addressReady && sellerDeliveryQuoteQuery.error instanceof Error
          ? sellerDeliveryQuoteQuery.error.message
          : "",
    };
  }, [
    sellerDeliveryNeedsDistance,
    checkoutDeliveryAddress,
    debouncedDeliveryAddress,
    sellerDelivery,
    sellerDeliveryQuoteQuery.data,
    sellerDeliveryQuoteQuery.isFetching,
    sellerDeliveryQuoteQuery.error,
  ]);

  const closeAuctionCheckout = () => {
    setAuctionCheckoutBid(null);
    setSubmitState({ isSubmitting: false, error: "", success: "" });
  };

  /** @param {string} cartGroupId */
  const openSellerCart = (cartGroupId) => {
    setAuctionCheckoutBid(null);
    setActiveSellerCartId(cartGroupId);
    setSubmitState({ isSubmitting: false, error: "", success: "" });
  };

  const closeSellerCart = () => {
    setGroupOrderId(null);
    setActiveSellerCartId(null);
    setSubmitState({ isSubmitting: false, error: "", success: "" });
  };

  /** @param {string} sellerId @param {number} feeRub */
  const chooseDeliveryFee = (sellerId, feeRub) => {
    const clamped = Math.max(CART_DELIVERY_FEE_UI.MIN_RUB, feeRub);
    setDeliveryFeeBySeller((prev) => ({ ...prev, [sellerId]: clamped }));
  };

  /** @param {string} sellerId @param {"pickup" | "delivery"} method */
  const chooseSellerFulfillment = (sellerId, method) => {
    setChosenFulfillmentBySeller((prev) => ({ ...prev, [sellerId]: method }));
  };

  const handleOpenAuctionCheckout = (bid) => {
    setSubmitState({ isSubmitting: false, error: "", success: "" });
    setActiveSellerCartId(null);
    setAuctionCheckoutBid(bid);
  };

  const handleCheckoutSubmit = async ({
    fulfillmentMethod,
    deliveryAddress,
    deliveryAddressFlat,
    paymentMethod,
    pickupSelections,
    cdekShipment = null,
    yandexDeliveryShipment = null,
    yandexExpressShipment = null,
  }) => {
    setSubmitState({ isSubmitting: true, error: "", success: "" });

    if (auctionCheckoutBid) {
      try {
        await createOrderMutation.mutateAsync({
          items: [
            {
              productId: auctionCheckoutBid.productId,
              quantity: 1,
            },
          ],
          priceOfferId: auctionCheckoutBid._id,
          fulfillmentMethod,
          deliveryAddress,
          deliveryAddressFlat,
          paymentMethod,
          pickupSelections,
        });
        setAuctionCheckoutBid(null);
        setSubmitState({
          isSubmitting: false,
          error: "",
          success: CART_AUCTION_UI.ORDER_PLACED,
        });
        void mine.refetch();
        void invalidatePriceOfferQueries(queryClient);
        onCheckoutSuccess();
      } catch (e) {
        setSubmitState({
          isSubmitting: false,
          error: e instanceof Error ? e.message : CHECKOUT_FORM_UI.ERROR_GENERIC,
          success: "",
        });
      }
      return;
    }

    const orderedProductIds = activeSummary.selectedLines.map((line) => line.productId);
    try {
      await createOrderMutation.mutateAsync({
        ...(groupOrder ? { groupBuyId: groupOrder.id } : {}),
        items: activeSummary.selectedLines.map((line) => ({
          productId: line.productId,
          quantity: line.quantity,
        })),
        fulfillmentMethod,
        // СДЭК везёт по договору продавца: своя доставка и курьерская ставка
        // тут ни при чём, адрес сервер возьмёт из пункта выдачи.
        fulfillmentBySellerId:
          cdekShipment || yandexDeliveryShipment || yandexExpressShipment
            ? { [cdekSellerId]: "delivery" }
            : scopedFulfillmentBySellerId,
        deliveryFeeBySellerId:
          cdekShipment || yandexDeliveryShipment || yandexExpressShipment
            ? {}
            : scopedDeliveryFeeBySellerId,
        deliveryAddress,
        deliveryAddressFlat,
        paymentMethod,
        pickupSelections,
        ...(cdekShipment ? { cdekShipment } : {}),
        ...(yandexDeliveryShipment ? { yandexDeliveryShipment } : {}),
        ...(yandexExpressShipment ? { yandexExpressShipment } : {}),
      });
      if (groupOrder) {
        setGroupOrderId(null);
        void mine.refetch();
      } else removeItems(orderedProductIds);
      setActiveSellerCartId(null);

      // Предоплату здесь не начинаем: сначала продавец подтверждает, что товар
      // есть, и только потом покупатель платит. Иначе на каждый «нет в
      // наличии» приходился бы возврат денег руками через кабинет банка.
      // Кнопка оплаты ждёт покупателя в «Моих покупках».
      setSubmitState({
        isSubmitting: false,
        error: "",
        success: CHECKOUT_FORM_UI.SUCCESS,
      });
      onCheckoutSuccess();
    } catch (e) {
      setSubmitState({
        isSubmitting: false,
        error: e instanceof Error ? e.message : CHECKOUT_FORM_UI.ERROR_GENERIC,
        success: "",
      });
    }
  };

  const activeSellerCart = activeSellerEntry
    ? {
        group: activeSellerEntry.group,
        summary: activeSellerEntry.summary,
        productIds: activeSellerEntry.productIds,
        canCheckout:
          activeSellerEntry.summary.selectedLines.length > 0 &&
          !activeSellerEntry.summary.checkoutBlockReason,
      }
    : null;

  if (!isAuthorized) {
    return (
      <div className="cart-page cart-page--centered">
        <p className="cart-page__message">{CART_PAGE_UI.AUTH_REQUIRED}</p>
        <button
          type="button"
          className="cart-page__primary-action"
          onClick={onRequestLogin}
        >
          {CART_PAGE_UI.AUTH_LOGIN}
        </button>
      </div>
    );
  }

  if (phase === "loading") {
    return <CartPageSkeleton />;
  }
  if (phase === "error") {
    return (
      <p className="cart-page__state cart-page__state_error" role="alert">
        {error}
      </p>
    );
  }

  if (isCartEmpty) {
    return (
      <div className="cart-page cart-page--centered">
        <p className="cart-page__message">{CART_PAGE_UI.EMPTY}</p>
        <button
          type="button"
          className="cart-page__primary-action"
          onClick={onGoToCatalog}
        >
          {CART_PAGE_UI.GO_TO_CATALOG}
        </button>
      </div>
    );
  }

  if (visibleLines.length === 0 && auctionBids.length === 0 && groups.length === 0) {
    return (
      <div className="cart-page cart-page--centered">
        <p className="cart-page__message">
          {CART_PAGE_UI.CHECKOUT_BLOCKED_ALL_UNAVAILABLE}
        </p>
        <button type="button" className="cart-page__clear-button" onClick={clearCart}>
          {CART_PAGE_UI.CLEAR_ALL}
        </button>
      </div>
    );
  }

  return (
    <div className="cart-page cart-page--sections">
      <div className="cart-page__content">
        {activeSellerCart ? (
          <>
            <div className="cart-page__seller-cart-nav">
              <button
                type="button"
                className="cart-page__back-to-sellers"
                onClick={closeSellerCart}
              >
                <AppIcon icon={ChevronLeft} size={18} aria-hidden />
                {CART_PAGE_UI.BACK_TO_SELLERS}
              </button>
            </div>

            <CartFulfillmentSection
              key={activeSellerCart.group.cartGroupId || "unknown-seller"}
              title={
                activeSellerCart.group.paidWithLoyaltyPoints
                  ? `${
                      activeSellerCart.group.sellerName ||
                      CART_PAGE_UI.SECTION_SELLER_FALLBACK
                    } · ${CART_PAGE_UI.POINTS_GROUP_SUFFIX}`
                  : activeSellerCart.group.sellerName ||
                    CART_PAGE_UI.SECTION_SELLER_FALLBACK
              }
              pointsTotal={
                activeSellerCart.group.paidWithLoyaltyPoints
                  ? activeSellerCart.summary.selectedPointsTotal
                  : null
              }
              note={checkoutMixedCarriers ? CART_PAGE_UI.MIXED_CARRIERS_NOTE : null}
              fixedOrder={Boolean(groupOrder)}
              lines={activeSellerCart.group.lines}
              selectedCount={selectedCountIn(activeSellerCart.productIds)}
              areAllSelected={areAllSelectedIn(activeSellerCart.productIds)}
              onToggleAll={() => toggleAllIn(activeSellerCart.productIds)}
              isLineSelected={isLineSelected}
              onToggleSelected={toggleLine}
              onProductClick={handleProductClick}
              summary={activeSellerCart.summary}
              canCheckout={activeSellerCart.canCheckout}
              checkoutFormId={SELLER_CHECKOUT_FORM_ID}
              isCheckoutSubmitting={submitState.isSubmitting}
              sellerDelivery={sellerDelivery}
              sellerDeliveryDistance={sellerDeliveryDistance}
              carrierDeliveryCost={carrierDeliveryCost}
              checkoutBeforeDock={
                <>
                  <div
                    ref={setFulfillmentMethodHostEl}
                    className="cart-fulfillment__method-card"
                  />
                  <div className="cart-fulfillment__details">
                    <CheckoutForm
                      id={SELLER_CHECKOUT_FORM_ID}
                      defaultDeliveryAddress={defaultAddress}
                      savedDeliveryAddresses={savedDeliveryAddresses}
                      pickupLocations={pickupLocations}
                      // «Доставка» доступна и тогда, когда у продавца есть только СДЭК или Яндекс.
                      deliveryAvailable={
                        deliveryAvailable ||
                        cdekAvailable ||
                        yandexAvailable ||
                        expressAvailable
                      }
                      sellerDeliveryAvailable={deliveryAvailable}
                      pickupAvailable={pickupAvailable}
                      fulfillmentMode={null}
                      courierDelivery={checkoutCourierDelivery}
                      mixedDeliveryCarriers={checkoutMixedCarriers}
                      productCarrier={checkoutProductCarrier}
                      onCarrierCost={setCarrierDeliveryCost}
                      deliveryProductIds={deliveryProductIds}
                      initialFulfillmentMethod={
                        fulfillmentBySellerId[activeSellerCart.group.sellerId] ??
                        "pickup"
                      }
                      onFulfillmentMethodChange={(method) =>
                        chooseSellerFulfillment(activeSellerCart.group.sellerId, method)
                      }
                      cardPrepaidAvailable={cardPrepaidAvailable}
                      allowedPaymentMethods={allowedPaymentMethods}
                      onDeliveryAddressChange={handleDeliveryAddressChange}
                      isSubmitting={submitState.isSubmitting}
                      submitError={submitState.error}
                      submitSuccess={submitState.success}
                      isDisabled={!activeSellerCart.canCheckout}
                      showHeading={false}
                      showSubmitButton={false}
                      fulfillmentMethodPortalTarget={fulfillmentMethodHostEl}
                      paymentMethodPortalTarget={paymentMethodHostEl}
                      paidWithLoyaltyPoints={
                        activeSellerCart.group.paidWithLoyaltyPoints === true
                      }
                      onSubmit={handleCheckoutSubmit}
                      cdekAvailable={cdekAvailable}
                      cdekSelection={cdekSelection}
                      cdekPicker={
                        <CdekPickupPointPicker
                          onCost={setCarrierDeliveryCost}
                          sellerId={activeSellerCart.group.sellerId}
                          productIds={activeSellerCart.summary.selectedLines.map(
                            (line) => line.productId,
                          )}
                          initialRecipientName={user?.userFullName ?? ""}
                          initialRecipientPhone={user?.userPhoneNumber ?? ""}
                          disabled={submitState.isSubmitting}
                          onChange={setCdekSelection}
                        />
                      }
                      yandexAvailable={yandexAvailable}
                      expressAvailable={expressAvailable}
                      expressSelection={expressSelection}
                      expressPanel={(geo) => (
                        <YandexExpressPanel
                          onCost={setCarrierDeliveryCost}
                          items={activeSellerCart.summary.selectedLines.map((line) => ({
                            productId: line.productId,
                            quantity: line.quantity,
                          }))}
                          geo={geo}
                          initialRecipientName={user?.userFullName ?? ""}
                          initialRecipientPhone={user?.userPhoneNumber ?? ""}
                          disabled={submitState.isSubmitting}
                          onChange={setExpressSelection}
                        />
                      )}
                      yandexSelection={yandexSelection}
                      yandexPicker={
                        <YandexPickupPointPicker
                          onCost={setCarrierDeliveryCost}
                          sellerId={activeSellerCart.group.sellerId}
                          items={activeSellerCart.summary.selectedLines.map((line) => ({
                            productId: line.productId,
                            quantity: line.quantity,
                          }))}
                          initialRecipientName={user?.userFullName ?? ""}
                          initialRecipientPhone={user?.userPhoneNumber ?? ""}
                          disabled={submitState.isSubmitting}
                          onChange={setYandexSelection}
                        />
                      }
                    />
                  </div>
                  <div
                    ref={setPaymentMethodHostEl}
                    className="cart-fulfillment__payment"
                  />
                </>
              }
              deliveryFee={
                (selectedCheckoutGroup ?? activeSellerCart.group).courierDelivery &&
                fulfillmentBySellerId[activeSellerCart.group.sellerId] === "delivery"
                  ? {
                      value:
                        deliveryFeeBySeller[activeSellerCart.group.sellerId] ??
                        CART_DELIVERY_FEE_UI.MIN_RUB,
                      onChange: (next) =>
                        chooseDeliveryFee(activeSellerCart.group.sellerId, next),
                    }
                  : null
              }
              showDeliveryFeeNote={false}
            />
          </>
        ) : (
          <>
            {groups.map((g) => {
              const product = groupProducts?.find((p) => String(p._id) === g.productId);
              return (
                <GroupBuy
                  key={g.id}
                  productId={g.productId}
                  row={g}
                  product={product}
                  checkout={
                    product
                      ? () => {
                          setActiveSellerCartId(null);
                          setAuctionCheckoutBid(null);
                          setSubmitState({
                            isSubmitting: false,
                            error: "",
                            success: "",
                          });
                          setGroupOrderId(g.id);
                        }
                      : undefined
                  }
                />
              );
            })}
            <CartAuctionSection
              bids={auctionBids}
              onCheckout={handleOpenAuctionCheckout}
            />

            <CartSellerList entries={groupSummaries} onOpenSeller={openSellerCart} />
          </>
        )}
      </div>

      <CheckoutSheetModal
        isOpen={isAuctionCheckoutOpen}
        onClose={closeAuctionCheckout}
        defaultDeliveryAddress={defaultAddress}
        savedDeliveryAddresses={savedDeliveryAddresses}
        pickupLocations={pickupLocations}
        deliveryAvailable={deliveryAvailable}
        pickupAvailable={pickupAvailable}
        fulfillmentMode={null}
        courierDelivery={checkoutCourierDelivery}
        productCarrier={checkoutProductCarrier}
        onCarrierCost={setCarrierDeliveryCost}
        deliveryProductIds={deliveryProductIds}
        initialFulfillmentMethod={null}
        onFulfillmentMethodChange={null}
        cardPrepaidAvailable={cardPrepaidAvailable}
        allowedPaymentMethods={allowedPaymentMethods}
        isSubmitting={submitState.isSubmitting}
        submitError={submitState.error}
        submitSuccess={submitState.success}
        isDisabled={false}
        onSubmit={handleCheckoutSubmit}
      />
    </div>
  );
}
