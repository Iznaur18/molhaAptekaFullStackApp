import { invalidateCatalogProductsCache } from "../../product/catalogProductsResponseCache.js";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";

import { PRODUCT_FULFILLMENT_SOURCE_PROFILE } from "@molha/api-contract";

import {
  ONEC_EXCHANGE_DIRECTION_COMMERCEML,
  ONEC_EXCHANGE_STATUS_ERROR,
  ONEC_EXCHANGE_STATUS_SUCCESS,
  ONEC_SYNC_STATUS_ERROR,
  ONEC_SYNC_STATUS_SUCCESS,
} from "../../../constants/onecConstants.js";
import {
  ONEC_IMPORT_KIND_CATALOG,
  ONEC_IMPORT_KIND_OFFERS,
  ONEC_IMPORT_KIND_UNKNOWN,
  ONEC_IMPORT_STATUS_COMPLETED,
  ONEC_IMPORT_STATUS_FAILED,
  ONEC_IMPORT_STATUS_PENDING,
  ONEC_IMPORT_STATUS_PROCESSING,
} from "../../../constants/onecExchangeConstants.js";
import {
  OneCCategoryMappingModel,
  OneCExchangeLogModel,
  OneCExchangeSessionModel,
  OneCImportJobModel,
  ProductModel,
  UserModel,
} from "../../../models/index.js";
import { formatLogError, logServerEvent } from "../../../utils/logServerEvent.js";
import { resolveSellerDefaultPickupFromUser } from "../../product/bulkImport/resolveSellerDefaultPickupFromUser.js";
import { resolveProductPickupWriteFields } from "../../product/productPickupLocations.js";
import { applyProductSaleCityFields } from "../../product/ruCityNormalized.js";
import {
  buildProductFieldsFromSellerDefaults,
  resolveSellerDefaultsForProductWrite,
  SELLER_COMMERCE_DEFAULTS_SELECT,
} from "../../seller/sellerCommerceDefaults.js";
import { enforceSellerStorePause } from "../../seller/sellerStorePause.js";
import { createOneCCatalogApplier } from "./applyOneCCatalogProducts.js";
import { createOneCOffersApplier } from "./applyOneCOffers.js";
import {
  dropStaleHeldOneCProducts,
  materializeHeldOneCProduct,
} from "./onecHeldProducts.js";
import {
  createMultiRootImageResolver,
  resolveOneCImportTarget,
} from "./resolveOneCImportTarget.js";
import {
  createOneCCategoryResolver,
  saveOneCCategoryTree,
} from "./onecCategoryMappings.js";
import { parseCommerceMlCatalog } from "./parseCommerceMlCatalog.js";
import { parseCommerceMlOffers } from "./parseCommerceMlOffers.js";

/** Больше проблем в журнал не пишем — продавцу хватит, чтобы понять картину. */
const MAX_ISSUES = 100;

/**
 * Точка самовывоза и город для карточек берутся из профиля продавца:
 * CommerceML их не содержит, а без адреса товар нельзя купить.
 *
 * Источников два, и порядок важен. Основной — раздел «Доставка и оплата»
 * (`sellerFulfillmentDefaults`): он для того и заведён, чтобы продавец с
 * тысячей карточек правил адрес один раз. Запасной — старые одиночные поля
 * профиля, для тех, кто новый раздел ещё не открывал.
 *
 * Пока читались только старые поля, выгрузка молча ломалась: у продавца с
 * заполненной «Доставкой и оплатой», но пустым `userAddressGeo`, резолвер
 * отдавал `null`, и все карточки создавались с выключенным самовывозом и без
 * адреса. Повторная выгрузка не лечила — долив дефолтов брал их отсюда же.
 *
 * @param {string} sellerId
 * @returns {Promise<{ defaults: Record<string, unknown>; warning: string }>}
 */
