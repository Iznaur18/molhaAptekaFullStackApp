import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
process.env.NODE_ENV = "test";
process.env.JWT_SECRET ??= "integration-test-jwt-secret-min-32-chars";
const { connectMongoTestReplSet, disconnectMongoTestReplSet, clearMongoCollections } =
  await import("./helpers/mongoTestDb.js");
const { createOrderLoyaltyFixture } =
  await import("./helpers/orderLoyaltyTestHelpers.js");
const { createOrder } = await import("../services/order/createOrder.js");
const { OrderModel, UserModel, ProductModel } = await import("../models/index.js");
const { default: GroupBuy } = await import("../models/GroupBuyModel.js");
const {
  launch,
  participate,
  refresh,
  myGroups,
  sellerGroups,
  describe: summary,
  advance,
} = await import("../services/product/groupBuy.js");
const options = {
  days: 1,
  repeat: false,
  tiers: [
    { qty: 5, price: 800 },
    { qty: 10, price: 600 },
  ],
};
async function setup(repeat = false) {
  const { buyer, seller, product } = await createOrderLoyaltyFixture({
    loyaltyPointsPerUnit: 0,
  });
  await UserModel.updateOne({ _id: buyer._id }, { $set: { isEmailVerified: true } });
  const productId = String(product._id),
    user = String(buyer._id);
  const g = await launch(productId, String(seller._id), { ...options, repeat });
  return { productId, user, g };
}
describe("Групповая покупка", () => {
  before(connectMongoTestReplSet);
  after(disconnectMongoTestReplSet);
  beforeEach(clearMongoCollections);
  it("одно место на аккаунт, в корзине до заполнения, предзаказ после", async () => {
    const { groupBuyValidation } = await import("../controllers/Product/groupBuy.js");
    const { g, user } = await setup();
    g.tiers = [{ qty: 2, price: 800 }];
    const valid = (qty) => {
      let ok = false;
      const res = { status: () => res, json: () => {} };
      groupBuyValidation({ body: { action: "join", id: g.id, qty } }, res, () => {
        ok = true;
      });
      return ok;
    };
    assert.deepEqual([0, 1, 2].map(valid), [true, true, false]);
    const now = new Date();
    participate(g, user, "join", 1, now);
    participate(g, user, "join", 1, now);
    await g.save();
    const { attachProductAvailablePurchaseQuantity } =
      await import("../services/product/productStock.js");
    const badge = async () =>
      (
        await attachProductAvailablePurchaseQuantity([
          { _id: g.productId, productStockQuantity: 10 },
        ])
      )[0].productGroupBuyActive;
    assert.equal(await badge(), true);
    const [row] = await myGroups(user);
    assert.equal(row.qty, 1);
    assert.equal(row.phase, "collect");
    assert.throws(() => participate(g, user, "submit", null, now));
    participate(g, "507f1f77bcf86cd799439011", "join", 1, now);
    await g.save();
    assert.equal((await myGroups(user))[0].phase, "confirm");
    assert.equal(await badge(), true);
    participate(g, user, "submit", null, now);
    participate(g, "507f1f77bcf86cd799439011", "submit", null, now);
    await g.save();
    assert.equal(await badge(), false);
  });
  it("10 заявлено, 7 заказано, цена пересчитана. Повторный заказ невозможен", async () => {
    const { g, user, productId } = await setup();
    const now = new Date();
    participate(g, user, "join", 7, now);
    participate(g, "507f1f77bcf86cd799439011", "join", 3, now);
    assert.equal(g.phase, "confirm");
    assert.equal(+g.deadline - +now, 43200000);
    assert.equal(summary(g, user).price, 600);
    assert.throws(() => participate(g, user, "join", 0, now));
    participate(g, user, "submit", null, now);
    await g.save();
    assert.equal(await OrderModel.countDocuments(), 0);
    assert.equal((await ProductModel.findById(productId)).productStockQuantity, 10);
    const order = (quantity) =>
      createOrder({
        userId: user,
        items: [{ productId, quantity }],
        paymentMethod: "cashOnDelivery",
        fulfillmentMethod: "pickup",
        groupBuyId: String(g._id),
      });
    await assert.rejects(order(7), /Групповой/);
    g.deadline = new Date(0);
    await g.save();
    await refresh(g);
    assert.equal(g.price, 800);
    assert.equal((await myGroups(user))[0].confirmed, 7);
    assert.equal((await myGroups("507f1f77bcf86cd799439011")).length, 0);
    await assert.rejects(order(6), /Групповой/);
    const result = await order(7);
    assert.equal(result.totalAmount, 5600);
    assert.equal(result.items[0].unitPriceAtOrder, 800);
    await ProductModel.updateOne(
      { _id: productId },
      { $set: { productStockQuantity: 20 } },
    );
    await assert.rejects(order(7), /уже оформлен/);
    assert.equal((await myGroups(user)).length, 0);
  });
  it("изменение количества, выход, отмена и повтор", async () => {
    const { g, user, productId } = await setup(true);
    const now = new Date();

    assert.throws(() => participate(g, g.sellerId, "join", 5, now));
    participate(g, user, "join", 5, now);
    participate(g, user, "join", 6, now);
    assert.equal(summary(g, user).units, 6);
    assert.equal(summary(g, user).count, 1);
    participate(g, user, "join", 0, now);
    g.deadline = new Date(0);
    await g.save();
    await refresh(g);
    assert.equal(g.phase, "cancelled");
    assert.equal(await GroupBuy.countDocuments({ productId, active: true }), 1);
  });
  it("таймер запускает 12 часов от плановой даты и отменяет недобор", async () => {
    const { g, user } = await setup();
    const end = +g.deadline;
    participate(g, user, "join", 5, new Date());
    advance(g, new Date(end + 1000));
    assert.equal(+g.deadline, end + 43200000);
    advance(g, g.deadline);
    assert.equal(g.phase, "cancelled");
  });
  it("продавец задаёт срок 1–30 дней, недоступны чужие товары и повторный запуск", async () => {
    const { groupBuyValidation } = await import("../controllers/Product/groupBuy.js");
    const { g, user, productId } = await setup();
    const accepts = (days, tiers = options.tiers) => {
      let ok = false;
      const res = { status: () => res, json: () => {} };
      groupBuyValidation(
        { body: { ...options, days, tiers, action: "launch" } },
        res,
        () => {
          ok = true;
        },
      );
      return ok;
    };
    assert.deepEqual(
      [0, 1, 30, 31].map((d) => accepts(d)),
      [false, true, true, false],
    );
    const levels = Array.from({ length: 6 }, (_, i) => ({
      qty: i + 2,
      price: 900 - i * 50,
    }));
    assert.equal(accepts(7, levels.slice(0, 5)), true);
    assert.equal(accepts(7, levels), false);
    await assert.rejects(launch(productId, user, options), /продавца/);
    await assert.rejects(launch(productId, g.sellerId, options), /уже запущена/);
    await assert.rejects(
      launch(productId, g.sellerId, {
        ...options,
        tiers: [
          { qty: 3, price: 800 },
          { qty: 4, price: 900 },
        ],
      }),
      /уровне №2.*800 ₽/,
    );
  });
  it("показывает остаток, номер уровня и обычную цену", async () => {
    const { g, productId } = await setup();
    const start = (qty, price) =>
      launch(productId, g.sellerId, { ...options, tiers: [{ qty, price }] });
    await assert.rejects(start(2, 1000), /Обычная цена товара — 1000 ₽/);
    await assert.rejects(start(12, 800), /В наличии 10 шт.*№1.*12 шт/);
    await ProductModel.updateOne(
      { _id: productId },
      { $set: { productStockQuantity: 1 } },
    );
    await assert.rejects(start(2, 800), /В наличии 1 шт.*минимум 2 шт/);
  });
  it("один покупатель сразу оформляет две штуки, продавец видит сумму до заказа", async () => {
    const { g, user, productId } = await setup();
    g.tiers = [{ qty: 2, price: 800 }];
    const now = new Date();
    participate(g, user, "join", 2, now);
    participate(g, user, "submit", null, now);
    assert.equal(g.phase, "ready");
    assert.equal(g.active, false);
    await g.save();
    assert.equal((await myGroups(user))[0].price, 800);
    assert.equal((await sellerGroups(g.sellerId))[0].expected, 1600);
    assert.equal((await sellerGroups(user)).length, 0);
    await createOrder({
      userId: user,
      items: [{ productId, quantity: 2 }],
      paymentMethod: "cashOnDelivery",
      fulfillmentMethod: "pickup",
      groupBuyId: g.id,
    });
    assert.equal((await sellerGroups(g.sellerId)).length, 0);
  });
  it("второй покупатель подтверждает без продления срока, цена фиксируется сразу", async () => {
    const { g, user } = await setup();
    const other = "507f1f77bcf86cd799439011";
    const now = new Date();
    participate(g, user, "join", 7, now);
    participate(g, other, "join", 3, now);
    const end = +g.deadline;
    participate(g, user, "submit", null, new Date(+now + 1000));
    await g.save();
    assert.equal(g.phase, "confirm");
    assert.equal((await sellerGroups(g.sellerId))[0].pendingCount, 1);
    assert.equal(+g.deadline, end);
    participate(g, other, "submit", null, new Date(+now + 2000));
    await g.save();
    assert.equal(g.phase, "ready");
    assert.equal(g.price, 600);
    assert.equal((await myGroups(user))[0].phase, "ready");
  });
  it("двойное заполнение не перезаписывает состав", async () => {
    const { g, user } = await setup();
    const other = await GroupBuy.findById(g.id);
    participate(g, user, "join", 10, new Date());
    participate(other, "507f1f77bcf86cd799439011", "join", 10, new Date());
    await g.save();
    await assert.rejects(other.save(), { name: "VersionError" });
  });
});
