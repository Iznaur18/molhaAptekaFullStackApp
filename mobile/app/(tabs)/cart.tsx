import { GroupBuy, useMyGroups } from "@/entities/product/ui/GroupBuy";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ORDER_FULFILLMENT_DELIVERY,
  PRODUCT_DELIVERY_CARRIER_GITORG,
  doProductsSupportAnyDelivery,
  doProductsSupportPickup,
} from "@molha/api-contract";
import {
  groupCartLinesBySeller,
  hasMixedDeliveryCarriers,
  isProductBuyNFreeActive,
  resolveCartAllowedPaymentMethods,
  resolveCartFulfillmentBySeller,
  resolveCartSellerDelivery,
  isCardOnDeliveryAccepted,
  type CdekOrderSelection,
  type YandexDeliveryOrderSelection,
} from "@izibuy/shared-lib";

import { buildCheckoutPickupGroups } from "@/entities/cart/lib/buildCheckoutPickupLocations";
import { getCartLineExclusionReason } from "@/entities/cart/lib/getCartLineExclusionReason";
import { resolveCheckoutSellers } from "@/entities/cart/lib/resolveCheckoutSellers";
import { useCdekAvailabilityQuery } from "@/entities/cdek/model/useCdekAvailabilityQuery";
import { useYandexDeliveryAvailabilityQuery } from "@/entities/yandex-delivery/model/useYandexDeliveryAvailabilityQuery";
import {
  CartSellerList,
  type CartSellerEntry,
} from "@/entities/cart/ui/CartSellerList";
import { useCardPrepaidAvailable } from "@/entities/payment/model/usePaymentConfigQuery";
import { selectCartCheckoutSummary } from "@/entities/cart/lib/selectCartCheckoutSummary";
import { selectCartLines } from "@/entities/cart/lib/selectCartLines";
import { useCartFlashSalePriceTick } from "@/entities/cart/model/useCartFlashSalePriceTick";
import { useCartActions } from "@/entities/cart/model/useCartActions";
import { useCartProductsQuery } from "@/entities/cart/model/useCartProductsQuery";
import { useCartSelection } from "@/entities/cart/model/useCartSelection";
import { useIsAuthorized } from "@/entities/session/model/useIsAuthorized";
import { useMyCartQuery } from "@/entities/cart/model/useMyCartQuery";
import { CartCourierDeliveryFee } from "@/entities/cart/ui/CartCourierDeliveryFee";
import {
  CartCheckoutDock,
  CartFulfillmentSection,
} from "@/entities/cart/ui/CartFulfillmentSection";
import type { OrderFulfillmentMethod } from "@/entities/order/api/createOrder";
import type { OrderPaymentMethod } from "@/entities/order/model/constants";
import { useCreateOrderMutation } from "@/entities/order/model/useCreateOrderMutation";
import { fetchMyProductBuyNFreeProgress } from "@/entities/product/api/fetchMyProductBuyNFreeProgress";
import { fetchMyAppliedProductPromos } from "@/entities/product-promo-code/api/productPromoCodeApi";
import { productPromoCodeQueryKeys } from "@/entities/product-promo-code/model/productPromoCodeQueryKeys";
import type { MyPriceOfferBid } from "@/entities/product-price-offer/api/incomingPriceOffersApi";
import { useMyAcceptedBidsQuery } from "@/entities/product-price-offer/model/useMyAcceptedBidsQuery";
import { mergeLuckyBoxWinsIntoAppliedPromos } from "@/entities/seller-lucky-box/lib/mergeLuckyBoxWinsIntoAppliedPromos";
import { useMyLuckyBoxWinsQuery } from "@/entities/seller-lucky-box/model/useMyLuckyBoxWinsQuery";
import { mergeFortuneWheelWinsIntoAppliedPromos } from "@/entities/seller-fortune-wheel/lib/mergeFortuneWheelWinsIntoAppliedPromos";
import { useMyFortuneWheelWinsQuery } from "@/entities/seller-fortune-wheel/model/useMyFortuneWheelWinsQuery";
import { useAuthSessionQuery } from "@/entities/session/model/useAuthSessionQuery";
import { CartAuctionSection } from "@/features/cart-auction/ui/CartAuctionSection";
import { CheckoutForm } from "@/features/checkout/ui/CheckoutForm";
import { CheckoutSheetModal } from "@/features/checkout/ui/CheckoutSheetModal";
import { orderQueryKeys, priceOfferQueryKeys } from "@/shared/api";
import {
  API_CLIENT_UI,
  CART_AUCTION_UI,
  CART_PAGE_UI,
  CHECKOUT_FORM_UI,
} from "@/shared/config";
import { getMobilePlatformFeatureAccess } from "@/shared/config/getMobilePlatformFeatureAccess";
import { formatApiErrorMessage } from "@/shared/lib";
import { resolveMobileBottomNavLayoutHeight } from "@/shared/lib/mobileBottomNavLayout";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import {
  useCartFulfillmentSectionStyles,
  useCartSellerListStyles,
} from "@/shared/theme/cartFulfillmentStyles";
import { useCartScreenStyles } from "@/shared/theme/catalogProductStyles";
import { useScreenLayout } from "@/shared/model/useScreenLayout";
import { AppButton } from "@/shared/ui/AppButton";
import { ThemedRefreshControl } from "@/shared/ui/ThemedRefreshControl";
import { ScreenErrorState, ScreenLoadingState } from "@/shared/ui/ScreenStates";

