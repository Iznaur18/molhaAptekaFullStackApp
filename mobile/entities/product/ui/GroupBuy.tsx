import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { GroupBuyCartCard } from "./GroupBuyCartCard";
import { GroupBuySheet, GroupBuySettings } from "./GroupBuySettings";
import { ProductManageToggleRow } from "./ProductManageToggleRow";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import { View, Text, Pressable } from "react-native";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
export type Round = {
  id: string;
  productId: string;
  name: string;
  phase: string;
  days: number;
  repeat: boolean;
  tiers: { qty: number; price: number }[];
  deadline: string;
  count: number;
  units: number;
  confirmed: number;
  pendingCount: number;
  price: number | null;
  qty: number;
  submitted: boolean;
  owner: boolean;
};
type Props = {
  productId: string;
  manage?: boolean;
  onOpenSettings?: () => void;
  onDismiss?: () => void;
  embedded?: boolean;
  disabled?: boolean;
  authorized?: boolean;
  row?: Round;
  product?: unknown;
  checkout?: (bid: {
    _id: string;
    productId: string;
    groupBuyId: string;
    quantity: number;
  }) => void;
};
const stepIcons = {
  group: "people-outline",
  price: "local-offer",
  cart: "shopping-bag",
  pay: "credit-card",
  info: "info-outline",
} as const;
function Step({
  kind,
  title,
  children,
}: {
  kind: keyof typeof stepIcons;
  title: string;
  children: React.ReactNode;
}) {
  const { colors } = useAppTheme();
  const tint = kind === "info" ? "#d99026" : kind === "price" ? "#19ae79" : "#9474ec";
  return (
    <View style={{ flexDirection: "row", gap: 12, paddingVertical: 4 }}>
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 12,
          backgroundColor: tint + "22",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <MaterialIcons name={stepIcons[kind]} size={21} color={tint} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ fontWeight: "700", fontSize: 15, color: colors.text }}>
          {title}
        </Text>
        <Text style={{ fontSize: 14, lineHeight: 20, color: colors.textMuted }}>
          {children}
        </Text>
      </View>
    </View>
  );
}
const Box = ({
  children,
  row = false,
}: {
  children: React.ReactNode;
  row?: boolean;
}) => (
  <View
    style={{
      gap: 8,
      flexDirection: row ? "row" : "column",
      alignItems: row ? "center" : "stretch",
      flexWrap: row ? "wrap" : "nowrap",
    }}
  >
    {children}
  </View>
);
const Label = ({
  children,
  bold = false,
}: {
  children: React.ReactNode;
  bold?: boolean;
}) => (
  <Text
    style={{
      color: useAppTheme().colors.text,
      fontSize: bold ? 16 : 13,
      fontWeight: bold ? "800" : "400",
    }}
  >
    {children}
  </Text>
);
const Btn = ({
  children,
  click,
  disabled = false,
}: {
  children: React.ReactNode;
  click: () => void;
  disabled?: boolean;
}) => (
  <Pressable
    accessibilityRole="button"
    disabled={disabled}
    onPress={click}
    style={{
      opacity: disabled ? 0.55 : 1,
      backgroundColor: "#6741ce",
      borderRadius: 13,
      minHeight: 42,
      paddingHorizontal: 13,
      justifyContent: "center",
    }}
  >
    <Text style={{ textAlign: "center", fontWeight: "700", color: "#fff" }}>
      {children}
    </Text>
  </Pressable>
);
const Panel = ({ children }: { children: React.ReactNode }) => (
  <View
    style={{
      alignSelf: "stretch",
      padding: 14,
      borderWidth: 1,
      borderColor: "#8964ec55",
      borderRadius: 18,
      gap: 7,
      marginVertical: 8,
      backgroundColor: useAppTheme().colors.surface,
    }}
  >
    {children}
  </View>
);
const Meter = ({ percent }: { percent: number }) => (
  <View style={{ height: 5, backgroundColor: "#8964ec30", borderRadius: 5 }}>
    <View
      style={{
        height: 5,
        width: (percent + "%") as `${number}%`,
        borderRadius: 5,
        backgroundColor: "#8964ec",
      }}
    />
  </View>
);
const base = "/product/group-buy/";
export function useMyGroups(enabled: boolean, user?: string) {
  return useQuery({
    queryKey: ["group-buy", "mine", user],
    enabled,
    refetchInterval: (query) =>
      query.state.data?.some(
        (group) => group.phase === "collect" || group.phase === "confirm",
      )
        ? 5000
        : 20000,
    queryFn: async () => (await apiClient.get(base + "mine")).data.data as Round[],
  });
}
export function GroupBuy({
  productId,
  manage = false,
  onOpenSettings,
  onDismiss,
  embedded = false,
  disabled = false,
  authorized = true,
  row,
  product,
  checkout,
}: Props) {
  const { colors } = useAppTheme();
  const qc = useQueryClient();
  const [expanded, setExpanded] = useState(false);
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState("7");
  const [repeat, setRepeat] = useState(false);
  const [tiers, setTiers] = useState([{ qty: "2", price: "" }]);
  const key = ["group-buy", productId, authorized, manage];
  const q = useQuery({
    queryKey: key,
    enabled: Boolean(productId) && !row,
    refetchInterval: 20000,
    queryFn: async () =>
      (await apiClient.get(base + productId)).data.data.group as Round | null,
  });
  const g = row ?? q.data;
  const mutation = useMutation({
    mutationFn: async (body: Record<string, unknown>) =>
      (await apiClient.post(base + productId, body)).data.data,
    onSuccess: (data) => {
      if (!row) qc.setQueryData(key, data.group);
      setExpanded(false);
      setOpen(false);
      onDismiss?.();
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["group-buy"] }),
  });
  const send = mutation.mutate;
  const busy = mutation.isPending;
  const error = mutation.error as { response?: { data?: { message?: string } } } | null;
  const feedback = error ? (
    <Label>
      {error.response?.data?.message ??
        "Не удалось сохранить изменения. Проверьте подключение к интернету и попробуйте ещё раз."}
    </Label>
  ) : null;
  const toggleSettings = () => {
    if (q.isError) void q.refetch();
    else if (onOpenSettings) onOpenSettings();
    else setOpen((v) => !v);
  };
  const toggle = manage ? (
    <ProductManageToggleRow
      title="Групповая покупка"
      description={
        q.isError
          ? "Не удалось загрузить. Нажмите, чтобы повторить"
          : g
            ? g.phase === "collect"
              ? "Идёт сбор · " +
                g.units +
                " из " +
                g.tiers[g.tiers.length - 1].qty +
                " шт."
              : "Приём предзаказов · " + g.confirmed + " шт."
            : "Чем больше товаров закажут вместе, тем ниже цена за штуку"
      }
      checked={Boolean(g)}
      disabled={disabled || q.isPending}
      pending={busy}
      pendingLabel="Сохранение"
      onPress={toggleSettings}
      onCheckedChange={() => {
        toggleSettings();
        return { revert: true };
      }}
    />
  ) : null;

  if (manage) {
    if (onOpenSettings) return toggle;
    const close = () => {
      setOpen(false);
      mutation.reset();
      onDismiss?.();
    };
    const stop = g && (g.repeat || (!g.count && g.phase === "collect"));
    const button = busy
      ? "Сохранение…"
      : !g
        ? "Запустить сбор"
        : !stop
          ? "Готово"
          : g.count || g.phase !== "collect"
            ? "Отключить повтор"
            : "Остановить сбор";
    const submit = () => {
      if (g) {
        if (stop) send({ action: "stop", id: g.id });
        else close();
        return;
      }
      send({
        action: "launch",
        days: Number(days),
        repeat,
        tiers: tiers.map((t) => ({ qty: Number(t.qty), price: Number(t.price) })),
      });
    };
    return (
      <>
        {!onDismiss && toggle}
        <GroupBuySettings
          visible={!!onDismiss || open}
          embedded={embedded}
          onClose={close}
          g={g}
          days={days}
          setDays={setDays}
          repeat={repeat}
          setRepeat={setRepeat}
          tiers={tiers}
          setTiers={setTiers}
          busy={busy}
          message={
            error
              ? (error.response?.data?.message ??
                "Не удалось сохранить изменения. Проверьте подключение к интернету и попробуйте ещё раз.")
              : undefined
          }
          submit={submit}
          button={button}
        />
      </>
    );
  }
  if (!g) return null;
  const collecting = g.phase === "collect",
    ready = g.phase === "ready";
  const max = g.tiers[g.tiers.length - 1].qty;
  const units = ready ? g.confirmed : g.units;
  const canJoin = collecting && authorized && !g.owner && !g.qty;
  const join = () => send({ action: "join", id: g.id, qty: 1 });
  const tier = g.tiers.reduce((best, t) => (units >= t.qty ? t : best), g.tiers[0]);
  const price = tier.price.toLocaleString("ru-RU") + " ₽";
  const minimum = g.tiers[0].qty;
  const until = new Date(g.deadline).toLocaleString("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <>
      {row ? (
        <GroupBuyCartCard
          product={product}
          g={g}
          price={price}
          until={until}
          onDetails={() => setExpanded(true)}
          onPay={
            checkout
              ? () =>
                  checkout({
                    _id: g.id,
                    productId: g.productId,
                    groupBuyId: g.id,
                    quantity: g.qty,
                  })
              : undefined
          }
        />
      ) : (
        <Panel>
          <Label bold>Групповая покупка</Label>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 6,
            }}
          >
            <Text style={{ color: colors.text, fontWeight: "800", fontSize: 21 }}>
              {price}
              <Text style={{ fontWeight: "400", fontSize: 13 }}>
                {" "}
                от {tier.qty} шт.
              </Text>
            </Text>
            <Text style={{ color: colors.text, fontWeight: "600", fontSize: 13 }}>
              Покупатель {g.count} из {max}
            </Text>
          </View>
          <Meter percent={(100 * units) / max} />
          {!g.owner && authorized && !ready && (
            <Btn disabled={busy} click={canJoin ? join : () => setExpanded(true)}>
              {collecting
                ? g.qty
                  ? "В корзине"
                  : "Купить группой"
                : g.submitted
                  ? "Предзаказ оформлен"
                  : g.qty
                    ? "Оформить"
                    : "Сбор завершён"}
            </Btn>
          )}
          <Pressable
            accessibilityRole="button"
            onPress={() => setExpanded(true)}
            style={{ paddingVertical: 8 }}
          >
            <Text style={{ color: colors.textMuted, textAlign: "center" }}>
              Условия продажи
            </Text>
          </Pressable>
          {!expanded && feedback}
        </Panel>
      )}
      {(!row || !ready) && (
        <GroupBuySheet
          visible={expanded}
          onClose={() => {
            setExpanded(false);
            mutation.reset();
          }}
          footer={
            <Box>
              {g.owner || ready ? null : !authorized ? (
                <Label>Войдите для участия</Label>
              ) : collecting ? (
                <Box>
                  {g.qty > 0 && (
                    <Label bold>Вы в группе. В корзине — {g.qty} шт.</Label>
                  )}
                  {g.qty > 0 ? (
                    <Btn
                      disabled={busy}
                      click={() => send({ action: "join", id: g.id, qty: 0 })}
                    >
                      Выйти из группы
                    </Btn>
                  ) : (
                    <Btn disabled={busy} click={join}>
                      Купить группой
                    </Btn>
                  )}
                  {g.qty > 0 && <Label>Выйти можно до окончания сбора.</Label>}
                </Box>
              ) : g.submitted ? (
                <Label bold>Вы подтвердили предзаказ. Ждём остальных участников.</Label>
              ) : g.qty > 0 ? (
                <Btn disabled={busy} click={() => send({ action: "submit", id: g.id })}>
                  Оформить
                </Btn>
              ) : (
                <Label>Сбор завершён</Label>
              )}
              {feedback}
            </Box>
          }
        >
          <Box>
            <Step
              kind="group"
              title={
                collecting
                  ? "В группе " + g.count + " из " + max
                  : ready
                    ? "Группа собрана"
                    : "Предзаказ до " + until
              }
            >
              {collecting
                ? "Сбор до " + until
                : "Подтверждено " + g.confirmed + " из " + g.units + " шт."}
            </Step>
            <Meter
              percent={
                100 * (collecting ? g.units / max : g.confirmed / Math.max(1, g.units))
              }
            />
            <Step kind="price" title="Групповая цена">
              {g.tiers
                .map(
                  (t) =>
                    t.price.toLocaleString("ru-RU") +
                    " ₽ за штуку · от " +
                    t.qty +
                    " шт. на группу",
                )
                .join("\n")}
            </Step>
            {!ready && (
              <>
                <Step kind="cart" title="Предзаказ без оплаты">
                  {collecting
                    ? "После сбора подтвердите участие в корзине в течение 12 часов."
                    : g.submitted
                      ? "Вы уже подтвердили участие."
                      : "Подтвердите участие в корзине до окончания срока."}
                </Step>
                <Step kind="pay" title="Оплата">
                  Итоговая цена появится в корзине, когда все подтвердят заказ или
                  пройдут 12 часов.
                  {g.tiers.length > 1
                    ? " Если заказов станет меньше, цена может вырасти."
                    : ""}
                </Step>
                <Step kind="info" title="Важно">
                  Если на всю группу закажут меньше {minimum} шт., покупка отменится.
                  Товар не резервируется.
                </Step>
              </>
            )}
          </Box>
        </GroupBuySheet>
      )}
    </>
  );
}