export async function resolveSellerProductDefaults(sellerId) {
  const user = await UserModel.findById(sellerId)
    .select(
      `${SELLER_COMMERCE_DEFAULTS_SELECT} userAddress userAddressFlat userAddressGeo`,
    )
    .lean();

  const profileDefaults = await resolveSellerDefaultsForProductWrite(user);
  if (profileDefaults) {
    const saleCity = applyProductSaleCityFields(undefined);
    return {
      defaults: {
        productSaleCity: saleCity.productSaleCity,
        productSaleCityNormalized: saleCity.productSaleCityNormalized,
        ...buildProductFieldsFromSellerDefaults(profileDefaults),
        // Карточка из 1С своего адреса не имеет и иметь не может, поэтому
        // следует профилю: правка раздела разойдётся по ней одним updateMany,
        // а не потребует новой выгрузки.
        productFulfillmentSource: PRODUCT_FULFILLMENT_SOURCE_PROFILE,
      },
      warning: "",
    };
  }

  try {
    const pickup = resolveSellerDefaultPickupFromUser(user);
    const write = await resolveProductPickupWriteFields(pickup);
    const saleCity = applyProductSaleCityFields(undefined);
    return {
      defaults: {
        productSaleCity: saleCity.productSaleCity,
        productSaleCityNormalized: saleCity.productSaleCityNormalized,
        productRegionCode: write.productRegionCode ?? "",
        productPickupAddress: write.productPickupAddress,
        productPickupLat: write.productPickupLat,
        productPickupLon: write.productPickupLon,
        productPickupLocation: write.productPickupLocation,
        productPickupLocations: write.productPickupLocations,
        productPickupEnabled: true,
        productDeliveryEnabled: false,
      },
      warning: "",
    };
  } catch (error) {
    // Не роняем импорт: карточки создадутся, но останутся вне витрины, пока
    // продавец не заполнит адрес — это видно в журнале обмена.
    return {
      defaults: { productPickupEnabled: false, productDeliveryEnabled: false },
      warning:
        error instanceof Error
          ? error.message
          : "Не удалось определить адрес самовывоза продавца",
    };
  }
}

/**
 * @param {string} sellerId
 * @param {Map<string, number>} groupCounts
 */
async function saveGroupProductCounts(sellerId, groupCounts) {
  if (groupCounts.size === 0) return;
  await OneCCategoryMappingModel.bulkWrite(
    [...groupCounts.entries()].map(([externalId, productCount]) => ({
      updateOne: {
        filter: { sellerId, externalId },
        update: { $set: { productCount } },
      },
    })),
    { ordered: false },
  );
}

/**
 * SHA-256 файла потоком: каталог бывает на сотни мегабайт, целиком в память
 * его тянуть нельзя.
 *
 * @param {string} filePath
 * @returns {Promise<string>}
 */
async function hashFile(filePath) {
  const hash = createHash("sha256");
  const stream = createReadStream(filePath);
  for await (const chunk of stream) {
    hash.update(chunk);
  }
  return hash.digest("hex");
}

/**
 * Присылала ли 1С ровно этот же файл в прошлый успешный разбор.
 *
 * Сам разбор не пропускаем: за час товар мог измениться на сайте (модерация,
 * правка продавца), и повторная выгрузка эти расхождения возвращает к тому,
 * что лежит в 1С. А вот знать, что каталог не менялся, полезно: если флаг
 * стоит в журнале обмена каждый час, значит расписание в 1С гоняет полную
 * выгрузку впустую и его стоит проредить или включить «только изменения».
 *
 * @param {{ sellerId: string; filename: string; jobId: unknown; fileHash: string }} params
 * @returns {Promise<boolean>}
 */
async function isIdenticalToPreviousImport({ sellerId, filename, jobId, fileHash }) {
  if (!fileHash) return false;

  const previous = await OneCImportJobModel.findOne({
    sellerId,
    filename,
    _id: { $ne: jobId },
    status: ONEC_IMPORT_STATUS_COMPLETED,
    fileHash: { $ne: "" },
  })
    .sort({ createdAt: -1 })
    .select("fileHash")
    .lean();

  return previous?.fileHash === fileHash;
}

/**
 * Очередь разбора на каждого продавца.
 *
 * 1С шлёт файлы строго по очереди и ждёт `success` на каждый, но мы отвечаем
 * сразу и разбираем в фоне — без этой цепочки `offers.xml` обгонял бы
 * `import.xml` и не находил ещё не созданные карточки (цена и остаток
 * терялись бы молча).
 *
 * @type {Map<string, Promise<unknown>>}
 */
const sellerImportQueues = new Map();

/**
 * Подстраховка на случай, когда задачи одного продавца разбирают разные
 * процессы (api и worker): ждём, пока доработает более ранняя задача.
 *
 * @param {{ _id: unknown; sellerId: unknown; createdAt: Date }} job
 */
