import { Users, Tag, ShoppingBag, CreditCard, Info } from "lucide-react";
import { GroupBuyCartCard } from "./GroupBuyCartCard.jsx";
import { GroupBuySheet, GroupBuySettings } from "./GroupBuySettings.jsx";
import { ProductManageToggleRow } from "./ProductManageToggleRow.jsx";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../../../shared/api/index.js";
import "./GroupBuy.css";
const stepIcons = {
  group: Users,
  price: Tag,
  cart: ShoppingBag,
  pay: CreditCard,
  info: Info,
};
function Step({ kind, title, children }) {
  const Icon = stepIcons[kind];
  return (
    <div className={"gb-step gb-step--" + kind}>
      <Icon size={20} aria-hidden="true" />
      <div>
        <strong>{title}</strong>
        <div>{children}</div>
      </div>
    </div>
  );
}
const Box = ({ children, row }) => (
  <div className={row ? "gb-row" : "gb-stack"}>{children}</div>
);
const Label = ({ children, bold }) =>
  bold ? <strong>{children}</strong> : <span>{children}</span>;
const Btn = ({ children, click, disabled }) => (
  <button type="button" onClick={click} disabled={disabled}>
    {children}
  </button>
);
const Panel = ({ children }) => <section className="gb-panel">{children}</section>;
const Meter = ({ percent }) => (
  <div className="gb-meter">
    <div style={{ width: percent + "%" }} />
  </div>
);
const base = "/product/group-buy/";

export function GroupBuy({
  productId,
  manage = false,
  disabled = false,
  authorized = true,
  row,
  product,
  checkout,
}) {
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
    queryFn: async () => (await apiClient.get(base + productId)).data.data.group,
  });
  const g = row ?? q.data;
  const mutation = useMutation({
    mutationFn: async (body) =>
      (await apiClient.post(base + productId, body)).data.data,
    onSuccess: (data) => {
      if (!row) qc.setQueryData(key, data.group);
      setExpanded(false);
      setOpen(false);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["group-buy"] }),
  });
  const send = mutation.mutate;
  const busy = mutation.isPending;
  const error = mutation.error;
  const feedback = error ? (
    <Label>
      {error.response?.data?.message ??
        "Не удалось сохранить изменения. Проверьте подключение к интернету и попробуйте ещё раз."}
    </Label>
  ) : null;
  const toggleSettings = () => {
    if (q.isError) void q.refetch();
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
    const close = () => {
      setOpen(false);
      mutation.reset();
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
        {toggle}
        <GroupBuySettings
          isOpen={open}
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
          <div className="gb-summary">
            <div>
              <strong>{price}</strong> от {tier.qty} шт.
            </div>
            <span>
              Покупатель {g.count} из {max}
            </span>
          </div>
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
          <button type="button" className="gb-terms" onClick={() => setExpanded(true)}>
            Условия продажи
          </button>
          {!expanded && feedback}
        </Panel>
      )}
      {(!row || !ready) && (
        <GroupBuySheet
          isOpen={expanded}
          onClose={() => {
            setExpanded(false);
            mutation.reset();
          }}
          footer={
            <div className="gb-sheet gb-stack">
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
            </div>
          }
        >
          <div className="gb-sheet gb-stack">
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
          </div>
        </GroupBuySheet>
      )}
    </>
  );
}
