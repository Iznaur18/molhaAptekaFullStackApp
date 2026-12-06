/**
 * Локальный ремонт: productImageUrls с example.com → файлы из server/uploads.
 * Идемпотентно: трогает только битые URL.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import mongoose from "mongoose";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.resolve(__dirname, "../uploads");
const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb://127.0.0.1:27017/molhaApteka?replicaSet=rs0&directConnection=true";

const isBrokenUrl = (url) => {
  if (typeof url !== "string" || !url.trim()) return true;
  return /example\.com/i.test(url) || url.includes("e2e-product");
};

const listPublicUploadFiles = () => {
  const names = fs.readdirSync(UPLOADS_DIR, { withFileTypes: true });
  return names
    .filter((d) => d.isFile() && /\.(jpe?g|png|webp)$/i.test(d.name))
    .map((d) => d.name)
    .sort();
};

const main = async () => {
  const files = listPublicUploadFiles();
  if (files.length === 0) {
    throw new Error(`Нет публичных картинок в ${UPLOADS_DIR}`);
  }

  await mongoose.connect(MONGO_URI);
  const col = mongoose.connection.db.collection("products");
  const products = await col.find({}).project({ productImageUrls: 1 }).toArray();

  let updated = 0;
  let skipped = 0;
  let i = 0;

  for (const product of products) {
    const urls = Array.isArray(product.productImageUrls)
      ? product.productImageUrls
      : [];
    const needsRepair = urls.length === 0 || urls.some(isBrokenUrl);
    if (!needsRepair) {
      skipped += 1;
      continue;
    }

    const fileA = files[i % files.length];
    const fileB = files[(i + 1) % files.length];
    i += 1;
    const nextUrls = [`/uploads/${fileA}`, `/uploads/${fileB}`];

    await col.updateOne(
      { _id: product._id },
      { $set: { productImageUrls: nextUrls, updatedAt: new Date() } },
    );
    updated += 1;
  }

  console.log(
    JSON.stringify(
      {
        uploadsAvailable: files.length,
        products: products.length,
        updated,
        skipped,
      },
      null,
      2,
    ),
  );
  await mongoose.disconnect();
};

main().catch(async (error) => {
  console.error(error);
  try {
    await mongoose.disconnect();
  } catch {
    /* ignore */
  }
  process.exit(1);
});
