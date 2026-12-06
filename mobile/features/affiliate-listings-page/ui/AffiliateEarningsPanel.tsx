import { formatPriceRub } from "@izibuy/shared-lib";
import { useQuery } from "@tanstack/react-query";
import { Text, View } from "react-native";

import { fetchMyAffiliateEarnings } from "@/entities/user/api/affiliateProgram";
import { AffiliateDealCard } from "@/features/affiliate-listings-page/ui/AffiliateDealCard";
import { AFFILIATE_LISTINGS_PAGE_UI, AFFILIATE_SALES_UI } from "@/shared/config";
import { useAffiliateListingsPageStyles } from "@/shared/theme/affiliateListingsPageStyles";
import { ScreenErrorState, ScreenLoadingState } from "@/shared/ui/ScreenStates";

type AffiliateEarningsPanelProps = {
  enabled?: boolean;
};

export const AffiliateEarningsPanel = ({
  enabled = true,
}: AffiliateEarningsPanelProps) => {
  const styles = useAffiliateListingsPageStyles();

  const earningsQuery = useQuery({
    queryKey: ["user", "me", "affiliate-earnings"],
    queryFn: fetchMyAffiliateEarnings,
    enabled,
  });

  if (!enabled) {
    return null;
  }

  if (earningsQuery.isLoading) {
    return <ScreenLoadingState message={AFFILIATE_LISTINGS_PAGE_UI.LOADING} />;
  }

  if (earningsQuery.isError) {
    return (
      <ScreenErrorState
        message={
          earningsQuery.error instanceof Error
            ? earningsQuery.error.message
            : AFFILIATE_LISTINGS_PAGE_UI.LOAD_ERROR
        }
      />
    );
  }

  const earnings = earningsQuery.data;

  return (
    <View style={styles.card} accessibilityLabel={AFFILIATE_LISTINGS_PAGE_UI.ARIA}>
      <Text style={styles.title}>{AFFILIATE_LISTINGS_PAGE_UI.EARNINGS_TITLE}</Text>
      {(earnings?.rows?.length ?? 0) === 0 ? (
        <Text style={styles.empty}>{AFFILIATE_LISTINGS_PAGE_UI.EARNINGS_EMPTY}</Text>
      ) : (
        <View style={styles.list}>
          {earnings?.rows.map((row, index) => {
            const isRubDebt = row.payoutMode === "rubDebt";
            return (
              <AffiliateDealCard
                key={row.sourceId ?? `${row.orderId}-${row.paidAt}-${index}`}
                title={row.productName || AFFILIATE_LISTINGS_PAGE_UI.EARNINGS_PRODUCT}
                titleHref={row.productId ? `/product/${row.productId}` : null}
                status="paid"
                statusLabel={
                  isRubDebt
                    ? AFFILIATE_SALES_UI.STATUS_RUB_DEBT
                    : AFFILIATE_SALES_UI.STATUS.paid
                }
                facts={[
                  {
                    label: AFFILIATE_SALES_UI.SELLER,
                    value: row.sellerName || AFFILIATE_SALES_UI.NAME_FALLBACK,
                    href: row.sellerUserId ? `/user/${row.sellerUserId}` : null,
                  },
                  {
                    label: AFFILIATE_SALES_UI.BUYER,
                    value: row.buyerName || AFFILIATE_SALES_UI.NAME_FALLBACK,
                    href: row.buyerUserId ? `/user/${row.buyerUserId}` : null,
                  },
                  {
                    label: isRubDebt
                      ? AFFILIATE_LISTINGS_PAGE_UI.EARNINGS_AMOUNT_RUB_DEBT
                      : AFFILIATE_LISTINGS_PAGE_UI.EARNINGS_AMOUNT,
                    value: isRubDebt
                      ? formatPriceRub(row.amount)
                      : `${row.amount} баллов`,
                    accent: true,
                  },
                  {
                    label: AFFILIATE_LISTINGS_PAGE_UI.EARNINGS_PERCENT,
                    value:
                      row.percentUsed == null
                        ? AFFILIATE_SALES_UI.NAME_FALLBACK
                        : `${row.percentUsed}%`,
                  },
                ]}
                dateLabel={
                  row.paidAt
                    ? new Date(row.paidAt).toLocaleString("ru-RU")
                    : AFFILIATE_SALES_UI.NAME_FALLBACK
                }
              />
            );
          })}
        </View>
      )}
    </View>
  );
};
