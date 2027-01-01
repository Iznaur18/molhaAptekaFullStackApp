import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../../../shared/api/index.js";
import { useAuthSession } from "../../../entities/user/model/useAuthSession.js";
import "../../../entities/product/ui/GroupBuyCartCard.css";
export function SellerGroups() {
  const userId = useAuthSession().user?._id;
  const query = useQuery({
    queryKey: ["group-buy", "seller", userId],
    enabled: !!userId,
    refetchInterval: 20000,
    queryFn: async () => (await apiClient.get("/product/group-buy/seller")).data.data,
  });
  if (!query.data?.length) return null;
  return (
    <section>
      <strong>Групповые покупки</strong>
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
          <article className="gb-cart" key={g.id}>
            <header>
              <strong>{g.name}</strong>
              <span className="gb-cart__status">{status}</span>
            </header>
            <div className="gb-cart__body">
              <span>{stats}</span>
              <b>{sum}</b>
            </div>
            <footer>{note}</footer>
          </article>
        );
      })}
    </section>
  );
}