export default function CartScreen() {
  const router = useRouter();
  const styles = useCartScreenStyles();
  const sellerListStyles = useCartSellerListStyles();
  const fulfillmentStyles = useCartFulfillmentSectionStyles();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { contentPaddingTop, centeredContentStyle } = useScreenLayout();
  const bottomNavLayoutHeight = resolveMobileBottomNavLayoutHeight(insets.bottom);
  const queryClient = useQueryClient();
  const isAuthorized = useIsAuthorized();
  const sessionQuery = useAuthSessionQuery();
  const cartQuery = useMyCartQuery();
  const { clearCart, removeItems, addItem, isUpdating } = useCartActions();
  const createOrderMutation = useCreateOrderMutation();

  /** Открытая корзина продавца; null — общий список продавцов. */
  const [activeSellerCartId, setActiveSellerCartId] = useState<string | null>(null);
  /** Выбор покупателя по продавцам; пусто = способ по умолчанию у отправления. */
  const [chosenFulfillmentBySeller, setChosenFulfillmentBySeller] = useState<
    Record<string, OrderFulfillmentMethod>
  >({});
  /** Сумма курьеру Gitorg по sellerId — паритет web `deliveryFeeBySeller`. */
  const [deliveryFeeBySeller, setDeliveryFeeBySeller] = useState<
    Record<string, number>
  >({});
  const [auctionCheckoutBid, setAuctionCheckoutBid] = useState<MyPriceOfferBid | null>(
    null,
  );
  const [submitState, setSubmitState] = useState({
    isSubmitting: false,
    error: "",
    success: "",
  });

  const mine = useMyGroups(isAuthorized, sessionQuery.data?.user?._id);
  const groups = useMemo(
    () => (isAuthorized ? (mine.data ?? []) : []),
    [mine.data, isAuthorized],
  );
  const productIds = useMemo(() => Object.keys(cartQuery.data ?? {}), [cartQuery.data]);
  const groupIds = useMemo(
    () => Array.from(new Set(groups.map((g) => g.productId))),
    [groups],
  );
  const groupQuery = useCartProductsQuery(groupIds);
  const groupProducts = groupQuery.products;
  const productsQuery = useCartProductsQuery(productIds);
  const acceptedBidsQuery = useMyAcceptedBidsQuery(isAuthorized);
  const appliedPromosQuery = useQuery({
    queryKey: productPromoCodeQueryKeys.appliedMine(),
    queryFn: fetchMyAppliedProductPromos,
    enabled: isAuthorized,
    staleTime: 0,
    refetchOnMount: "always",
  });
  const auctionBids = useMemo(
    () => acceptedBidsQuery.data ?? [],
    [acceptedBidsQuery.data],
  );
  const currentUserId = sessionQuery.data?.user?._id;

  const buyNFreeProductIds = useMemo(() => {
    const items = cartQuery.data ?? {};
    return productsQuery.products
      .filter((product) => {
        const active = isProductBuyNFreeActive(
          product as Parameters<typeof isProductBuyNFreeActive>[0],
        );
        return active && items[String(product._id)];
      })
      .map((product) => String(product._id));
  }, [cartQuery.data, productsQuery.products]);

  const buyNFreeProgressQueries = useQueries({
    queries: buyNFreeProductIds.map((productId) => ({
      queryKey: ["product-buy-n-free-progress", productId],
      queryFn: () => fetchMyProductBuyNFreeProgress(productId),
      enabled: isAuthorized && productId.length > 0,
      staleTime: 15_000,
    })),
  });

  const buyNFreeProgressByProductId = useMemo(() => {
    const map: Record<
      string,
      { completedPaidOrderCount?: number; freeClaimPending?: boolean }
    > = {};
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

  /** Пока в корзине есть горящая скидка — тикаем и гасим её по истечении. */
  const cartPriceNowMs = useCartFlashSalePriceTick(
    cartQuery.data ?? {},
    productsQuery.products ?? [],
  );

  const luckyBoxWinsQuery = useMyLuckyBoxWinsQuery({ enabled: isAuthorized });
  const fortuneWheelWinsQuery = useMyFortuneWheelWinsQuery({
    enabled: isAuthorized,
  });

  // Товар-приз из игр: автодобавление 1 шт (зеркало web CartPage).
  const prizeAutoAddedRef = useRef(new Set<string>());
  const cartItems = cartQuery.data ?? {};
  useEffect(() => {
    const featureAccess = getMobilePlatformFeatureAccess();
    if (!featureAccess.luckyBoxEnabled && !featureAccess.fortuneWheelEnabled) {
      return;
    }
    const productWins = [
      ...(luckyBoxWinsQuery.data ?? []),
      ...(fortuneWheelWinsQuery.data ?? []),
    ].filter((win) => win?.prizeProductId);
    for (const win of productWins) {
      const productId = String(win.prizeProductId);
      if (prizeAutoAddedRef.current.has(productId) || cartItems[productId]) {
        continue;
      }
      prizeAutoAddedRef.current.add(productId);
      void addItem(productId, 1);
    }
  }, [luckyBoxWinsQuery.data, fortuneWheelWinsQuery.data, cartItems, addItem]);

  const prizeFreeUnitsByProductId = useMemo(() => {
    const map: Record<string, number> = {};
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

  const appliedPromosWithGameWins = useMemo(
    () =>
      mergeFortuneWheelWinsIntoAppliedPromos(
        mergeLuckyBoxWinsIntoAppliedPromos(
          appliedPromosQuery.data?.appliedPromos ?? [],
          luckyBoxWinsQuery.data ?? [],
          productsQuery.products ?? [],
        ),
        fortuneWheelWinsQuery.data ?? [],
        productsQuery.products ?? [],
      ),
    [
      appliedPromosQuery.data,
      luckyBoxWinsQuery.data,
      fortuneWheelWinsQuery.data,
      productsQuery.products,
    ],
  );

  const { lines } = useMemo(
    () =>
      selectCartLines(
        cartQuery.data ?? {},
        productsQuery.products,
        appliedPromosWithGameWins,
        buyNFreeProgressByProductId,
        cartPriceNowMs,
        prizeFreeUnitsByProductId,
      ),
    [
      cartQuery.data,
      productsQuery.products,
      appliedPromosWithGameWins,
      buyNFreeProgressByProductId,
      cartPriceNowMs,
      prizeFreeUnitsByProductId,
    ],
  );

  const visibleLines = useMemo(
    () =>
      lines.filter((line) => getCartLineExclusionReason(line, currentUserId) == null),
    [lines, currentUserId],
  );

  // Корзина делится на отправления — по одному на продавца. Способ получения
  // покупатель выбирает у каждого: раньше его выбирала сама корзина, и товар
  // с обоими способами всегда уезжал в самовывоз.

  const [groupOrderId, setGroupOrderId] = useState<string | null>(null);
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

  /** Свод на каждое отправление — у продавца свои итоги и галочки. */
  const sellerEntries = useMemo<CartSellerEntry[]>(
    () =>
      sellerGroups.map((group) => ({
        group,
        summary: selectCartCheckoutSummary(group.lines, currentUserId, deselectedIds),
        productIds: group.lines.map((line) => line.productId),
      })),
    [sellerGroups, currentUserId, deselectedIds],
  );

  // Продавец исчез из корзины (товары убрали или заказали) — назад к списку.
  useEffect(() => {
    if (
      activeSellerCartId != null &&
      !sellerGroups.some((group) => group.cartGroupId === activeSellerCartId)
    ) {
      setActiveSellerCartId(null);
    }
  }, [activeSellerCartId, sellerGroups]);

  const regularSellerEntry = useMemo(
    () =>
      activeSellerCartId == null
        ? null
        : (sellerEntries.find(
            (entry) => entry.group.cartGroupId === activeSellerCartId,
          ) ?? null),
    [activeSellerCartId, sellerEntries],
  );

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
  const emptySummary = useMemo(
    () => selectCartCheckoutSummary([], currentUserId, deselectedIds),
    [currentUserId, deselectedIds],
  );
  const activeSummary = activeSellerEntry?.summary ?? emptySummary;
  /** Группа товаров за баллы: итог в баллах, без предоплаты. */
  const isPointsCheckout =
    auctionCheckoutBid == null &&
    activeSellerEntry?.group.paidWithLoyaltyPoints === true;

  /**
   * Отправление по ОТМЕЧЕННЫМ товарам — паритет web `selectedCheckoutGroup`.
   * Полная группа продавца с «только самовывоз» гасит доставку и даёт
   * deliveryCarrier=mixed → вместо Gitorg показывается «Продавцом».
   */
  const selectedCheckoutGroup = useMemo(() => {
    if (!activeSellerEntry || activeSummary.selectedLines.length === 0) {
      return null;
    }
    return (
      groupCartLinesBySeller(activeSummary.selectedLines).find(
        (group) => group.cartGroupId === activeSellerEntry.group.cartGroupId,
      ) ?? null
    );
  }, [activeSellerEntry, activeSummary.selectedLines]);

  const fulfillmentBySellerId = useMemo(() => {
    const base = resolveCartFulfillmentBySeller(
      sellerGroups,
      chosenFulfillmentBySeller,
    );
    if (!selectedCheckoutGroup?.sellerId) {
      return base;
    }
    return {
      ...base,
      ...resolveCartFulfillmentBySeller(
        [selectedCheckoutGroup],
        chosenFulfillmentBySeller,
      ),
    };
  }, [sellerGroups, selectedCheckoutGroup, chosenFulfillmentBySeller]);

  /** Отмеченные товары везут разные службы — одной доставкой не оформить. */
  const checkoutMixedCarriers = useMemo(
    () =>
      hasMixedDeliveryCarriers(activeSummary.selectedLines.map((line) => line.product)),
    [activeSummary.selectedLines],
  );

  const canCheckoutActive =
    activeSummary.selectedLines.length > 0 && !activeSummary.checkoutBlockReason;

  const pickupGroups = useMemo(() => {
    if (auctionCheckoutBid) {
      const product = (productsQuery.products ?? []).find(
        (item) => String(item._id) === String(auctionCheckoutBid.productId),
      );
      return buildCheckoutPickupGroups([{ product }]);
    }
    return buildCheckoutPickupGroups(activeSummary.selectedLines);
  }, [auctionCheckoutBid, activeSummary.selectedLines, productsQuery.products]);

  const deliveryAvailable = useMemo(() => {
    if (auctionCheckoutBid) {
      const product = (productsQuery.products ?? []).find(
        (item) => String(item._id) === String(auctionCheckoutBid.productId),
      );
      // Паритет web: любая доставка (продавец / Gitorg / ЛОБО), не только seller.
      return doProductsSupportAnyDelivery([
        product as
          | {
              productDeliveryCarrier?: string | null;
              productDeliveryEnabled?: boolean | null;
              productCourierDeliveryEnabled?: boolean | null;
            }
          | undefined,
      ]);
    }
    return doProductsSupportAnyDelivery(
      activeSummary.selectedLines.map((line) => line.product),
    );
  }, [auctionCheckoutBid, activeSummary.selectedLines, productsQuery.products]);

  const pickupAvailable = useMemo(() => {
    if (auctionCheckoutBid) {
      const product = (productsQuery.products ?? []).find(
        (item) => String(item._id) === String(auctionCheckoutBid.productId),
      );
      return doProductsSupportPickup([
        product as
          | {
              productPickupEnabled?: boolean | null;
              productPickupAddress?: string | null;
            }
          | undefined,
      ]);
    }
    return doProductsSupportPickup(
      activeSummary.selectedLines.map((line) => line.product),
    );
  }, [auctionCheckoutBid, activeSummary.selectedLines, productsQuery.products]);

  // Покупатель видит только то, что принимают продавцы оформляемых товаров:
  // способ, которого у продавца нет, сервер отклонит.
  const checkoutSellers = useMemo(() => {
    if (auctionCheckoutBid) {
      const product = (productsQuery.products ?? []).find(
        (item) => String(item._id) === String(auctionCheckoutBid.productId),
      );
      return resolveCheckoutSellers([product]);
    }
    return resolveCheckoutSellers(
      activeSummary.selectedLines.map((line) => line.product),
    );
  }, [auctionCheckoutBid, activeSummary.selectedLines, productsQuery.products]);
  const allowedPaymentMethods = useMemo(
    () => resolveCartAllowedPaymentMethods(checkoutSellers),
    [checkoutSellers],
  );
  const checkoutSellerIds = useMemo(
    () => checkoutSellers.map((seller) => seller.sellerId),
    [checkoutSellers],
  );
  const cardPrepaidAvailableForSellers = useCardPrepaidAvailable({
    sellerIds: checkoutSellerIds,
    enabled: isAuthorized,
  });
  // Заказ за баллы предоплатой не оформляется: рублями там только доставка,
  // и платят её при получении (сервер предоплату отклонит).
  const cardPrepaidAvailable = cardPrepaidAvailableForSellers && !isPointsCheckout;

  const handleRefresh = useCallback(async () => {
    await Promise.all([
      cartQuery.refetch(),
      productsQuery.refetch(),
      acceptedBidsQuery.refetch(),
    ]);
  }, [acceptedBidsQuery, cartQuery, productsQuery]);

  // СДЭК предлагаем, только если продавец подключил свой договор. На
  // аукционном оформлении его нет — как и на сайте.
  const cdekSellerId = activeSellerEntry?.group.sellerId ?? "";
  const cdekAvailabilityQuery = useCdekAvailabilityQuery(cdekSellerId, {
    enabled: isAuthorized,
  });
  const cdekAvailable = cdekAvailabilityQuery.data === true && !auctionCheckoutBid;
  const sessionUser = sessionQuery.data?.user;
  const cdekConfig = useMemo(
    () =>
      cdekAvailable && cdekSellerId
        ? {
            sellerId: cdekSellerId,
            productIds: activeSummary.selectedLines.map((line) => line.productId),
            recipientName: String(sessionUser?.userFullName ?? ""),
            recipientPhone: String(sessionUser?.userPhoneNumber ?? ""),
          }
        : null,
    [
      cdekAvailable,
      cdekSellerId,
      activeSummary.selectedLines,
      sessionUser?.userFullName,
      sessionUser?.userPhoneNumber,
    ],
  );

  // Яндекс Доставка — так же по договору продавца. Платят с ней только
  // картой в пункте, поэтому без «картой при получении» у продавца её не
  // предлагаем: заказ всё равно не оформить.
  const yandexAvailabilityQuery = useYandexDeliveryAvailabilityQuery(cdekSellerId, {
    enabled: isAuthorized,
  });
  const yandexAvailable =
    yandexAvailabilityQuery.data?.available === true &&
    !auctionCheckoutBid &&
    isCardOnDeliveryAccepted(allowedPaymentMethods);
  const yandexConfig = useMemo(
    () =>
      yandexAvailable && cdekSellerId
        ? {
            sellerId: cdekSellerId,
            items: activeSummary.selectedLines.map((line) => ({
              productId: line.productId,
              quantity: line.quantity,
            })),
            recipientName: String(sessionUser?.userFullName ?? ""),
            recipientPhone: String(sessionUser?.userPhoneNumber ?? ""),
          }
        : null,
    [
      yandexAvailable,
      cdekSellerId,
      activeSummary.selectedLines,
      sessionUser?.userFullName,
      sessionUser?.userPhoneNumber,
    ],
  );

  // «Экспресс» — курьер Яндекса до двери. Тоже только картой при получении.
  const expressAvailable =
    yandexAvailabilityQuery.data?.expressAvailable === true &&
    !auctionCheckoutBid &&
    isCardOnDeliveryAccepted(allowedPaymentMethods);
  const expressConfig = useMemo(
    () =>
      expressAvailable && cdekSellerId
        ? {
            items: activeSummary.selectedLines.map((line) => ({
              productId: line.productId,
              quantity: line.quantity,
            })),
            recipientName: String(sessionUser?.userFullName ?? ""),
            recipientPhone: String(sessionUser?.userPhoneNumber ?? ""),
          }
        : null,
    [
      expressAvailable,
      cdekSellerId,
      activeSummary.selectedLines,
      sessionUser?.userFullName,
      sessionUser?.userPhoneNumber,
    ],
  );
  // Служба по отмеченным товарам (Gitorg / ЛОБО / продавец), не по всей группе.
  const checkoutProductCarrier = selectedCheckoutGroup?.deliveryCarrier ?? null;

  /**
   * Кто везёт отмеченное: курьеры Gitorg или сам продавец.
   * Паритет web `checkoutCourierDelivery` — строка для picker, не boolean группы.
   */
  const checkoutCourierDelivery = useMemo(() => {
    if (!selectedCheckoutGroup) {
      return null;
    }
    if (fulfillmentBySellerId[String(selectedCheckoutGroup.sellerId)] !== "delivery") {
      return null;
    }
    const withCourier =
      selectedCheckoutGroup.courierDelivery === true ||
      selectedCheckoutGroup.deliveryCarrier === PRODUCT_DELIVERY_CARRIER_GITORG;
    return withCourier ? "courier" : "seller";
  }, [selectedCheckoutGroup, fulfillmentBySellerId]);

  const activeSellerId = activeSellerEntry?.group.sellerId ?? "";
  const showCourierDeliveryFee =
    (Boolean(selectedCheckoutGroup?.courierDelivery) ||
      checkoutProductCarrier === PRODUCT_DELIVERY_CARRIER_GITORG) &&
    fulfillmentBySellerId[activeSellerId] === ORDER_FULFILLMENT_DELIVERY;
  const courierDeliveryFeeValue =
    deliveryFeeBySeller[activeSellerId] ?? CART_PAGE_UI.COURIER_FEE_MIN_RUB;

  // Тариф собственной доставки продавца. Считаем так, будто выбрана доставка:
  // блок с ценой форма показывает только в этом режиме. Сумму собирает функция
  // контракта, расстояние по дорогам приходит котировкой с сервера.
  const sellerDelivery = useMemo(() => {
    if (auctionCheckoutBid || !activeSellerEntry || checkoutMixedCarriers) {
      return null;
    }
    const sellerId = activeSellerEntry.group.sellerId;
    return resolveCartSellerDelivery({
      sellerGroups: [{ sellerId, lines: activeSummary.selectedLines }],
      fulfillmentBySellerId: { [sellerId]: ORDER_FULFILLMENT_DELIVERY },
      goodsTotalRub: activeSummary.selectedTotal,
    });
  }, [
    auctionCheckoutBid,
    activeSellerEntry,
    checkoutMixedCarriers,
    activeSummary.selectedLines,
    activeSummary.selectedTotal,
  ]);
  const deliveryProductIds = useMemo(
    () => activeSummary.selectedLines.map((line) => line.productId),
    [activeSummary.selectedLines],
  );

  const handleOpenAuctionCheckout = (bid: MyPriceOfferBid) => {
    setSubmitState({ isSubmitting: false, error: "", success: "" });
    setAuctionCheckoutBid(bid);
  };

  /** Ключ группы: у продавца их две, если в корзине есть его товары за баллы. */
  const openSellerCart = (cartGroupId: string) => {
    setAuctionCheckoutBid(null);
    setSubmitState({ isSubmitting: false, error: "", success: "" });
    setActiveSellerCartId(cartGroupId);
  };

  const closeSellerCart = () => {
    setGroupOrderId(null);
    setSubmitState({ isSubmitting: false, error: "", success: "" });
    setActiveSellerCartId(null);
  };

  const handleSellerFulfillmentChange = useCallback(
    (method: OrderFulfillmentMethod) => {
      const sellerId = activeSellerEntry?.group.sellerId;
      if (!sellerId) return;
      // Ключ — sellerId (как web), не cartGroupId: иначе resolveCartFulfillment
      // не видит выбор и Gitorg-плашка/fee не включаются.
      setChosenFulfillmentBySeller((prev) =>
        prev[sellerId] === method ? prev : { ...prev, [sellerId]: method },
      );
    },
    [activeSellerEntry?.group.sellerId],
  );

  const chooseDeliveryFee = useCallback((sellerId: string, feeRub: number) => {
    const clamped = Math.max(CART_PAGE_UI.COURIER_FEE_MIN_RUB, feeRub);
    setDeliveryFeeBySeller((prev) =>
      prev[sellerId] === clamped ? prev : { ...prev, [sellerId]: clamped },
    );
  }, []);

  const handleAuctionCheckoutSubmit = async (payload: {
    fulfillmentMethod: OrderFulfillmentMethod;
    deliveryAddress: string;
    deliveryAddressFlat: string;
    paymentMethod: OrderPaymentMethod;
    pickupSelections?: Array<{ productId: string; pickupLocationId: string }>;
  }) => {
    if (!auctionCheckoutBid) {
      return;
    }
    setSubmitState({ isSubmitting: true, error: "", success: "" });
    try {
      await createOrderMutation.mutateAsync({
        items: [
          {
            productId: auctionCheckoutBid.productId,
            quantity: 1,
          },
        ],
        priceOfferId: auctionCheckoutBid._id,
        fulfillmentMethod: payload.fulfillmentMethod,
        deliveryAddress: payload.deliveryAddress,
        deliveryAddressFlat: payload.deliveryAddressFlat,
        paymentMethod: payload.paymentMethod,
        pickupSelections: payload.pickupSelections,
      });
      setAuctionCheckoutBid(null);
      setSubmitState({
        isSubmitting: false,
        error: "",
        success: CART_AUCTION_UI.ORDER_PLACED,
      });
      await Promise.all([
        mine.refetch(),
        queryClient.invalidateQueries({ queryKey: priceOfferQueryKeys.myBids() }),
        queryClient.invalidateQueries({ queryKey: orderQueryKeys.my() }),
        queryClient.invalidateQueries({ queryKey: orderQueryKeys.myActionCount() }),
      ]);
      router.replace("/orders");
    } catch (error) {
      setSubmitState({
        isSubmitting: false,
        error: error instanceof Error ? error.message : CHECKOUT_FORM_UI.ERROR_GENERIC,
        success: "",
      });
    }
  };

  const handleCheckoutSubmit = async (payload: {
    fulfillmentMethod: OrderFulfillmentMethod;
    deliveryAddress: string;
    deliveryAddressFlat: string;
    paymentMethod: OrderPaymentMethod;
    pickupSelections?: Array<{ productId: string; pickupLocationId: string }>;
    cdekShipment?: CdekOrderSelection;
    yandexDeliveryShipment?: YandexDeliveryOrderSelection;
    yandexExpressShipment?: { recipient: { name: string; phone: string } };
    deliveryAddressGeo?: { lat: number; lon: number } | null;
  }) => {
    setSubmitState({ isSubmitting: true, error: "", success: "" });
    const orderedProductIds = activeSummary.selectedLines.map((line) => line.productId);
    try {
      await createOrderMutation.mutateAsync({
        ...(groupOrder ? { groupBuyId: groupOrder.id } : {}),
        items: activeSummary.selectedLines.map((line) => ({
          productId: line.productId,
          quantity: line.quantity,
        })),
        fulfillmentMethod: payload.fulfillmentMethod,
        // Заказ оформляется у одного продавца: способ получения — его
        // отправления, а не всего заказа «по умолчанию».
        ...(activeSellerId
          ? {
              fulfillmentBySellerId: {
                [activeSellerId]: payload.fulfillmentMethod,
              },
              ...(showCourierDeliveryFee &&
              !payload.cdekShipment &&
              !payload.yandexDeliveryShipment &&
              !payload.yandexExpressShipment
                ? {
                    deliveryFeeBySellerId: {
                      [activeSellerId]: courierDeliveryFeeValue,
                    },
                  }
                : {}),
            }
          : {}),
        deliveryAddress: payload.deliveryAddress,
        deliveryAddressFlat: payload.deliveryAddressFlat,
        paymentMethod: payload.paymentMethod,
        pickupSelections: payload.pickupSelections,
        // СДЭК везёт по договору продавца: адрес сервер возьмёт из пункта.
        ...(payload.cdekShipment ? { cdekShipment: payload.cdekShipment } : {}),
        ...(payload.yandexDeliveryShipment
          ? { yandexDeliveryShipment: payload.yandexDeliveryShipment }
          : {}),
        ...(payload.yandexExpressShipment
          ? { yandexExpressShipment: payload.yandexExpressShipment }
          : {}),
        // Точка адреса — как сайт: курьер едет к подъезду, а не к середине улицы.
        ...(payload.deliveryAddressGeo
          ? { deliveryAddressGeo: payload.deliveryAddressGeo }
          : {}),
      });
      if (groupOrder) {
        setGroupOrderId(null);
        void mine.refetch();
      } else await removeItems(orderedProductIds);
      setActiveSellerCartId(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: orderQueryKeys.my() }),
        queryClient.invalidateQueries({ queryKey: orderQueryKeys.myActionCount() }),
      ]);
      router.replace("/orders");
    } catch (error) {
      setSubmitState({
        isSubmitting: false,
        error: error instanceof Error ? error.message : CHECKOUT_FORM_UI.ERROR_GENERIC,
        success: "",
      });
    }
  };

  if (!isAuthorized) {
    return (
      <View style={styles.centered}>
        <Text style={styles.message}>{CART_PAGE_UI.AUTH_REQUIRED}</Text>
        <AppButton
          label={CART_PAGE_UI.AUTH_LOGIN}
          variant="primary"
          onPress={() => router.push("/(auth)/login")}
        />
      </View>
    );
  }

  if (cartQuery.isPending || productsQuery.isPending) {
    return <ScreenLoadingState message={CART_PAGE_UI.LOADING} />;
  }

  if (cartQuery.isError) {
    return (
      <ScreenErrorState
        message={formatApiErrorMessage(
          cartQuery.error,
          API_CLIENT_UI.FETCH_CART_FALLBACK,
        )}
        onRetry={() => cartQuery.refetch()}
      />
    );
  }

  if (productsQuery.isError) {
    return (
      <ScreenErrorState
        message={formatApiErrorMessage(
          productsQuery.error,
          CART_PAGE_UI.PRODUCTS_LOAD_ERROR,
        )}
        onRetry={() => productsQuery.refetch()}
      />
    );
  }

  if (lines.length === 0 && auctionBids.length === 0 && groups.length === 0) {
    return (
      <View style={styles.centered}>
        <Text style={styles.message}>{CART_PAGE_UI.EMPTY}</Text>
        <AppButton
          label={CART_PAGE_UI.GO_TO_CATALOG}
          variant="primary"
          onPress={() => router.push("/(tabs)")}
        />
      </View>
    );
  }

  if (visibleLines.length === 0 && auctionBids.length === 0 && groups.length === 0) {
    return (
      <View style={styles.centered}>
        <Text style={styles.message}>
          {CART_PAGE_UI.CHECKOUT_BLOCKED_ALL_UNAVAILABLE}
        </Text>
        <AppButton
          label={CART_PAGE_UI.CLEAR_ALL}
          variant="contrast"
          onPress={() => clearCart()}
          disabled={isUpdating}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={[styles.container, centeredContentStyle]}>
        <ScrollView
          style={styles.container}
          // Форма оформления стоит на странице: тап по кнопке не должен
          // уходить на закрытие клавиатуры, поле — не прятаться под ней.
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={[
            styles.list,
            {
              paddingTop: contentPaddingTop + 8,
              paddingBottom: bottomNavLayoutHeight + 24,
            },
          ]}
          refreshControl={
            <ThemedRefreshControl
              refreshing={
                cartQuery.isRefetching ||
                productsQuery.isRefetching ||
                acceptedBidsQuery.isRefetching
              }
              onRefresh={handleRefresh}
            />
          }
        >
          {activeSellerEntry ? (
            <>
              <Pressable
                style={sellerListStyles.backRow}
                onPress={closeSellerCart}
                accessibilityRole="button"
                hitSlop={8}
              >
                <Feather name="chevron-left" size={18} color={theme.colors.text} />
                <Text style={sellerListStyles.backText}>
                  {CART_PAGE_UI.BACK_TO_SELLERS}
                </Text>
              </Pressable>

              <CartFulfillmentSection
                key={activeSellerEntry.group.cartGroupId || "unknown-seller"}
                title={
                  activeSellerEntry.group.paidWithLoyaltyPoints
                    ? `${
                        activeSellerEntry.group.sellerName.trim() ||
                        CART_PAGE_UI.SECTION_SELLER_FALLBACK
                      } · ${CART_PAGE_UI.POINTS_GROUP_SUFFIX}`
                    : activeSellerEntry.group.sellerName.trim() ||
                      CART_PAGE_UI.SECTION_SELLER_FALLBACK
                }
                note={checkoutMixedCarriers ? CART_PAGE_UI.MIXED_CARRIERS_NOTE : null}
                fixedOrder={Boolean(groupOrder)}
                lines={activeSellerEntry.group.lines}
                selectedCount={selectedCountIn(activeSellerEntry.productIds)}
                areAllSelected={areAllSelectedIn(activeSellerEntry.productIds)}
                onToggleAll={() => toggleAllIn(activeSellerEntry.productIds)}
                isLineSelected={isLineSelected}
                onToggleSelected={toggleLine}
              >
                {/* Оформление прямо на странице, как на сайте: способ получения,
                    адрес, оплата, итог и «Оформить». */}
                <View style={fulfillmentStyles.checkoutForm}>
                  <CheckoutForm
                    key={sessionUser?._id != null ? String(sessionUser._id) : "guest"}
                    defaultUser={sessionUser}
                    pickupGroups={pickupGroups}
                    // «Доставка» доступна и тогда, когда у продавца есть только СДЭК.
                    deliveryAvailable={
                      deliveryAvailable ||
                      cdekAvailable ||
                      yandexAvailable ||
                      expressAvailable
                    }
                    pickupAvailable={pickupAvailable}
                    allowedPaymentMethods={allowedPaymentMethods}
                    cardPrepaidAvailable={cardPrepaidAvailable}
                    paidWithLoyaltyPoints={isPointsCheckout}
                    sellerDeliveryAvailable={deliveryAvailable}
                    cdek={cdekConfig}
                    yandex={yandexConfig}
                    express={expressConfig}
                    courierDelivery={checkoutCourierDelivery}
                    productCarrier={checkoutProductCarrier}
                    sellerDelivery={sellerDelivery}
                    deliveryProductIds={deliveryProductIds}
                    goodsTotalRub={activeSellerEntry.summary.selectedTotal}
                    initialFulfillmentMethod={
                      fulfillmentBySellerId[activeSellerEntry.group.sellerId] ?? null
                    }
                    onFulfillmentMethodChange={handleSellerFulfillmentChange}
                    isSubmitting={submitState.isSubmitting}
                    submitError={submitState.error}
                    submitSuccess={submitState.success}
                    isDisabled={!canCheckoutActive}
                    showHeading={false}
                    fulfillmentCardsLayout
                    onSubmit={handleCheckoutSubmit}
                    renderFooter={(footer) => (
                      <CartCheckoutDock
                        summary={activeSellerEntry.summary}
                        pointsTotal={
                          isPointsCheckout
                            ? activeSellerEntry.summary.selectedPointsTotal
                            : null
                        }
                        canCheckout={canCheckoutActive}
                        deliveryCost={footer.deliveryCost}
                        courierFee={
                          showCourierDeliveryFee ? (
                            <CartCourierDeliveryFee
                              value={courierDeliveryFeeValue}
                              disabled={footer.isSubmitting || isUpdating}
                              onChange={(next) =>
                                chooseDeliveryFee(activeSellerId, next)
                              }
                            />
                          ) : null
                        }
                        courierFeeRub={
                          showCourierDeliveryFee ? courierDeliveryFeeValue : null
                        }
                        error={footer.error}
                        success={footer.success}
                        isSubmitting={footer.isSubmitting}
                        submitDisabled={footer.submitDisabled || isUpdating}
                        onSubmit={footer.submit}
                      />
                    )}
                  />
                </View>
              </CartFulfillmentSection>
            </>
          ) : (
            <>
              {groups.map((g) => {
                const product = groupProducts?.find(
                  (p) => String(p._id) === g.productId,
                );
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

              <CartSellerList entries={sellerEntries} onOpenSeller={openSellerCart} />
            </>
          )}
        </ScrollView>
      </View>

      <CheckoutSheetModal
        visible={auctionCheckoutBid != null}
        defaultUser={sessionQuery.data?.user}
        pickupGroups={pickupGroups}
        deliveryAvailable={deliveryAvailable}
        pickupAvailable={pickupAvailable}
        allowedPaymentMethods={allowedPaymentMethods}
        cardPrepaidAvailable={cardPrepaidAvailable}
        isSubmitting={submitState.isSubmitting}
        submitError={submitState.error}
        submitSuccess={submitState.success}
        onClose={() => setAuctionCheckoutBid(null)}
        onSubmit={handleAuctionCheckoutSubmit}
      />
    </View>
  );
}
