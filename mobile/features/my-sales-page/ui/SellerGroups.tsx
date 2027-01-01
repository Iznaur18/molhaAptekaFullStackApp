import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import { View, Text } from "react-native";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import type { Round } from "@/entities/product/ui/GroupBuy";
type SellerRound = Round & { remaining: number; expected: number | null };
export function SellerGroups({ userId }: { userId?: string }) {
  const { colors } = useAppTheme();
  const query = useQuery({
    queryKey: ["group-buy", "seller", userId],
    enabled: !!userId,
    refetchInterval: 20000,
    queryFn: async () =>
      (await apiClient.get("/product/group-buy/seller")).data.data as SellerRound[],
  });
  if (!query.data?.length) return null;
  return (
    <View style={{ gap: 10, paddingVertical: 10 }}>
      <Text style={{ color: colors.text, fontWeight: "700", fontSize: 17 }}>
        Групповые покупки
      </Text>
      {query.data.map((g) => {
        const ready = g.phase === "ready";
        const collecting = g.phase === "collect";
        const status = ready
          ? "Ожидает оформления"
          : collecting
            ? "Идёт сбор"
            : "Приём предзаказов";
        const stats =
          g.count +
          " участн. · Выбрано " +
          g.units +
          " шт. · Предзаказано " +
          g.confirmed +
          " шт.";
        const date = new Date(g.deadline).toLocaleString("ru-RU", {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        });
        const note = ready
          ? "Осталось оформить " +
            g.remaining +
            " шт. После оформления заказы появятся в продажах."
          : collecting
            ? "Сбор до " + date
            : "Ждём предзаказы ещё от " + g.pendingCount + " чел. до " + date;
        const sum =
          g.expected == null
            ? "Минимум пока не набран"
            : "Ожидается " + g.expected.toLocaleString("ru-RU") + " ₽";
        return (
          <View
            key={g.id}
            style={{
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 16,
              gap: 6,
              padding: 14,
            }}
          >
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>{status}</Text>
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: "700" }}>
              {g.name}
            </Text>
            <Text style={{ color: colors.text }}>{stats}</Text>
            <Text style={{ color: colors.text, fontWeight: "700" }}>{sum}</Text>
            <Text style={{ color: colors.textMuted }}>{note}</Text>
          </View>
        );
      })}
    </View>
  );
}
