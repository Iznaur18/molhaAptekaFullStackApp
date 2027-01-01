import { z } from "zod";
import { validateBodyZod } from "../../middlewares/validateBodyZod.js";
import GroupBuy from "../../models/GroupBuyModel.js";
import { ProductModel } from "../../models/index.js";
import { AppError } from "../../errors/AppError.js";
import { successRes } from "../../services/http/index.js";
import {
  describe,
  launch,
  myGroups,
  afterPhaseChange,
  sellerGroups,
  participate,
  refresh,
} from "../../services/product/groupBuy.js";
const id = z
  .string()
  .regex(/^[a-f0-9]{24}$/, "Не удалось найти группу. Обновите страницу.");
const whole = (min, max, message) =>
  z
    .number({ invalid_type_error: message, required_error: message })
    .int(message)
    .min(min, message)
    .max(max, message);
export const groupBuyValidation = validateBodyZod(
  z.discriminatedUnion("action", [
    z.object({
      action: z.literal("launch"),
      days: whole(1, 30, "Укажите срок сбора от 1 до 30 дней целым числом."),
      repeat: z.boolean(),
      tiers: z
        .array(
          z.object({
            qty: whole(
              2,
              999,
              "Укажите количество для каждого уровня от 2 до 999 шт. Используйте целые числа.",
            ),
            price: whole(
              1,
              Number.MAX_SAFE_INTEGER,
              "Укажите цену за штуку на каждом уровне. Введите целое число рублей от 1 ₽.",
            ),
          }),
        )
        .min(1, "Добавьте хотя бы один уровень скидки.")
        .max(5, "Можно добавить не более 5 уровней"),
    }),
    z.object({
      action: z.literal("join"),
      id,
      qty: whole(0, 1, "Один покупатель может занять только одно место в группе."),
    }),
    z.object({ action: z.literal("submit"), id }),
    z.object({ action: z.literal("stop"), id }),
  ]),
);
export const listSellerGroups = async (req, res) => {
  res.set("Cache-Control", "private, no-store");
  return successRes(res, await sellerGroups(String(req.userId)));
};
export const listMine = async (req, res) => {
  res.set("Cache-Control", "private, no-store");
  return successRes(res, await myGroups(String(req.userId)));
};
export async function group(req, res) {
  const productId = req.params.productId;
  if (!id.safeParse(productId).success) throw new AppError(400, "Некорректный товар");
  const user = String(req.userId);
  res.set("Cache-Control", "private, no-store");
  if (req.method === "GET") {
    let g = await refresh(await GroupBuy.findOne({ productId, active: true }));
    if (g && !g.active) g = await GroupBuy.findOne({ productId, active: true });
    return successRes(res, { group: g ? describe(g, user) : null });
  }
  const body = req.body;
  if (body.action === "launch")
    return successRes(res, {
      group: describe(await launch(productId, user, body), user),
    });
  const g = await refresh(await GroupBuy.findOne({ _id: body.id, productId }));
  if (!g?.active)
    throw new AppError(409, "Группа закрыта. Проверьте результат сбора в корзине.");
  const prior = g.phase;
  if (body.action === "stop") {
    if (g.sellerId !== user) throw new AppError(403, "Только для продавца");
    g.repeat = false;
    if (g.phase === "collect" && !g.members.length) {
      g.phase = "cancelled";
      g.active = false;
    }
  } else {
    if (body.action === "submit" || body.qty) {
      const available = await ProductModel.exists({
        _id: productId,
        productSeller: g.sellerId,
        productIsAvailable: { $ne: false },
        productOutOfStock: { $ne: true },
        productStockQuantity: {
          $gte: body.qty ?? g.members.find((m) => m.user === user)?.qty ?? 1,
        },
        productModerationStatus: "approved",
        productAuctionEnabled: { $ne: true },
        productPointsSaleEnabled: { $ne: true },
      });
      if (!available)
        throw new AppError(
          409,
          "Товар недоступен в выбранном количестве. Проверьте наличие в карточке товара.",
        );
    }
    participate(g, user, body.action, body.qty, new Date());
  }
  try {
    await g.save();
  } catch (e) {
    if (e.name === "VersionError")
      throw new AppError(
        409,
        "Другой участник изменил количество товаров. Проверьте данные группы и попробуйте ещё раз.",
      );
    throw e;
  }
  if (prior !== g.phase && body.action !== "stop") await afterPhaseChange(g);
  return successRes(res, { group: g.active ? describe(g, user) : null });
}
