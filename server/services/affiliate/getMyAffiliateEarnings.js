import mongoose from "mongoose";
import {
  AFFILIATE_PAYOUT_MODE_POINTS,
  AFFILIATE_PAYOUT_MODE_RUB_DEBT,
} from "@molha/api-contract";

import {
  AffiliateLedgerEntryModel,
  OrderModel,
  ProductModel,
  UserModel,
} from "../../models/index.js";
import {
  AFFILIATE_LEDGER_ENTRY_PAYOUT,
  AFFILIATE_LINE_STATUS_PAID,
} from "../../constants/affiliateConstants.js";
import { migrateAffiliateBudgetToLoyaltyPoints } from "./migrateAffiliateBudgetToLoyaltyPoints.js";

const EARNINGS_LIST_LIMIT = 100;

/**
 * @param {import("mongoose").Types.ObjectId | string | null | undefined} orderId
 * @param {import("mongoose").Types.ObjectId | string | null | undefined} orderItemId
 * @param {Map<string, { productName: string; itemIndex: number; productId: string }>} byItemId
 * @param {Map<string, Array<{ productName: string; itemIndex: number; productId: string; affiliateReferrerUserId: string }>>} byOrderId
 * @param {string} affiliateUserId
 */
function resolvePayoutProductMeta(
  orderId,
  orderItemId,
  byItemId,
  byOrderId,
  affiliateUserId,
) {
  const itemKey = orderItemId ? String(orderItemId) : "";
  if (itemKey && byItemId.has(itemKey)) {
    return byItemId.get(itemKey);
  }
  const oid = orderId ? String(orderId) : "";
  if (!oid) {
    return null;
  }
  const candidates = byOrderId.get(oid) ?? [];
  const matched = candidates.find(
    (row) => row.affiliateReferrerUserId === affiliateUserId,
  );
  return matched ?? candidates[0] ?? null;
}

/**
 * @param {string} orderId
 * @param {string} orderItemId
 */
const buildAffiliatePayoutSourceId = (orderId, orderItemId) =>
  `affiliate_payout:${orderId}:${orderItemId}`;

/**
 * @param {string} userId
 */
