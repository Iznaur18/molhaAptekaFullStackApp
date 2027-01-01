import { SellerGroups } from "./SellerGroups";
import { resolveOrderLineSellerId } from "@izibuy/shared-lib";
import { orderFromApiSchema } from "@molha/api-contract";
import { useFocusEffect } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import type { z } from "zod";
import { Text, View } from "react-native";
import { ThemedRefreshControl } from "@/shared/ui/ThemedRefreshControl";

import {
  useIssueHandoverCodeMutation,
  useReplaceShipmentCourierMutation,
  useSetShipmentPaymentConfirmedMutation,
} from "@/entities/courier/model/useCourierQueries";
import { getOrderItemIndex } from "@/entities/order/lib/getOrderItemIndex";
import { filterMySales } from "@/entities/order/lib/filterMySales";
import { resolveOrderLineProductId } from "@/entities/order/lib/resolveOrderLineProductId";
import {
  ORDER_STATUS_CANCELLED,
  ORDER_STATUS_DELIVERED,
  ORDER_STATUS_RETURNED,
  ORDER_STATUS_SHIPPED,
} from "@/entities/order/model/constants";
import {
  isMyOrdersListGroupFilter,
  MY_ORDERS_LIST_FILTER_IN_PROGRESS,
} from "@/entities/order/model/myOrdersListFilters";
import { useMySalesQuery } from "@/entities/order/model/useMySalesQuery";
import { useOrderMutations } from "@/entities/order/model/useOrderMutations";
import { OrderCard, orderShipmentActionKey } from "@/entities/order/ui/OrderCard";
import { useAuthSessionQuery } from "@/entities/session/model/useAuthSessionQuery";
import { useIsAuthorized } from "@/entities/session/model/useIsAuthorized";
import { normalizeTotalSalesCount } from "@/entities/user/lib/formatSearchRowTotalSales";
import { MySalesPageToolbar } from "@/features/my-sales-page/ui/MySalesPageToolbar";
import { useProfileAccountNestedListScroll } from "@/features/profile-tab/model/ProfileAccountScrollContext";
import { ProfileAccountList } from "@/features/profile-tab/ui/ProfileAccountList";
import { ProfileMobileNavSheet } from "@/features/profile-tab/ui/ProfileMobileNavSheet";
import { ProfileMobileSectionToggle } from "@/features/profile-tab/ui/ProfileMobileSectionToggle";
import { orderQueryKeys } from "@/shared/api";
import {
  API_CLIENT_UI,
  AUTH_UI,
  MY_PROFILE_PAGE_UI,
  MY_SALES_PAGE_UI,
} from "@/shared/config";
import { formatApiErrorMessage } from "@/shared/lib";
import { useDebouncedValue } from "@/shared/lib/useDebouncedValue";
import { useProfileAdaptiveLayout } from "@/shared/model/useProfileAdaptiveLayout";
import { useScreenLayout } from "@/shared/model/useScreenLayout";
import { useMySalesPageStyles } from "@/shared/theme/mySalesPageStyles";
import { AppButton } from "@/shared/ui/AppButton";
import { ScreenErrorState, ScreenLoadingState } from "@/shared/ui/ScreenStates";

type OrderRecord = z.infer<typeof orderFromApiSchema>;

const EMPTY_ORDERS: OrderRecord[] = [];

const resolveSaleSellerId = (order: OrderRecord | undefined) =>
  order?.items?.length ? resolveOrderLineSellerId(order.items[0]) : "";

