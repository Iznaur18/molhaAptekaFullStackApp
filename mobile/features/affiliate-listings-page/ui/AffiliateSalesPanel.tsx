import { formatPriceRub } from "@izibuy/shared-lib";
import { Text, View } from "react-native";

import { useMyAffiliateSalesQuery } from "@/entities/user/model/useMyAffiliateSalesQuery";
import { AffiliateDealCard } from "@/features/affiliate-listings-page/ui/AffiliateDealCard";
import { AFFILIATE_SALES_UI } from "@/shared/config";
import { useAffiliateListingsPageStyles } from "@/shared/theme/affiliateListingsPageStyles";
import { ScreenErrorState, ScreenLoadingState } from "@/shared/ui/ScreenStates";

type AffiliateSalesPanelProps = {
  enabled?: boolean;
};

export const AffiliateSalesPanel = ({ enabled = true }: AffiliateSalesPanelProps) => {
  const styles = useAffiliateListingsPageStyles();
  const salesQuery = useMyAffiliateSalesQuery({ enabled });

  if (!enabled) {
    return null;
  }

  if (salesQuery.isLoading) {
    return <ScreenLoadingState message={AFFILIATE_SALES_UI.LOADING} />;
  }

  if (salesQuery.isError) {
    return (
      <ScreenErrorState
        message={
          salesQuery.error instanceof Error
            ? salesQuery.error.message
            : AFFILIATE_SALES_UI.LOAD_ERROR
        }
        onRetry={() => void salesQuery.refetch()}
      />
    );
  }

  const rows = salesQuery.data?.rows ?? [];

  return (
    <View style={styles.card} accessibilityLabel={AFFILIATE_SALES_UI.TITLE}>
      <Text style={styles.title}>{AFFILIATE_SALES_UI.TITLE}</Text>
      <Text style={styles.hint}>{AFFILIATE_SALES_UI.HINT}</Text>
      {rows.length === 0 ? (
        <Text style={styles.empty}>{AFFILIATE_SALES_UI.EMPTY}</Text>
      ) : (
        <View style={styles.list}>
          {rows.map((row) => {
            const isRubDebt = row.payoutMode === "rubDebt";
            const statusLabel =
              row.status === "paid" && isRubDebt
                ? AFFILIATE_SALES_UI.STATUS_RUB_DEBT
                : row.status in AFFILIATE_SALES_UI.STATUS
                  ? AFFILIATE_SALES_UI.STATUS[
                      row.status as keyof typeof AFFILIATE_SALES_UI.STATUS
                    ]
                  : row.status;
            return (
              <AffiliateDealCard
                key={`${row.orderId}-${row.orderItemId}`}
                title={row.productName}
                titleHref={row.productId ? `/product/${row.productId}` : null}
                status={row.status}
                statusLabel={statusLabel}
                facts={[
                  {
                    label: AFFILIATE_SALES_UI.PARTNER,
                    value: row.partnerName || AFFILIATE_SALES_UI.NAME_FALLBACK,
                    href: row.partnerUserId ? `/user/${row.partnerUserId}` : null,
                  },
                  {
                    label: AFFILIATE_SALES_UI.BUYER,
                    value: row.buyerName || AFFILIATE_SALES_UI.NAME_FALLBACK,
                    href: row.buyerUserId ? `/user/${row.buyerUserId}` : null,
                  },
                  ...(row.status === "paid"
                    ? [
                        {
                          label: isRubDebt
                            ? AFFILIATE_SALES_UI.AMOUNT_RUB_DEBT
                            : AFFILIATE_SALES_UI.AMOUNT,
                          value: isRubDebt
                            ? formatPriceRub(row.amount)
                            : `${row.amount} баллов`,
                          accent: true,
                        },
                        {
                          label: AFFILIATE_SALES_UI.PERCENT,
                          value:
                            row.percentUsed == null
                              ? AFFILIATE_SALES_UI.NAME_FALLBACK
                              : `${row.percentUsed}%`,
                        },
                      ]
                    : []),
                ]}
                dateLabel={`${AFFILIATE_SALES_UI.DATE} ${
                  row.createdAt
                    ? new Date(row.createdAt).toLocaleDateString("ru-RU")
                    : AFFILIATE_SALES_UI.NAME_FALLBACK
                }`}
              />
            );
          })}
        </View>
      )}
    </View>
  );
};
