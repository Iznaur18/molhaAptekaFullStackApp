import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useAffiliateListingsPageStyles } from "@/shared/theme/affiliateListingsPageStyles";

const STATUS_TONE: Record<string, "paid" | "pending" | "skipped"> = {
  paid: "paid",
  pending: "pending",
  skipped_no_program: "skipped",
  skipped_antifraud: "skipped",
};

type AffiliateDealFact = {
  label: string;
  value: string;
  accent?: boolean;
  /** Expo route, например `/user/:id`. */
  href?: string | null;
};

type AffiliateDealCardProps = {
  title: string;
  /** Expo route, например `/product/:id`. */
  titleHref?: string | null;
  status?: string;
  statusLabel?: string;
  facts: readonly AffiliateDealFact[];
  dateLabel: string;
};

/** web `.affiliate-listings-page__deal` */
export const AffiliateDealCard = ({
  title,
  titleHref,
  status,
  statusLabel,
  facts,
  dateLabel,
}: AffiliateDealCardProps) => {
  const styles = useAffiliateListingsPageStyles();
  const router = useRouter();
  const tone = status ? STATUS_TONE[status] : undefined;

  const titleNode = (
    <Text
      style={[styles.dealTitle, titleHref ? styles.dealTitleLink : null]}
      numberOfLines={2}
    >
      {title}
    </Text>
  );

  return (
    <View style={styles.deal}>
      <View style={styles.dealHead}>
        {titleHref ? (
          <Pressable
            accessibilityRole="link"
            onPress={() => {
              router.push(titleHref as never);
            }}
            style={{ flex: 1, minWidth: 0 }}
          >
            {titleNode}
          </Pressable>
        ) : (
          titleNode
        )}
        {statusLabel ? (
          <Text
            style={[
              styles.dealStatus,
              tone === "paid" ? styles.dealStatusPaid : null,
              tone === "pending" ? styles.dealStatusPending : null,
              tone === "skipped" ? styles.dealStatusSkipped : null,
            ]}
          >
            {statusLabel}
          </Text>
        ) : null}
      </View>
      <View style={styles.dealFacts}>
        {facts.map((fact) => {
          const valueStyle = [
            styles.dealFactValue,
            fact.accent ? styles.dealFactValueAccent : null,
            fact.href ? styles.dealFactValueLink : null,
          ];
          return (
            <View key={fact.label} style={styles.dealFact}>
              <Text style={styles.dealFactLabel}>{fact.label}</Text>
              {fact.href ? (
                <Pressable
                  accessibilityRole="link"
                  onPress={() => {
                    router.push(fact.href as never);
                  }}
                >
                  <Text style={valueStyle} numberOfLines={1}>
                    {fact.value}
                  </Text>
                </Pressable>
              ) : (
                <Text style={valueStyle} numberOfLines={1}>
                  {fact.value}
                </Text>
              )}
            </View>
          );
        })}
      </View>
      <Text style={styles.dealDate}>{dateLabel}</Text>
    </View>
  );
};
