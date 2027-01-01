import GroupBuy from "../../models/GroupBuyModel.js";
import { ProductModel, OrderModel } from "../../models/index.js";
import { AppError } from "../../errors/AppError.js";
import { createUserInAppNotification } from "../user/userInAppNotifications.js";
import { logServerEvent } from "../../utils/logServerEvent.js";
export async function notifyGroup(g) {
  const prefix = g.name.slice(0, 100) + " · ";
  for (let i = 0; i < g.members.length; i += 10) {
    await Promise.all(
      g.members.slice(i, i + 10).map(async (m) => {
        const message =
          g.phase === "confirm"
            ? "Сбор завершён. Оформите предзаказ без оплаты в корзине до " +
              g.deadline.toLocaleString("ru-RU", { timeZone: "Europe/Moscow" }) +
              " МСК"
            : g.phase === "cancelled"
              ? "Группа отменена. Минимум не набран."
              : m.submittedAt
                ? "Групповая цена " +
                  g.price +
                  " ₽ за штуку. Откройте корзину для покупки."
                : "Приём предзаказов завершён. Вы не оформили предзаказ.";
        try {
          await createUserInAppNotification({
            userId: m.user,
            kind: "group_buy",
            productId: g.productId,
            message: prefix + message,
          });
        } catch {
          logServerEvent("error", {
            event: "group_buy.notification_failed",
            groupId: g.id,
          });
        }
      }),
    );
  }
}
const day = 86400000;
export const total = (members) => members.reduce((n, m) => n + m.qty, 0);
export const tierPrice = (tiers, n) =>
  tiers.filter((t) => t.qty <= n).at(-1)?.price ?? null;
const submitted = (g) => g.members.filter((m) => m.submittedAt);
const fail = (msg) => {
  throw new AppError(409, msg);
};
const allSubmitted = (g) =>
  g.phase === "confirm" &&
  g.members.length > 0 &&
  g.members.every((m) => m.submittedAt);
