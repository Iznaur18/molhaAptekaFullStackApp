import ProductManageToggleDisplayModel from "../../models/ProductManageToggleDisplayModel.js";
import { successRes } from "../../services/http/index.js";
import { withCoordinatedMediaLinks } from "../../services/upload/withCoordinatedMediaLinks.js";
import { releaseReplacedUploadFile } from "../../services/upload/safelyReleaseUploadFile.js";

/**
 * @param {import('mongoose').Document | Record<string, unknown> | null | undefined} row
 */
const toManageToggleDisplayPayload = (row) => ({
  toggleKey: String(row?.toggleKey ?? ""),
  imageUrl:
    typeof row?.imageUrl === "string" && row.imageUrl.trim()
      ? row.imageUrl.trim()
      : null,
  updatedAt: row?.updatedAt ?? null,
});

/** GET /product/manage-toggle-displays */
export async function getProductManageToggleDisplaysController(_req, res) {
  const rows = await ProductManageToggleDisplayModel.find().lean();
  successRes(res, {
    displays: rows.map(toManageToggleDisplayPayload),
  });
}

/** PATCH /product/manage-toggle-displays/:toggleKey — только admin. */
export async function patchProductManageToggleDisplayController(req, res) {
  const toggleKey = String(req.params.toggleKey ?? "").trim();
  const { imageUrl, resetImageUrl } = req.body ?? {};

  const existing = await ProductManageToggleDisplayModel.findOne({
    toggleKey,
  }).lean();

  /** @type {Record<string, unknown>} */
  const update = {
    updatedBy: req.userId,
  };

  if (resetImageUrl === true) {
    update.imageUrl = null;
  } else if (imageUrl !== undefined) {
    update.imageUrl =
      imageUrl == null || String(imageUrl).trim() === ""
        ? null
        : String(imageUrl).trim();
  }

  const saved = await withCoordinatedMediaLinks([update.imageUrl], (session) =>
    ProductManageToggleDisplayModel.findOneAndUpdate(
      { toggleKey },
      { $set: update },
      { upsert: true, returnDocument: "after", runValidators: true, session },
    ).lean(),
  );

  await releaseReplacedUploadFile({
    previousUrl: existing?.imageUrl,
    nextUrl: saved?.imageUrl,
    ownerUserId: String(req.userId),
  });

  successRes(res, {
    display: toManageToggleDisplayPayload(saved),
  });
}