export const MySalesPage = () => {
  const router = useRouter();
  const styles = useMySalesPageStyles();
  const { isDrawerLayout } = useProfileAdaptiveLayout();
  const { centeredContentStyle, contentPaddingBottom } = useScreenLayout();
  const { outerScrollOwns, scrollEnabled } = useProfileAccountNestedListScroll();
  const queryClient = useQueryClient();
  const isAuthorized = useIsAuthorized();
  const sessionQuery = useAuthSessionQuery();
  const [navSheetVisible, setNavSheetVisible] = useState(false);
  // Паритет web: по умолчанию «В работе».
  const [statusFilter, setStatusFilter] = useState(MY_ORDERS_LIST_FILTER_IN_PROGRESS);
  const [attentionOnly, setAttentionOnly] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearchTerm = useDebouncedValue(
    searchTerm,
    MY_SALES_PAGE_UI.SEARCH_DEBOUNCE_MS,
  );
  const isSearchPending = searchTerm !== debouncedSearchTerm;
  const hasSearchQuery = debouncedSearchTerm.trim() !== "";

  // Группу статусов считает приложение, серверу уходит только точный статус
  // (он групп не знает и отклонил бы «done» как незнакомый статус).
  const isGroupFilter = isMyOrdersListGroupFilter(statusFilter);
  const serverStatusFilter = isGroupFilter ? "" : statusFilter;

  const salesParams = useMemo(
    () => ({
      ...(serverStatusFilter ? { status: serverStatusFilter } : {}),
      ...(hasSearchQuery ? { search: debouncedSearchTerm.trim() } : {}),
    }),
    [serverStatusFilter, hasSearchQuery, debouncedSearchTerm],
  );

  const salesQuery = useMySalesQuery({
    status: salesParams.status,
    search: salesParams.search,
    enabled: isAuthorized,
  });
  const {
    cancelItemMutation,
    shipItemMutation,
    deliverItemMutation,
    advanceShipmentMutation,
    returnItemMutation,
    cancelShipmentMutation,
  } = useOrderMutations();
  const issueCodeMutation = useIssueHandoverCodeMutation();
  const replaceCourierMutation = useReplaceShipmentCourierMutation();
  const confirmPaymentMutation = useSetShipmentPaymentConfirmedMutation();
  const [pendingActionKey, setPendingActionKey] = useState<string | null>(null);
  const [itemActionErrors, setItemActionErrors] = useState<Record<string, string>>({});
  const [issuedCodes, setIssuedCodes] = useState<Record<string, string>>({});

  const sellerTotalSalesCount = useMemo(
    () => normalizeTotalSalesCount(sessionQuery.data?.user?.totalSalesCount),
    [sessionQuery.data?.user?.totalSalesCount],
  );

  const serverOrders = salesQuery.data?.orders ?? EMPTY_ORDERS;
  const filteredOrders = useMemo(
    () => filterMySales(serverOrders, { statusFilter, attentionOnly }),
    [serverOrders, statusFilter, attentionOnly],
  );

  const totalVisible = filteredOrders.length;
  const hasClientFilters = isGroupFilter || attentionOnly;
  const hasFilters = Boolean(serverStatusFilter) || hasSearchQuery || hasClientFilters;

  useFocusEffect(
    useCallback(() => {
      if (isAuthorized) {
        void salesQuery.refetch();
      }
    }, [isAuthorized, salesQuery.refetch]),
  );

  const invalidateSalesQueues = useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: orderQueryKeys.salesActionCount(),
    });
  }, [queryClient]);

  const handleRefresh = useCallback(async () => {
    await salesQuery.refetch();
    await invalidateSalesQueues();
  }, [salesQuery, invalidateSalesQueues]);

  /** «Нужно действие» — отдельно от статуса: включая его, статус сбрасываем. */
  const handleAttentionOnlyChange = useCallback((value: boolean) => {
    setAttentionOnly(value);
    if (value) {
      setStatusFilter("");
    }
  }, []);

  const patchSalesCaches = useCallback(
    (updater: (orders: OrderRecord[]) => OrderRecord[]) => {
      for (const params of [salesParams, {}]) {
        queryClient.setQueryData(orderQueryKeys.sales(params), (old) => {
          if (!old || typeof old !== "object" || !("orders" in old)) {
            return old;
          }
          const page = old as { orders: OrderRecord[] };
          return {
            ...page,
            orders: updater(page.orders),
          };
        });
      }
    },
    [queryClient, salesParams],
  );

  const runSellerAction = async ({
    orderId,
    itemIndex,
    optimisticStatus,
    mutate,
  }: {
    orderId: string;
    itemIndex: number;
    optimisticStatus: string;
    mutate: () => Promise<OrderRecord>;
  }) => {
    const actionKey = `${orderId}:${itemIndex}`;
    setPendingActionKey(actionKey);
    setItemActionErrors((prev) => ({ ...prev, [actionKey]: "" }));

    patchSalesCaches((prev) =>
      prev.map((order) => {
        if (order._id !== orderId) {
          return order;
        }
        const nextItems = (order.items ?? []).map((item, index) => {
          if (getOrderItemIndex(item as { itemIndex?: number }, index) !== itemIndex) {
            return item;
          }
          return { ...item, status: optimisticStatus };
        });
        return { ...order, items: nextItems };
      }),
    );

    try {
      const updatedOrder = await mutate();
      patchSalesCaches((prev) =>
        prev.map((order) => (order._id === orderId ? updatedOrder : order)),
      );
      await invalidateSalesQueues();
      void handleRefresh();
    } catch (error) {
      const message = formatApiErrorMessage(
        error,
        API_CLIENT_UI.UPDATE_ORDER_STATUS_FALLBACK,
      );
      setItemActionErrors((prev) => ({ ...prev, [actionKey]: message }));
      void handleRefresh();
    } finally {
      setPendingActionKey(null);
    }
  };

  const handleMarkShipped = ({
    orderId,
    itemIndex,
  }: {
    orderId: string;
    itemIndex: number;
  }) => {
    // Возвращаем промис: карточка двигает отправление позиция за позицией.
    return runSellerAction({
      orderId,
      itemIndex,
      optimisticStatus: ORDER_STATUS_SHIPPED,
      mutate: () => shipItemMutation.mutateAsync({ orderId, itemIndex }),
    });
  };

  /** Следующая ступень сборки для отправления целиком: «Принять» → «Готов…». */
  const handleAdvanceShipment = async ({
    orderId,
    nextStatus,
  }: {
    orderId: string;
    nextStatus: string;
  }) => {
    const actionKey = orderShipmentActionKey(orderId, "advance");
    setPendingActionKey(actionKey);
    setItemActionErrors((prev) => ({ ...prev, [actionKey]: "" }));
    try {
      const updatedOrder = await advanceShipmentMutation.mutateAsync({
        orderId,
        nextStatus,
      });
      patchSalesCaches((prev) =>
        prev.map((order) => (order._id === orderId ? updatedOrder : order)),
      );
      await invalidateSalesQueues();
      void handleRefresh();
    } catch (error) {
      const message = formatApiErrorMessage(
        error,
        API_CLIENT_UI.UPDATE_ORDER_STATUS_FALLBACK,
      );
      setItemActionErrors((prev) => ({ ...prev, [actionKey]: message }));
      void handleRefresh();
    } finally {
      setPendingActionKey(null);
    }
  };

  const handleMarkDelivered = ({
    orderId,
    itemIndex,
  }: {
    orderId: string;
    itemIndex: number;
  }) => {
    return runSellerAction({
      orderId,
      itemIndex,
      optimisticStatus: ORDER_STATUS_DELIVERED,
      mutate: () => deliverItemMutation.mutateAsync({ orderId, itemIndex }),
    });
  };

  /** Confirm — в OrderCard `ConfirmButton` (popover), как web. */
  const handleCancelItem = ({
    orderId,
    itemIndex,
  }: {
    orderId: string;
    itemIndex: number;
  }) => {
    void runSellerAction({
      orderId,
      itemIndex,
      optimisticStatus: ORDER_STATUS_CANCELLED,
      mutate: () => cancelItemMutation.mutateAsync({ orderId, itemIndex }),
    });
  };

  /** «Вернулся»: товар уехал и вернулся к продавцу — снова в остатке. */
  const handleMarkReturned = ({
    orderId,
    itemIndex,
  }: {
    orderId: string;
    itemIndex: number;
  }) => {
    void runSellerAction({
      orderId,
      itemIndex,
      optimisticStatus: ORDER_STATUS_RETURNED,
      mutate: () => returnItemMutation.mutateAsync({ orderId, itemIndex }),
    });
  };

  /** «Отменить заказ»: заказ покупателя целиком, пока весь он у продавца. */
  const handleCancelOrder = ({
    orderId,
    sellerId,
  }: {
    orderId: string;
    sellerId: string;
  }) => {
    void (async () => {
      const actionKey = orderShipmentActionKey(orderId, "cancel");
      setPendingActionKey(actionKey);
      setItemActionErrors((prev) => ({ ...prev, [actionKey]: "" }));
      try {
        const updatedOrder = await cancelShipmentMutation.mutateAsync({
          orderId,
          sellerId,
        });
        patchSalesCaches((prev) =>
          prev.map((order) => (order._id === orderId ? updatedOrder : order)),
        );
        await invalidateSalesQueues();
        void handleRefresh();
      } catch (error) {
        const message = formatApiErrorMessage(
          error,
          API_CLIENT_UI.UPDATE_ORDER_STATUS_FALLBACK,
        );
        setItemActionErrors((prev) => ({ ...prev, [actionKey]: message }));
        void handleRefresh();
      } finally {
        setPendingActionKey(null);
      }
    })();
  };

  /** Продавец выдаёт код курьеру — показывается один раз в карточке. */
  const handleIssueHandoverCode = async ({ orderId }: { orderId: string }) => {
    const actionKey = orderShipmentActionKey(orderId, "shipment");
    setPendingActionKey(actionKey);
    setItemActionErrors((prev) => ({ ...prev, [actionKey]: "" }));
    try {
      const order = filteredOrders.find((row) => row._id === orderId);
      const sellerId = resolveSaleSellerId(order);
      const result = await issueCodeMutation.mutateAsync({ orderId, sellerId });
      const code = String(result.code ?? "").trim();
      if (code) {
        setIssuedCodes((prev) => ({ ...prev, [orderId]: code }));
      }
    } catch (error) {
      setItemActionErrors((prev) => ({
        ...prev,
        [actionKey]: formatApiErrorMessage(
          error,
          API_CLIENT_UI.UPDATE_ORDER_STATUS_FALLBACK,
        ),
      }));
    } finally {
      setPendingActionKey(null);
    }
  };

  /** Продавец подтверждает перевод «картой при получении». */
  const handleConfirmPayment = async ({ orderId }: { orderId: string }) => {
    const actionKey = orderShipmentActionKey(orderId, "shipment");
    setPendingActionKey(actionKey);
    setItemActionErrors((prev) => ({ ...prev, [actionKey]: "" }));
    try {
      const order = filteredOrders.find((row) => row._id === orderId);
      const sellerId = resolveSaleSellerId(order);
      await confirmPaymentMutation.mutateAsync({
        orderId,
        sellerId,
        confirmed: true,
      });
      await invalidateSalesQueues();
      void handleRefresh();
    } catch (error) {
      setItemActionErrors((prev) => ({
        ...prev,
        [actionKey]: formatApiErrorMessage(
          error,
          API_CLIENT_UI.UPDATE_ORDER_STATUS_FALLBACK,
        ),
      }));
      void handleRefresh();
    } finally {
      setPendingActionKey(null);
    }
  };

  /** Отказ от назначенного курьера — заказ снова в общий список. */
  const handleReplaceCourier = async ({ orderId }: { orderId: string }) => {
    const actionKey = orderShipmentActionKey(orderId, "shipment");
    setPendingActionKey(actionKey);
    setItemActionErrors((prev) => ({ ...prev, [actionKey]: "" }));
    try {
      const order = filteredOrders.find((row) => row._id === orderId);
      const sellerId = resolveSaleSellerId(order);
      const result = await replaceCourierMutation.mutateAsync({ orderId, sellerId });
      const updatedOrder = result.order as OrderRecord | undefined;
      if (updatedOrder?._id) {
        patchSalesCaches((prev) =>
          prev.map((row) => (row._id === orderId ? updatedOrder : row)),
        );
      }
      setIssuedCodes((prev) => {
        if (!(orderId in prev)) return prev;
        const next = { ...prev };
        delete next[orderId];
        return next;
      });
      await invalidateSalesQueues();
      void handleRefresh();
    } catch (error) {
      setItemActionErrors((prev) => ({
        ...prev,
        [actionKey]: formatApiErrorMessage(
          error,
          API_CLIENT_UI.UPDATE_ORDER_STATUS_FALLBACK,
        ),
      }));
      void handleRefresh();
    } finally {
      setPendingActionKey(null);
    }
  };

  const handleProductClick = useCallback(
    (item: unknown) => {
      const productId = resolveOrderLineProductId(item);
      if (!productId) {
        return;
      }
      router.push({ pathname: "/product/[id]", params: { id: productId } });
    },
    [router],
  );

  const handleBuyerNameClick = useCallback(
    (userId: string) => {
      router.push({ pathname: "/user/[id]", params: { id: userId } });
    },
    [router],
  );

  const emptyMessage = hasSearchQuery
    ? MY_SALES_PAGE_UI.EMPTY_BY_SEARCH
    : hasFilters
      ? MY_SALES_PAGE_UI.EMPTY_BY_FILTER
      : MY_SALES_PAGE_UI.EMPTY;

  const listHeader = (
    <View style={styles.header}>
      <ProfileMobileSectionToggle
        activeLabel={MY_PROFILE_PAGE_UI.TAB_MY_SALES}
        onPress={() => setNavSheetVisible(true)}
      />
      <MySalesPageToolbar
        totalSalesCount={sellerTotalSalesCount}
        statusFilter={statusFilter}
        attentionOnly={attentionOnly}
        onStatusFilterChange={(value) => {
          setStatusFilter(value);
          setAttentionOnly(false);
        }}
        onAttentionOnlyChange={handleAttentionOnlyChange}
        searchTerm={searchTerm}
        onSearchTermChange={setSearchTerm}
        isSearchPending={isSearchPending}
      />
      <SellerGroups userId={sessionQuery.data?.user?._id} />
      {totalVisible > 0 && attentionOnly ? (
        <Text style={styles.filterHint}>{MY_SALES_PAGE_UI.ATTENTION_FILTER_HINT}</Text>
      ) : null}
      {totalVisible === 0 ? (
        <Text style={styles.emptyState} accessibilityRole="text">
          {emptyMessage}
        </Text>
      ) : null}
    </View>
  );

  if (!isAuthorized) {
    return (
      <View style={styles.centered}>
        <Text style={styles.hint}>{MY_SALES_PAGE_UI.LOGIN_HINT}</Text>
        <AppButton
          label={AUTH_UI.LOGIN_BUTTON}
          variant="primary"
          onPress={() => router.push("/(auth)/login")}
        />
      </View>
    );
  }

  if (salesQuery.isPending) {
    return <ScreenLoadingState message={MY_SALES_PAGE_UI.LOADING} />;
  }

  if (salesQuery.isError) {
    return (
      <ScreenErrorState
        message={formatApiErrorMessage(
          salesQuery.error,
          MY_SALES_PAGE_UI.FETCH_FALLBACK,
        )}
        onRetry={() => salesQuery.refetch()}
      />
    );
  }

  return (
    <>
      <ProfileAccountList
        data={filteredOrders}
        keyExtractor={(order) => order._id}
        style={[
          styles.container,
          scrollEnabled ? styles.listFlex : null,
          scrollEnabled ? centeredContentStyle : null,
        ]}
        contentContainerStyle={[
          styles.list,
          !isDrawerLayout ? styles.listInAccountShell : null,
          { paddingBottom: outerScrollOwns ? 0 : contentPaddingBottom },
        ]}
        refreshControl={
          <ThemedRefreshControl
            refreshing={salesQuery.isRefetching}
            onRefresh={() => {
              void handleRefresh();
            }}
          />
        }
        ListHeaderComponent={listHeader}
        renderItem={({ item, index }) => (
          <View style={index === 0 ? styles.listItemFirst : styles.listItem}>
            <OrderCard
              order={item}
              style={styles.orderCardInList}
              compact
              attentionRole="seller"
              showBuyer
              onBuyerNameClick={handleBuyerNameClick}
              onCourierNameClick={handleBuyerNameClick}
              onProductClick={handleProductClick}
              onMarkShipped={handleMarkShipped}
              onMarkDelivered={handleMarkDelivered}
              onAdvanceShipment={handleAdvanceShipment}
              onCancelItem={handleCancelItem}
              onMarkReturned={handleMarkReturned}
              onCancelOrder={handleCancelOrder}
              onIssueHandoverCode={handleIssueHandoverCode}
              onReplaceCourier={handleReplaceCourier}
              onConfirmPayment={handleConfirmPayment}
              issuedHandoverCode={issuedCodes[item._id] ?? ""}
              pendingActionKey={pendingActionKey}
              itemActionErrors={itemActionErrors}
            />
          </View>
        )}
      />

      <ProfileMobileNavSheet
        visible={navSheetVisible}
        activeSectionId="my-sales"
        onClose={() => setNavSheetVisible(false)}
        onOverviewPress={() => router.replace("/(tabs)/me")}
      />
    </>
  );
};