export function advance(g, now) {
  if (!g.active) return;
  if (g.phase === "collect") {
    const n = total(g.members);
    if (n < g.tiers.at(-1).qty && g.deadline > now) return;
    if (n >= g.tiers[0].qty) {
      g.phase = "confirm";
      g.deadline = new Date(Math.min(+g.deadline, +now) + day / 2);
    } else {
      g.phase = "cancelled";
      g.active = false;
      return;
    }
  }
  if (g.phase === "confirm" && (g.deadline <= now || allSubmitted(g))) {
    g.price = tierPrice(g.tiers, total(submitted(g)));
    g.phase = g.price ? "ready" : "cancelled";
    g.active = false;
  }
}
export function participate(g, user, action, qty, now) {
  if (!g.active || g.deadline <= now)
    fail("Время вышло. Обновите страницу, чтобы увидеть результат сбора.");
  if (g.sellerId === user) throw new AppError(403, "Нельзя участвовать в своей группе");
  const member = g.members.find((m) => m.user === user);
  if (action === "submit") {
    if (!member || g.phase !== "confirm")
      fail(
        "Оформить предзаказ могут только участники группы в течение 12 часов после сбора.",
      );
    member.submittedAt ??= now;
    advance(g, now);
  } else {
    if (g.phase !== "collect")
      fail("Сбор завершён. Изменить количество или выйти из группы уже нельзя.");
    const limit = g.tiers.at(-1).qty - total(g.members) + (member?.qty ?? 0);
    if (qty > limit)
      fail(`Сейчас можно выбрать не больше ${limit} шт. Уменьшите количество.`);
    if (!qty) g.members = g.members.filter((m) => m.user !== user);
    else if (member) member.qty = qty;
    else g.members.push({ user, qty });
    advance(g, now);
  }
}
export function describe(g, user) {
  const mine = g.members.find((m) => m.user === user);
  const n = total(g.members);
  return {
    id: String(g._id),
    productId: g.productId,
    name: g.name,
    phase: g.phase,
    days: g.days,
    repeat: g.repeat,
    tiers: g.tiers,
    deadline: g.deadline,
    count: g.members.length,
    units: n,
    confirmed: total(submitted(g)),
    pendingCount: g.members.length - submitted(g).length,
    price:
      g.phase === "collect" || g.phase === "confirm" ? tierPrice(g.tiers, n) : g.price,
    qty: mine?.qty ?? 0,
    submitted: Boolean(mine?.submittedAt),
    owner: g.sellerId === user,
  };
}
export async function launch(productId, user, { days, tiers, repeat }) {
  const p = await ProductModel.findById(productId).lean();
  if (!p || String(p.productSeller) !== user)
    throw new AppError(403, "Только для продавца товара");
  if (tiers.length > 5) fail("Можно добавить не более 5 уровней");

  if (p.productModerationStatus !== "approved")
    fail("Запустить сбор можно после одобрения товара модератором.");
  if (p.productAuctionEnabled) fail("Сначала отключите аукцион для этого товара.");
  if (p.productPointsSaleEnabled)
    fail("Сначала отключите продажу за баллы для этого товара.");
  const stock = p.productOutOfStock ? 0 : (p.productStockQuantity ?? 0);
  if (stock < 2)
    fail(`В наличии ${stock} шт. Для групповой покупки нужно минимум 2 шт.`);
  if (p.productIsAvailable === false)
    fail("Сначала сделайте товар доступным для покупки.");
  for (const [i, t] of tiers.entries()) {
    const prev = tiers[i - 1];
    if (t.qty <= (prev?.qty ?? 1))
      fail(`На уровне №${i + 1} укажите минимум ${(prev?.qty ?? 1) + 1} шт.`);
    if (t.qty > stock)
      fail(
        `В наличии ${stock} шт. На уровне №${i + 1} указано ${t.qty} шт. Уменьшите количество или удалите этот уровень.`,
      );
    if (t.price >= (prev?.price ?? p.productPrice))
      fail(
        prev
          ? `На уровне №${i + 1} цена должна быть ниже, чем на предыдущем. Укажите меньше ${prev.price} ₽ за штуку.`
          : `Обычная цена товара — ${p.productPrice} ₽. Для групповой покупки укажите цену ниже.`,
      );
  }
  try {
    return await GroupBuy.create({
      productId,
      sellerId: user,
      name: p.productName,
      days,
      tiers,
      repeat,
      deadline: new Date(Date.now() + days * day),
    });
  } catch (e) {
    if (e.code === 11000)
      fail("Группа уже запущена. Дождитесь окончания текущего сбора.");
    throw e;
  }
}
export async function refresh(g) {
  if (!g?.active || (g.deadline > Date.now() && !allSubmitted(g))) return g;
  advance(g, new Date());
  try {
    await g.save();
  } catch (e) {
    if (e.name === "VersionError") return GroupBuy.findById(g._id);
    throw e;
  }
  await afterPhaseChange(g);
  return g;
}
export async function afterPhaseChange(g) {
  await notifyGroup(g);
  if (!g.active && g.repeat) {
    try {
      await launch(g.productId, g.sellerId, g);
    } catch (e) {
      if (!(e instanceof AppError)) throw e;
    }
  }
}
export async function sellerGroups(user) {
  const rounds = await GroupBuy.find({
    sellerId: user,
    phase: { $in: ["collect", "confirm", "ready"] },
  }).sort({ createdAt: -1 });
  const groups = [];
  for (const raw of rounds) {
    const g = await refresh(raw);
    if (g.phase !== "cancelled") groups.push(g);
  }
  const ids = groups
    .filter((g) => g.phase === "ready")
    .flatMap((g) => submitted(g).map((m) => m._id));
  const ordered = new Set(
    ids.length
      ? (await OrderModel.distinct("_id", { _id: { $in: ids } })).map(String)
      : [],
  );
  return groups.flatMap((g) => {
    const remaining = total(submitted(g).filter((m) => !ordered.has(String(m._id))));
    if (g.phase === "ready" && !remaining) return [];
    const info = describe(g, user);
    const amount =
      g.phase === "ready"
        ? remaining
        : g.phase === "collect"
          ? info.units
          : info.confirmed;
    const unitPrice = tierPrice(g.tiers, amount);
    const price = g.phase === "ready" ? g.price : unitPrice;
    return [{ ...info, remaining, expected: price == null ? null : amount * price }];
  });
}
export async function tickGroups() {
  for (const g of await GroupBuy.find({
    active: true,
    deadline: { $lte: new Date() },
  }).limit(100))
    await refresh(g);
}
export async function myGroups(user) {
  const groups = await GroupBuy.find({
    "members.user": user,
    phase: { $ne: "cancelled" },
  }).sort({ createdAt: -1 });
  const ids = groups.map((g) => g.members.find((x) => x.user === user)._id);
  const ordered = new Set(
    ids.length
      ? (await OrderModel.distinct("_id", { _id: { $in: ids } })).map(String)
      : [],
  );
  const rows = [];
  for (const raw of groups) {
    const g = await refresh(raw);
    const m = g.members.find((x) => x.user === user);
    if (
      g.active ||
      (g.phase === "ready" && m.submittedAt && !ordered.has(String(m._id)))
    )
      rows.push(describe(g, user));
  }
  return rows;
}
export async function groupCheckout(id, user, items, products) {
  const g = await refresh(await GroupBuy.findById(id));
  const m = g?.members.find((x) => x.user === String(user));
  const snapshot = products[g?.productId];
  if (
    !m?.submittedAt ||
    g.phase !== "ready" ||
    items.length !== 1 ||
    String(items[0].productId) !== g.productId ||
    items[0].quantity !== m.qty ||
    snapshot?.sellerId !== g.sellerId ||
    snapshot.pointsSaleActive ||
    snapshot.auctionEnabled
  )
    fail(
      "Групповой заказ недоступен. Проверьте статус предзаказа и количество в корзине.",
    );
  if (await OrderModel.exists({ _id: m._id }))
    fail("Заказ уже оформлен. Найдите его в разделе «Мои заказы».");
  Object.assign(snapshot, {
    price: g.price,
    wholesaleEnabled: false,
    buyNFreeEnabled: false,
  });
  return m._id;
}
