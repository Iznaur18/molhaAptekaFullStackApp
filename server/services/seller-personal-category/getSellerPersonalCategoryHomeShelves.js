import {
  SELLER_PERSONAL_CATEGORY_ACTIVE_SLOT_LIMIT,
  SELLER_PERSONAL_CATEGORY_HOME_SHELF_PRODUCTS_LIMIT,
} from "@molha/api-contract";
import mongoose from "mongoose";

import {
  ProductModel,
  SellerPersonalCategoryModel,
  UserModel,
} from "../../models/index.js";
import { getHiddenSellerIds } from "../access/adminUserGuard.js";
import { attachProductSellerSnapshots } from "../product/attachProductSellerSnapshots.js";
import { buildCatalogVisibleProductFilter } from "../product/curatedProductListHelpers.js";
import { getClosedSellerIdsNow } from "../product/getClosedSellerIdsNow.js";
import { enrichProductApiFields } from "../product/productDiscount.js";
import { buildProductRegionMatch } from "../user/userRegionCatalogFilter.js";

/**
 * Активные платные ЛК + свежие товары продавца для полок на главной.
 *
 * @param {{
 *   viewerRegionCode?: string | null;
 *   viewerUserId?: string | null;
 * }} [input]
 */
export async function getSellerPersonalCategoryHomeShelves({
  viewerRegionCode = null,
  viewerUserId = null,
} = {}) {
  const now = new Date();
  const regionCode = String(viewerRegionCode ?? "").trim();

  const tiles = await SellerPersonalCategoryModel.find({
    activeUntil: { $gt: now },
    ...(regionCode ? { regionCode } : {}),
  })
    .sort({ activeUntil: -1, updatedAt: -1 })
    .limit(SELLER_PERSONAL_CATEGORY_ACTIVE_SLOT_LIMIT)
    .lean();

  if (tiles.length === 0) {
    return { shelves: [] };
  }

  const [hiddenSellerIds, closedSellerIds] = await Promise.all([
    getHiddenSellerIds(),
    getClosedSellerIdsNow({ excludeUserId: viewerUserId }),
  ]);
  const excludeSellerIds = new Set(
    [...hiddenSellerIds, ...closedSellerIds].map(String),
  );

  const visibleTiles = tiles.filter(
    (tile) => tile?.sellerId && !excludeSellerIds.has(String(tile.sellerId)),
  );
  if (visibleTiles.length === 0) {
    return { shelves: [] };
  }

  const sellerIds = visibleTiles.map((tile) => String(tile.sellerId));
  const sellerObjectIds = sellerIds
    .filter((id) => mongoose.Types.ObjectId.isValid(id))
    .map((id) => new mongoose.Types.ObjectId(id));

  const users = await UserModel.find({
    _id: { $in: sellerObjectIds },
    isActiveUser: { $ne: false },
    isBlockedUser: { $ne: true },
  })
    .select("_id userName userAvatarUrl")
    .lean();
  const userById = new Map(users.map((row) => [String(row._id), row]));

  const baseFilter = buildCatalogVisibleProductFilter([...excludeSellerIds]);
  const regionMatch = regionCode ? buildProductRegionMatch(regionCode) : null;

  const productRows = await ProductModel.aggregate([
    {
      $match: {
        ...baseFilter,
        productSeller: { $in: sellerObjectIds },
        ...(regionMatch ?? {}),
      },
    },
    { $sort: { createdAt: -1, _id: -1 } },
    {
      $group: {
        _id: "$productSeller",
        products: { $push: "$$ROOT" },
      },
    },
    {
      $project: {
        products: {
          $slice: ["$products", SELLER_PERSONAL_CATEGORY_HOME_SHELF_PRODUCTS_LIMIT],
        },
      },
    },
  ]);

  const productsBySeller = new Map(
    productRows.map((row) => [String(row._id), row.products ?? []]),
  );

  const allProducts = productRows.flatMap((row) => row.products ?? []);
  const withSnapshots = await attachProductSellerSnapshots(allProducts);
  const enrichedById = new Map(
    withSnapshots.map((row) => [String(row._id), enrichProductApiFields(row)]),
  );

  const shelves = [];
  for (const tile of visibleTiles) {
    const sellerId = String(tile.sellerId);
    const user = userById.get(sellerId);
    if (!user) {
      continue;
    }

    const rawProducts = productsBySeller.get(sellerId) ?? [];
    const products = rawProducts
      .map((row) => enrichedById.get(String(row._id)))
      .filter(Boolean);
    if (products.length === 0) {
      continue;
    }

    const labelFromTile = String(tile.labelRu ?? "").trim();
    const labelFromUser = String(user.userName ?? "").trim();
    const labelRu = labelFromTile || labelFromUser;
    if (!labelRu) {
      continue;
    }

    const imageFromTile =
      typeof tile.imageUrl === "string" && tile.imageUrl.trim()
        ? tile.imageUrl.trim()
        : null;
    const imageFromUser =
      typeof user.userAvatarUrl === "string" && user.userAvatarUrl.trim()
        ? user.userAvatarUrl.trim()
        : null;

    shelves.push({
      personalCategoryId: String(tile._id),
      sellerId,
      labelRu,
      imageUrl: imageFromTile || imageFromUser,
      products,
    });
  }

  return { shelves };
}
