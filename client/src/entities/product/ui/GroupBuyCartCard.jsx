import { resolveProductImageUrl } from "../lib/resolveProductImageUrl.js";
import { Store, Users, Check, Clock3, ChevronRight } from "lucide-react";
import "./GroupBuyCartCard.css";
export function GroupBuyCartCard({ g, product, price, until, onPay, onDetails }) {
  const image = resolveProductImageUrl(product);
  const seller = product?.productSeller?.userName?.trim();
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
  return (
    <article className="gb-cart">
      <header>
        <span>
          <Users size={17} />
          Групповая покупка
        </span>
        <span
          className={
            ready || g.submitted
              ? "gb-cart__status gb-cart__status--ok"
              : "gb-cart__status"
          }
        >
          {(ready || g.submitted) && <Check size={14} />}
          {status}
        </span>
      </header>
      <div className="gb-cart__body">
        <div className="gb-cart__product">
          {image && (
            <img
              src={image}
              alt=""
              width="68"
              height="68"
              onError={(e) => {
                e.currentTarget.hidden = true;
              }}
              key={image}
            />
          )}
          <div>
            <strong>{g.name}</strong>
            {seller && (
              <span className="gb-cart__seller">
                <Store size={15} />
                Продавец <b>{seller}</b>
              </span>
            )}
            <small>
              Покупатель {g.count} из {g.tiers[g.tiers.length - 1].qty}
            </small>
          </div>
        </div>
        <div className="gb-cart__price">
          <strong>{amount}</strong>
          <small>{caption}</small>
        </div>
      </div>
      <footer>
        <span>
          {!ready && <Clock3 size={15} />}
          {note}
        </span>
        <div className="gb-cart__actions">
          {collecting && (
            <button type="button" onClick={onDetails}>
              Условия продажи
            </button>
          )}
          <button
            type="button"
            className={ready || pending || collecting ? "gb-cart__primary" : ""}
            disabled={collecting || (ready && !onPay)}
            onClick={ready ? onPay : onDetails}
          >
            {action}
            {!collecting && <ChevronRight size={16} />}
          </button>
        </div>
      </footer>
    </article>
  );
}