export async function getMyAffiliateEarnings(userId) {
  await migrateAffiliateBudgetToLoyaltyPoints(userId);

  const referrerObjectId = new mongoose.Types.ObjectId(String(userId));

  const [user, payouts, debtOrders] = await Promise.all([
    UserModel.findById(userId).select("userLoyaltyPoints").lean(),
    AffiliateLedgerEntryModel.find({
      affiliateUserId: userId,
      entryType: AFFILIATE_LEDGER_ENTRY_PAYOUT,
    })
      .sort({ createdAt: -1 })
      .limit(EARNINGS_LIST_LIMIT)
      .lean(),
    OrderModel.find({
      items: {
        $elemMatch: {
          affiliateReferrerUserId: referrerObjectId,
          affiliateStatus: AFFILIATE_LINE_STATUS_PAID,
        },
      },
    })
      .select(
        "userBuyerId createdAt items._id items.productId items.sellerIdAtOrder items.productNameAtOrder items.affiliateReferrerUserId items.affiliateStatus items.affiliateAmount items.affiliatePercentUsed items.affiliatePaidAt items.affiliatePayoutMode",
      )
      .sort({ createdAt: -1 })
      .limit(EARNINGS_LIST_LIMIT)
      .lean(),
  ]);

  const ledgerSourceIds = new Set(
    payouts.map((row) => String(row.sourceId ?? "")).filter(Boolean),
  );

  const orderIds = [
    ...new Set(
      [
        ...payouts.map((row) => (row.orderId ? String(row.orderId) : "")),
        ...debtOrders.map((order) => String(order._id)),
      ].filter(Boolean),
    ),
  ];

  /** @type {Map<string, { productName: string; itemIndex: number; productId: string }>} */
  const byItemId = new Map();
  /** @type {Map<string, Array<{ productName: string; itemIndex: number; productId: string; affiliateReferrerUserId: string }>>} */
  const byOrderId = new Map();
  /** @type {Map<string, string>} */
  const buyerIdByOrderId = new Map();

  if (orderIds.length > 0) {
    const orders = await OrderModel.find({ _id: { $in: orderIds } })
      .select(
        "userBuyerId items.productNameAtOrder items.productId items._id items.affiliateReferrerUserId",
      )
      .lean();

    for (const order of orders) {
      const oid = String(order._id);
      if (order.userBuyerId) {
        buyerIdByOrderId.set(oid, String(order.userBuyerId));
      }
      const list = [];
      const items = Array.isArray(order.items) ? order.items : [];
      for (let itemIndex = 0; itemIndex < items.length; itemIndex += 1) {
        const item = items[itemIndex];
        if (!item) continue;
        const productName = String(item.productNameAtOrder ?? "").trim();
        const productId = item.productId ? String(item.productId) : "";
        const meta = {
          productName: productName || "Товар",
          productId,
          itemIndex,
          affiliateReferrerUserId: item.affiliateReferrerUserId
            ? String(item.affiliateReferrerUserId)
            : "",
        };
        list.push(meta);
        if (item._id) {
          byItemId.set(String(item._id), {
            productName: meta.productName,
            productId: meta.productId,
            itemIndex: meta.itemIndex,
          });
        }
      }
      byOrderId.set(oid, list);
    }
  }

  /** @type {Array<Record<string, unknown>>} */
  const debtRowsDraft = [];
  const productIdsNeedingSeller = new Set();

  for (const order of debtOrders) {
    const orderId = String(order._id);
    if (order.userBuyerId) {
      buyerIdByOrderId.set(orderId, String(order.userBuyerId));
    }
    const items = Array.isArray(order.items) ? order.items : [];
    for (let itemIndex = 0; itemIndex < items.length; itemIndex += 1) {
      const item = items[itemIndex];
      if (!item) continue;
      if (String(item.affiliateReferrerUserId ?? "") !== String(userId)) continue;
      if (String(item.affiliateStatus ?? "") !== AFFILIATE_LINE_STATUS_PAID) continue;

      const orderItemId = item._id ? String(item._id) : "";
      const sourceId = buildAffiliatePayoutSourceId(orderId, orderItemId);
      const mode = item.affiliatePayoutMode;
      const isRubDebt =
        mode === AFFILIATE_PAYOUT_MODE_RUB_DEBT ||
        (mode !== AFFILIATE_PAYOUT_MODE_POINTS && !ledgerSourceIds.has(sourceId));
      if (!isRubDebt) continue;

      const amount = Math.ceil(Number(item.affiliateAmount) || 0);
      if (amount <= 0) continue;

      let sellerUserId = item.sellerIdAtOrder ? String(item.sellerIdAtOrder) : "";
      const productId = item.productId ? String(item.productId) : "";
      if (!sellerUserId && productId) {
        productIdsNeedingSeller.add(productId);
      }

      debtRowsDraft.push({
        orderId,
        itemIndex,
        productId,
        productName: String(item.productNameAtOrder ?? "").trim() || "Товар",
        amount,
        percentUsed:
          item.affiliatePercentUsed == null
            ? null
            : Math.floor(Number(item.affiliatePercentUsed)),
        paidAt: item.affiliatePaidAt
          ? new Date(item.affiliatePaidAt).toISOString()
          : order.createdAt
            ? new Date(order.createdAt).toISOString()
            : null,
        createdAt: order.createdAt ? new Date(order.createdAt).toISOString() : null,
        sourceId,
        sellerUserId,
      });
    }
  }

  /** @type {Map<string, string>} */
  const sellerIdByProductId = new Map();
  if (productIdsNeedingSeller.size > 0) {
    const products = await ProductModel.find({
      _id: { $in: [...productIdsNeedingSeller] },
    })
      .select("productSeller")
      .lean();
    for (const product of products) {
      if (product?.productSeller) {
        sellerIdByProductId.set(String(product._id), String(product.productSeller));
      }
    }
  }

  const debtRows = debtRowsDraft.map((row) => ({
    ...row,
    sellerUserId:
      String(row.sellerUserId ?? "") ||
      sellerIdByProductId.get(String(row.productId ?? "")) ||
      "",
  }));

  const partyIds = [
    ...new Set(
      [
        ...payouts.map((row) => (row.sellerUserId ? String(row.sellerUserId) : "")),
        ...debtRows.map((row) => String(row.sellerUserId ?? "")),
        ...buyerIdByOrderId.values(),
      ].filter(Boolean),
    ),
  ];
  const parties =
    partyIds.length > 0
      ? await UserModel.find({ _id: { $in: partyIds } })
          .select("userName")
          .lean()
      : [];
  const userNameById = new Map(
    parties.map((row) => [String(row._id), String(row.userName ?? "").trim()]),
  );

  const pointsRows = payouts.map((row) => {
    const meta = resolvePayoutProductMeta(
      row.orderId,
      row.orderItemId,
      byItemId,
      byOrderId,
      String(userId),
    );
    return {
      orderId: row.orderId ? String(row.orderId) : "",
      itemIndex: meta?.itemIndex ?? 0,
      productId: meta?.productId ?? "",
      productName: meta?.productName ?? "",
      amount: Math.ceil(Number(row.amount) || 0),
      percentUsed: row.percentUsed == null ? null : Math.floor(Number(row.percentUsed)),
      status: "paid",
      payoutMode: AFFILIATE_PAYOUT_MODE_POINTS,
      createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : null,
      paidAt: row.createdAt ? new Date(row.createdAt).toISOString() : null,
      sourceId: String(row.sourceId ?? ""),
      sellerUserId: row.sellerUserId ? String(row.sellerUserId) : "",
      sellerName: userNameById.get(String(row.sellerUserId ?? "")) ?? "",
      buyerUserId: buyerIdByOrderId.get(String(row.orderId ?? "")) ?? "",
      buyerName:
        userNameById.get(buyerIdByOrderId.get(String(row.orderId ?? "")) ?? "") ?? "",
    };
  });

  const debtRowsNamed = debtRows.map((row) => ({
    orderId: String(row.orderId),
    itemIndex: Number(row.itemIndex) || 0,
    productId: String(row.productId ?? ""),
    productName: String(row.productName ?? ""),
    amount: Math.ceil(Number(row.amount) || 0),
    percentUsed: row.percentUsed == null ? null : Math.floor(Number(row.percentUsed)),
    status: AFFILIATE_LINE_STATUS_PAID,
    payoutMode: AFFILIATE_PAYOUT_MODE_RUB_DEBT,
    createdAt: row.createdAt ? String(row.createdAt) : null,
    paidAt: row.paidAt ? String(row.paidAt) : null,
    sourceId: String(row.sourceId ?? ""),
    sellerUserId: String(row.sellerUserId ?? ""),
    sellerName: userNameById.get(String(row.sellerUserId ?? "")) ?? "",
    buyerUserId: buyerIdByOrderId.get(String(row.orderId ?? "")) ?? "",
    buyerName:
      userNameById.get(buyerIdByOrderId.get(String(row.orderId ?? "")) ?? "") ?? "",
  }));

  const rows = [...pointsRows, ...debtRowsNamed]
    .sort((a, b) => {
      const aTs = Date.parse(String(a.paidAt ?? a.createdAt ?? "")) || 0;
      const bTs = Date.parse(String(b.paidAt ?? b.createdAt ?? "")) || 0;
      return bTs - aTs;
    })
    .slice(0, EARNINGS_LIST_LIMIT);

  return {
    loyaltyPointsBalance: Number(user?.userLoyaltyPoints) || 0,
    rows,
  };
}
