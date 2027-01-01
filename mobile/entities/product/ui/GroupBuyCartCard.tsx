import { resolveProductImageUrl } from "../lib/resolveProductImageUrl";
import { CachedProductImage } from "@/shared/ui/CachedProductImage";
import { View, Text, Pressable, StyleSheet } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import type { Round } from "./GroupBuy";
export function GroupBuyCartCard({
  g,
  product,
  price,
  until,
  onPay,
  onDetails,
}: {
  g: Round;
  product?: unknown;
  price: string;
  until: string;
  onPay?: () => void;
  onDetails: () => void;
}) {
  const image = resolveProductImageUrl(product);
  const profile = (product as { productSeller?: { userName?: string } } | undefined)
    ?.productSeller;
  const seller = profile?.userName?.trim();
  const ready = g.phase === "ready";
  const collecting = g.phase === "collect";
  const pending = !ready && !collecting && !g.submitted;
  const status = ready
    ? "Можно оформить заказ"
    : collecting
      ? `Ждём ещё ${Math.max(0, g.tiers[g.tiers.length - 1].qty - g.units)} чел.`
      : pending
        ? "Предзаказ без оплаты"
        : "Предзаказ оформлен";
  const action = ready
    ? onPay
      ? "Перейти к оплате"
      : "Товар пока недоступен"
    : pending || collecting
      ? "Оформить"
      : "Подробнее";
  const note = ready
    ? "Доставка отдельно"
    : (collecting
        ? "Сбор до "
        : pending
          ? "Подтвердите до "
          : `Ждём предзаказы ещё от ${g.pendingCount ?? 0} чел. до `) + until;
  const amount = ready
    ? (g.qty * (g.price ?? 0)).toLocaleString("ru-RU") + " ₽"
    : price;
  const caption = ready
    ? g.qty + " шт. × " + (g.price ?? 0).toLocaleString("ru-RU") + " ₽"
    : "за штуку · предварительно";
  const { colors } = useAppTheme();
  const ok = ready || g.submitted;
  const muted = { color: colors.textMuted, fontSize: 13 };
  const bold = { color: colors.text, fontSize: 16, fontWeight: "700" as const };
  const primary = ready || pending || collecting;
  const ink = primary ? "#fff" : colors.text;
  return (
    <View
      style={{
        marginVertical: 8,
        marginHorizontal: 12,
        padding: 14,
        borderRadius: 16,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        gap: 12,
      }}
    >
      <View style={s.row}>
        <View style={s.group}>
          <MaterialIcons name="people-outline" size={18} color="#9474ec" />
          <Text style={muted}>Групповая покупка</Text>
        </View>
        <View
          style={[
            s.group,
            {
              backgroundColor: ok ? "#19b57422" : "#8964ec22",
              borderRadius: 20,
              paddingVertical: 4,
              paddingHorizontal: 10,
            },
          ]}
        >
          {ok && <MaterialIcons name="check" size={14} color="#19b574" />}
          <Text style={[bold, { fontSize: 12 }]}>{status}</Text>
        </View>
      </View>
      <View style={s.row}>
        <View
          style={{
            flexGrow: 1,
            flexBasis: 230,
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
          }}
        >
          {image ? (
            <CachedProductImage
              uri={image}
              style={{ width: 68, height: 68, borderRadius: 12 }}
            />
          ) : null}
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={bold}>{g.name}</Text>
            {seller ? (
              <View style={s.group}>
                <MaterialIcons name="storefront" size={16} color="#9474ec" />
                <Text style={[muted, { flexShrink: 1 }]}>
                  Продавец{" "}
                  <Text style={{ fontWeight: "700", color: colors.text }}>
                    {seller}
                  </Text>
                </Text>
              </View>
            ) : null}
            <Text style={muted}>
              Покупатель {g.count} из {g.tiers[g.tiers.length - 1].qty}
            </Text>
          </View>
        </View>
        <View style={{ gap: 3 }}>
          <Text style={[bold, { fontSize: 18 }]}>{amount}</Text>
          <Text style={muted}>{caption}</Text>
        </View>
      </View>
      <View
        style={[
          s.row,
          { paddingTop: 8, borderTopWidth: 1, borderColor: colors.border },
        ]}
      >
        <View style={s.group}>
          {!ready && (
            <MaterialIcons name="schedule" color={colors.textMuted} size={15} />
          )}
          <Text style={muted}>{note}</Text>
        </View>
        <View style={s.actions}>
          {collecting && (
            <Pressable
              accessibilityRole="button"
              onPress={onDetails}
              style={{ paddingVertical: 10 }}
            >
              <Text style={muted}>Условия продажи</Text>
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            disabled={collecting || (ready && !onPay)}
            onPress={ready ? onPay : onDetails}
            style={[
              s.group,
              {
                minHeight: 40,
                paddingHorizontal: 12,
                borderRadius: 11,
                backgroundColor: primary ? colors.accent : colors.surfaceMuted,
                opacity: collecting || (ready && !onPay) ? 0.55 : 1,
              },
            ]}
          >
            <Text style={[bold, { fontSize: 13, color: ink }]}>{action}</Text>
            {!collecting && (
              <MaterialIcons name="chevron-right" size={16} color={ink} />
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  actions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    flexWrap: "wrap",
    maxWidth: "100%",
    gap: 8,
    marginLeft: "auto",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  group: { flexDirection: "row", alignItems: "center", gap: 5 },
});