async function waitForEarlierJobs(job) {
  const deadline = Date.now() + 60_000;

  while (Date.now() < deadline) {
    const earlier = await OneCImportJobModel.countDocuments({
      sellerId: job.sellerId,
      _id: { $ne: job._id },
      createdAt: { $lt: job.createdAt },
      status: {
        $in: [ONEC_IMPORT_STATUS_PENDING, ONEC_IMPORT_STATUS_PROCESSING],
      },
    });
    if (earlier === 0) return;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  // Зависшая задача не должна блокировать обмен навсегда — идём дальше,
  // худший случай виден в статистике как «предложение без карточки».
  logServerEvent("warn", {
    event: "onec.commerceml_import_order_timeout",
    jobId: String(job._id),
  });
}

/**
 * Разобрать один присланный 1С файл и применить его к каталогу продавца.
 *
 * Задачи одного продавца выполняются строго последовательно, в порядке
 * поступления от 1С.
 *
 * @param {string} jobId
 */
export async function processOneCImportJob(jobId) {
  const head = await OneCImportJobModel.findById(jobId).select("sellerId").lean();
  if (!head) {
    throw new Error(`OneCImportJob ${jobId} не найден`);
  }

  const key = String(head.sellerId);
  const previous = sellerImportQueues.get(key) ?? Promise.resolve();
  const current = previous.catch(() => {}).then(() => runOneCImportJob(jobId));

  // В Map кладём «проглатывающую» обёртку, иначе падение одной задачи
  // оборвало бы цепочку для всех следующих файлов этого обмена.
  const guarded = current.catch(() => {});
  sellerImportQueues.set(key, guarded);

  try {
    return await current;
  } finally {
    // Не даём Map расти бесконечно: убираем ключ, если после нас никто не встал.
    if (sellerImportQueues.get(key) === guarded) {
      sellerImportQueues.delete(key);
    }
  }
}

/**
 * @param {string} jobId
 */
async function runOneCImportJob(jobId) {
  const job = await OneCImportJobModel.findById(jobId);
  if (!job) {
    throw new Error(`OneCImportJob ${jobId} не найден`);
  }
  if (
    job.status === ONEC_IMPORT_STATUS_COMPLETED ||
    job.status === ONEC_IMPORT_STATUS_FAILED
  ) {
    return job.stats ?? null;
  }

  await waitForEarlierJobs(job);

  job.status = ONEC_IMPORT_STATUS_PROCESSING;
  job.startedAt = new Date();
  job.issues = [];
  job.errorMessage = "";
  await job.save();

  const sellerId = String(job.sellerId);
  const startedAt = job.startedAt;

  /** @type {Array<{ externalId: string; name: string; message: string }>} */
  const issues = [];
  const addIssue = (issue) => {
    if (issues.length >= MAX_ISSUES) return;
    issues.push({
      externalId: String(issue.externalId ?? "").slice(0, 200),
      name: String(issue.name ?? "").slice(0, 300),
      message: String(issue.message ?? "").slice(0, 500),
    });
  };

  try {
    const user = await UserModel.findById(sellerId)
      .select("oneCIntegration.exchange productModerationTrusted")
      .lean();
    const exchange = user?.oneCIntegration?.exchange ?? {};
    // Доверенный продавец грузит каталог тысячами позиций — очередь модерации
    // такой обмен всё равно не разобрала бы.
    const moderationTrusted = user?.productModerationTrusted === true;

    const session = await OneCExchangeSessionModel.findOne({
      sessionId: job.sessionId,
    }).lean();
    if (!session) {
      throw new Error(
        `Сессия обмена ${job.sessionId} истекла — временные файлы уже убраны`,
      );
    }

    const target = await resolveOneCImportTarget({
      session,
      filename: job.filename,
    });
    const xmlFiles = [target];

    if (target.kind === ONEC_IMPORT_KIND_UNKNOWN) {
      throw new Error(
        `${job.filename} не похож на файл CommerceML (ждём import*/offers*/prices*/rests*.xml)`,
      );
    }

    // Путь и распознанный тип фиксируем в задаче — по ним потом видно,
    // что именно разбиралось.
    job.filePath = target.filePath;
    job.kind = target.kind;
    job.fileHash = await hashFile(target.filePath);

    const identicalToPrevious = await isIdenticalToPreviousImport({
      sellerId,
      filename: job.filename,
      jobId: job._id,
      fileHash: job.fileHash,
    });
    if (identicalToPrevious) {
      logServerEvent("info", {
        event: "onec.commerceml_import_identical",
        sellerId,
        jobId: String(job._id),
        filename: job.filename,
      });
    }

    const { defaults: sellerDefaults, warning } =
      await resolveSellerProductDefaults(sellerId);
    if (warning) {
      addIssue({ externalId: "", name: "", message: warning });
    }

    const resolveImagePath = createMultiRootImageResolver(target.rootDirs);

    /** @type {Record<string, unknown>} */
    const stats = {
      files: xmlFiles.map((row) => row.filename),
      identicalToPrevious,
    };
    let fullCatalogSeen = false;

    for (const file of xmlFiles) {
      if (file.kind === ONEC_IMPORT_KIND_CATALOG) {
        /** @type {Awaited<ReturnType<typeof createOneCCategoryResolver>> | null} */
        let resolver = null;
        /** @type {ReturnType<typeof createOneCCatalogApplier> | null} */
        let applier = null;

        const ensureApplier = async () => {
          if (applier) return applier;
          resolver = await createOneCCategoryResolver(sellerId);
          applier = createOneCCatalogApplier({
            sellerId,
            resolver,
            sellerDefaults,
            resolveImagePath,
            onIssue: addIssue,
            seenAt: startedAt,
            moderationTrusted,
          });
          return applier;
        };

        const parsed = await parseCommerceMlCatalog({
          filePath: file.filePath,
          onGroups: async (groups) => {
            await saveOneCCategoryTree(sellerId, groups);
          },
          onProducts: async (products) => {
            const target = await ensureApplier();
            await target.applyBatch(products);
          },
        });

        const target = await ensureApplier();
        await saveGroupProductCounts(sellerId, target.groupCounts);

        if (!parsed.onlyChanges) fullCatalogSeen = true;
        stats.catalog = {
          ...target.stats,
          groups: parsed.groups,
          products: parsed.products,
          onlyChanges: parsed.onlyChanges,
          mappedGroups: resolver?.mappedCount ?? 0,
          totalGroups: resolver?.totalCount ?? 0,
        };
        continue;
      }

      if (file.kind !== ONEC_IMPORT_KIND_OFFERS) continue;

      /**
       * Резолвер категорий нужен только на «оживление» отложенной
       * номенклатуры, а это редкий случай — заводим лениво.
       *
       * @type {Awaited<ReturnType<typeof createOneCCategoryResolver>> | null}
       */
      let offersResolver = null;

      const offersApplier = createOneCOffersApplier({
        sellerId,
        priceTypeIds: exchange.priceTypeIds ?? [],
        warehouseIds: exchange.warehouseIds ?? [],
        onIssue: addIssue,
        seenAt: startedAt,
        materializeHeld: async ({ held, price, stock }) => {
          offersResolver ??= await createOneCCategoryResolver(sellerId);
          return materializeHeldOneCProduct({
            sellerId,
            held,
            resolver: offersResolver,
            sellerDefaults,
            price,
            stock,
            seenAt: startedAt,
            moderationTrusted,
          });
        },
      });

      const parsed = await parseCommerceMlOffers({
        filePath: file.filePath,
        onDictionaries: async ({ priceTypes, warehouses }) => {
          /** @type {Record<string, unknown>} */
          const set = {};
          if (priceTypes.length > 0) {
            set["oneCIntegration.exchange.knownPriceTypes"] = priceTypes;
          }
          if (warehouses.length > 0) {
            set["oneCIntegration.exchange.knownWarehouses"] = warehouses;
          }
          if (Object.keys(set).length === 0) return;
          await UserModel.updateOne({ _id: sellerId }, { $set: set });
        },
        onOffers: async (offers) => {
          await offersApplier.applyBatch(offers);
        },
      });

      stats.offers = {
        ...(stats.offers ?? {}),
        [file.filename]: { ...offersApplier.stats, parsed: parsed.offers },
      };
    }

    // Полная выгрузка каталога = «на сайте должно остаться ровно это».
    // Частичную (`СодержитТолькоИзменения`) так трактовать нельзя — снесли бы
    // всё, что 1С в этот раз просто не присылала.
    if (fullCatalogSeen) {
      // Отсечка — по началу ВСЕЙ сессии обмена, а не этой задачи: большой
      // каталог 1С режет на `import0_1.xml`, `import0_2.xml`…, и по началу
      // задачи разбор второго файла снимал бы с витрины товары первого.
      const exchangeStartedAt = session.createdAt ?? startedAt;

      const stale = await ProductModel.updateMany(
        {
          productSeller: sellerId,
          productFromOneC: true,
          $or: [
            { product1cSeenAt: null },
            { product1cSeenAt: { $lt: exchangeStartedAt } },
          ],
          $and: [
            {
              $or: [{ productIsAvailable: true }, { productStockQuantity: { $gt: 0 } }],
            },
          ],
        },
        { $set: { productIsAvailable: false, productStockQuantity: 0 } },
      );
      stats.deactivated = stale.modifiedCount ?? 0;

      // Отстойник живёт по тому же правилу: чего нет в полной выгрузке, того
      // нет и в 1С — держать описание больше незачем.
      stats.heldDropped = await dropStaleHeldOneCProducts({
        sellerId,
        before: exchangeStartedAt,
      });
    }

    // Магазин на паузе: остатки из 1С не должны вернуть товары на витрину.
    await enforceSellerStorePause(sellerId);

    job.status = ONEC_IMPORT_STATUS_COMPLETED;
    job.stats = stats;
    job.issues = issues;
    invalidateCatalogProductsCache();
    job.finishedAt = new Date();
    await job.save();

    await UserModel.updateOne(
      { _id: sellerId },
      {
        $set: {
          "oneCIntegration.exchange.lastExchangeAt": new Date(),
          "oneCIntegration.lastSyncAt": new Date(),
          "oneCIntegration.lastSyncStatus": ONEC_SYNC_STATUS_SUCCESS,
          "oneCIntegration.lastSyncError": "",
          "oneCIntegration.lastSyncSummary": stats,
        },
      },
    );

    await OneCExchangeLogModel.create({
      sellerId,
      direction: ONEC_EXCHANGE_DIRECTION_COMMERCEML,
      status: ONEC_EXCHANGE_STATUS_SUCCESS,
      message: `CommerceML: ${job.filename}`,
      summary: stats,
      triggeredBy: "exchange",
    });

    return stats;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Ошибка разбора файла 1С";

    job.status = ONEC_IMPORT_STATUS_FAILED;
    job.errorMessage = message.slice(0, 2000);
    job.issues = issues;
    job.finishedAt = new Date();
    await job.save();

    await UserModel.updateOne(
      { _id: sellerId },
      {
        $set: {
          "oneCIntegration.lastSyncAt": new Date(),
          "oneCIntegration.lastSyncStatus": ONEC_SYNC_STATUS_ERROR,
          "oneCIntegration.lastSyncError": message.slice(0, 2000),
        },
      },
    );

    await OneCExchangeLogModel.create({
      sellerId,
      direction: ONEC_EXCHANGE_DIRECTION_COMMERCEML,
      status: ONEC_EXCHANGE_STATUS_ERROR,
      message: `CommerceML ${job.filename}: ${message}`.slice(0, 2000),
      triggeredBy: "exchange",
    });

    logServerEvent("error", {
      event: "onec.commerceml_import_failed",
      sellerId,
      jobId: String(job._id),
      filename: job.filename,
      ...formatLogError(error),
    });

    throw error;
  }
}

/**
 * Дозапустить брошенные задачи разбора: без Redis они выполняются inline и
 * могут не пережить рестарт процесса ровно в момент обмена.
 */
export async function resumeStalledOneCImportJobs() {
  const stalled = await OneCImportJobModel.find({
    status: { $in: [ONEC_IMPORT_STATUS_PENDING, ONEC_IMPORT_STATUS_PROCESSING] },
    createdAt: { $lt: new Date(Date.now() - 15 * 60 * 1000) },
  })
    .select("_id")
    .limit(20)
    .lean();

  let restarted = 0;
  for (const row of stalled) {
    try {
      await OneCImportJobModel.updateOne(
        { _id: row._id },
        { $set: { status: ONEC_IMPORT_STATUS_PENDING } },
      );
      await processOneCImportJob(String(row._id));
      restarted += 1;
    } catch (error) {
      logServerEvent("warn", {
        event: "onec.commerceml_import_resume_failed",
        jobId: String(row._id),
        ...formatLogError(error),
      });
    }
  }

  return { restarted };
}
