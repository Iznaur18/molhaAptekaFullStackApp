import {
  PRODUCT_PICKUP_LOCATIONS_MAX,
  PRODUCT_PICKUP_LOCATION_DEFAULT_REQUIRED_MESSAGE,
} from "@molha/api-contract";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  canAddPickupLocationAddress,
  canUseSavedAddressAsPickupLocation,
  manualPickupLocations,
  normalizePickupLocations,
  pickupLocationFromSavedAddress,
  isPickupAddressAmongLocations,
  pickupLocationsFromSelectedAddresses,
  pickupLocationsLimit,
  pickupLocationsSummary,
  setDefaultPickupLocation,
  validateProductPickupLocationsList,
} from "../entities/product/lib/productPickupLocationsFromSavedAddresses.ts";

const mobileRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = resolve(mobileRoot, "..");
const readMobileFile = (p) => readFileSync(resolve(mobileRoot, p), "utf8");
const readRepoFile = (p) => readFileSync(resolve(repoRoot, p), "utf8");

const addr = (over = {}) => ({
  id: "a",
  label: "Склад",
  line: "г Москва, ул Тверская, д 1",
  flat: "",
  geo: { lat: 55.7, lon: 37.6 },
  ...over,
});

test("адрес без координат в точку не годится", () => {
  assert.equal(canUseSavedAddressAsPickupLocation(addr()), true);
  assert.equal(canUseSavedAddressAsPickupLocation(addr({ geo: null })), false);
  assert.equal(canUseSavedAddressAsPickupLocation(addr({ line: "  " })), false);
  assert.equal(
    canUseSavedAddressAsPickupLocation(addr({ geo: { lat: "x", lon: 37.6 } })),
    false,
  );
});

test("сохранённый адрес разворачивается в точку", () => {
  assert.deepEqual(pickupLocationFromSavedAddress(addr(), true), {
    id: "a",
    label: "Склад",
    address: "г Москва, ул Тверская, д 1",
    lat: 55.7,
    lon: 37.6,
    isDefault: true,
  });
});

test("выбираются только отмеченные и только с координатами", () => {
  const list = [
    addr({ id: "a" }),
    addr({ id: "b", line: "г Москва, ул Арбат, д 5" }),
    addr({ id: "c", line: "г Москва, ул Лесная, д 3", geo: null }),
  ];

  const picked = pickupLocationsFromSelectedAddresses(list, ["a", "c"]);
  assert.deepEqual(
    picked.map((item) => item.id),
    ["a"],
    "адрес без координат отбрасывается",
  );
});

test("ровно одна основная точка", () => {
  const list = [addr({ id: "a" }), addr({ id: "b", line: "г Москва, ул Арбат, д 5" })];

  const first = pickupLocationsFromSelectedAddresses(list, ["a", "b"]);
  assert.deepEqual(
    first.map((item) => item.isDefault),
    [true, false],
    "без прежней основной берётся первая",
  );

  const kept = pickupLocationsFromSelectedAddresses(list, ["a", "b"], "b");
  assert.deepEqual(
    kept.map((item) => item.isDefault),
    [false, true],
    "прежняя основная сохраняется, если ещё выбрана",
  );

  const dropped = pickupLocationsFromSelectedAddresses(list, ["a", "b"], "zzz");
  assert.deepEqual(
    dropped.map((item) => item.isDefault),
    [true, false],
    "если прежняя основная снята — снова первая",
  );
});

test("повтор адреса отбрасывается — его запрещает контракт", () => {
  const list = [addr({ id: "a" }), addr({ id: "b" })];
  const picked = pickupLocationsFromSelectedAddresses(list, ["a", "b"]);
  assert.equal(picked.length, 1);
});

test("лимит точек берётся из контракта", () => {
  const lib = readMobileFile(
    "entities/product/lib/productPickupLocationsFromSavedAddresses.ts",
  );
  assert.match(lib, /PRODUCT_PICKUP_LOCATIONS_MAX/);
  assert.doesNotMatch(lib, /length >= 5\b/, "лимит не должен быть зашит числом");

  const contract = readRepoFile("contract/src/productPickupLocations.js");
  assert.match(contract, /PRODUCT_PICKUP_LOCATIONS_MAX = 5/);
});

test("пикер адресов умеет мультиселект и пункт «другой», как web", () => {
  const picker = readMobileFile("entities/address/ui/SavedAddressPicker.tsx");
  const webPickup = readRepoFile(
    "client/src/entities/product/ui/ProductPickupLocationFields.jsx",
  );
  assert.match(picker, /multiSelect\?: boolean;/);
  assert.match(picker, /accessibilityRole=\{multiSelect \? "checkbox" : "radio"\}/);
  // Web показывает «Указать другой на карте» и в мультиселекте самовывоза.
  assert.match(webPickup, /PRODUCT_PICKUP_UI\.SAVED_ADDRESS_OTHER/);
  assert.match(picker, /onOtherPress\?: \(\) => void;/);
  assert.match(
    picker,
    /Boolean\(otherLabel\) && \(multiSelect \? typeof onOtherPress === "function" : true\)/,
  );
  assert.match(picker, /isOptionDisabled\?\.\(item\.id\) === true/);
});

test("подписи самовывоза заведены", () => {
  const copy = readMobileFile("shared/config/appUiCopy.ts");
  for (const key of [
    "SAVED_ADDRESSES_LABEL",
    "ADD_LOCATION",
    "PICKUP_MULTI_HINT",
    "LOCATION_NEEDS_COORDS",
  ]) {
    assert.ok(copy.includes(key), `нет ${key}`);
  }
});

const point = (over = {}) => ({
  id: "p1",
  label: "",
  address: "г Москва, ул Арбат, д 5",
  lat: 55.75,
  lon: 37.59,
  isDefault: false,
  ...over,
});

test("ручная точка переживает переключение адреса книги", () => {
  const book = [addr({ id: "a" }), addr({ id: "b", line: "г Москва, ул Ленина, д 2" })];
  const manual = point({ id: "manual-1" });
  const current = [...pickupLocationsFromSelectedAddresses(book, ["a"], null), manual];

  assert.deepEqual(
    manualPickupLocations(current, book).map((item) => item.id),
    ["manual-1"],
  );

  // Продавец ставит галочку на втором адресе книги: ручная точка остаётся.
  const fromBook = pickupLocationsFromSelectedAddresses(book, ["a", "b"], "a");
  const next = normalizePickupLocations(
    [...fromBook, ...manualPickupLocations(current, book)],
    "a",
  );
  assert.deepEqual(
    next.map((item) => item.id),
    ["a", "b", "manual-1"],
  );

  // И снятие галочки со всей книги её тоже не трогает.
  const cleared = normalizePickupLocations(
    [...pickupLocationsFromSelectedAddresses(book, [], "a"), manual],
    "a",
  );
  assert.deepEqual(
    cleared.map((item) => item.id),
    ["manual-1"],
  );
  assert.equal(cleared[0].isDefault, true);
});

test("normalizePickupLocations держит ровно одну основную и лимит", () => {
  const many = Array.from({ length: 9 }, (_, index) =>
    point({ id: `p${index}`, address: `адрес ${index}`, isDefault: true }),
  );
  const next = normalizePickupLocations(many, "p3");
  assert.equal(next.length, PRODUCT_PICKUP_LOCATIONS_MAX);
  assert.deepEqual(
    next.filter((item) => item.isDefault).map((item) => item.id),
    ["p3"],
  );

  // Прежней основной в наборе нет — основной становится первая.
  assert.equal(normalizePickupLocations(many, "нет-такой")[0].isDefault, true);
  assert.deepEqual(normalizePickupLocations([], "p1"), []);
});

test("дубль адреса и адрес без координат добавить нельзя", () => {
  const current = [point()];
  assert.equal(
    canAddPickupLocationAddress(current, "г Москва, ул Тверская, д 9", 55.7, 37.6),
    true,
  );
  // Тот же адрес другим регистром/пробелами — контрактный ключ дублей тот же.
  assert.equal(
    canAddPickupLocationAddress(current, "  Г МОСКВА, УЛ АРБАТ, Д 5 ", 55.75, 37.59),
    false,
  );
  assert.equal(
    canAddPickupLocationAddress(current, "г Тула, ул Мира, д 3", null, 37.6),
    false,
  );
  assert.equal(canAddPickupLocationAddress(current, "   ", 55.7, 37.6), false);

  const full = Array.from({ length: PRODUCT_PICKUP_LOCATIONS_MAX }, (_, index) =>
    point({ id: `p${index}`, address: `адрес ${index}` }),
  );
  assert.equal(canAddPickupLocationAddress(full, "новый адрес", 55.7, 37.6), false);
});

test("шаг мастера рисует кнопку добавления и удаление точки", () => {
  const source = readMobileFile("entities/product/ui/ProductPickupLocationFields.tsx");
  const webPickup = readRepoFile(
    "client/src/entities/product/ui/ProductPickupLocationFields.jsx",
  );
  assert.ok(source.includes("PRODUCT_PICKUP_UI.ADD_LOCATION"), "нет кнопки добавления");
  assert.ok(webPickup.includes("PRODUCT_PICKUP_UI.ADD_LOCATION"), "web без кнопки");
  // Пустой список книги: карта открывается кнопкой ADD_LOCATION.
  assert.ok(source.includes("onPress={openCustomMap}"), "кнопка не подключена");
  assert.ok(
    source.includes("onOtherPress={openCustomMap}"),
    "пункт «другой» не открывает карту",
  );
  // Снятие галочки с ручной точки убирает её из списка.
  assert.ok(
    source.includes("commitPoints(pickupLocations.filter((point) => point.id !== id))"),
    "нет удаления ручной точки",
  );
  assert.ok(
    source.includes("PRODUCT_PICKUP_UI.LOCATIONS_MAX(locationsLimit)"),
    "нет подсказки про лимит",
  );

  const copy = readMobileFile("shared/config/appUiCopy.ts");
  assert.ok(copy.includes("REMOVE_LOCATION"), "нет копирайта REMOVE_LOCATION");
});

test("validateProductPickupLocationsList повторяет правила контракта", () => {
  // Пустой список не ошибка: обязательное легаси-поле адреса сервер сам
  // заворачивает в единственную точку.
  assert.equal(validateProductPickupLocationsList([]), null);

  const ok = [
    point({ id: "p1", isDefault: true }),
    point({ id: "p2", address: "г Тула, ул Мира, д 3" }),
  ];
  assert.equal(validateProductPickupLocationsList(ok), null);

  assert.equal(
    validateProductPickupLocationsList([point({ isDefault: false })]),
    PRODUCT_PICKUP_LOCATION_DEFAULT_REQUIRED_MESSAGE,
  );
  assert.equal(
    validateProductPickupLocationsList([
      point({ id: "p1", isDefault: true }),
      point({ id: "p2", address: "г Тула, ул Мира, д 3", isDefault: true }),
    ]),
    PRODUCT_PICKUP_LOCATION_DEFAULT_REQUIRED_MESSAGE,
  );

  const tooMany = Array.from({ length: PRODUCT_PICKUP_LOCATIONS_MAX + 1 }, (_, index) =>
    point({
      id: `p${index}`,
      address: `г Тула, ул Мира, д ${index}`,
      isDefault: index === 0,
    }),
  );
  assert.match(validateProductPickupLocationsList(tooMany), /Не больше/);

  assert.ok(
    validateProductPickupLocationsList([point({ isDefault: true, address: "дом" })]),
    "короткий адрес обязан отвергаться",
  );
  assert.ok(
    validateProductPickupLocationsList([point({ isDefault: true, lat: null })]),
    "точка без координат обязана отвергаться",
  );
  assert.match(
    validateProductPickupLocationsList([
      point({ id: "p1", isDefault: true }),
      point({ id: "p2", address: "  Г МОСКВА, УЛ АРБАТ, Д 5  " }),
    ]),
    /уже добавлен/,
  );
  assert.match(
    validateProductPickupLocationsList([
      point({ isDefault: true, label: "я".repeat(31) }),
    ]),
    /Метка не длиннее/,
  );
});

test("набранный адрес виден среди точек без оглядки на регистр", () => {
  const points = [point({ isDefault: true })];
  assert.equal(isPickupAddressAmongLocations("г Москва, ул Арбат, д 5", points), true);
  assert.equal(
    isPickupAddressAmongLocations("  Г МОСКВА, УЛ АРБАТ, Д 5 ", points),
    true,
  );
  assert.equal(isPickupAddressAmongLocations("г Тула, ул Мира, д 3", points), false);
  assert.equal(isPickupAddressAmongLocations("   ", points), false);
});

test("шаг мастера проверяет список и не теряет набранный адрес", () => {
  const source = readMobileFile("features/create-product/ui/CreateProductScreen.tsx");
  assert.ok(
    source.includes("validateProductPickupLocationsList(points)"),
    "шаг не проверяет список точек",
  );
  assert.ok(
    source.includes("PRODUCT_PICKUP_UI.ERROR_ADDRESS_NOT_ADDED"),
    "шаг молча теряет набранный адрес",
  );
  // Легаси-поля обязаны собираться из основной точки, иначе сервер сохранит
  // адрес, которого продавец в списке не видел.
  assert.ok(
    source.includes("syncLegacyPickupFieldsFromLocations(form.productPickupLocations)"),
    "легаси-поля не синхронизируются со списком",
  );
  // Создание и правка идут через общий fulfillmentFields — адрес из legacyPickup.
  assert.ok(
    source.includes("productPickupAddress: legacyPickup.productPickupAddress"),
    "адрес должен браться из legacyPickup",
  );
  assert.ok(
    source.includes("...fulfillmentFields"),
    "создание и правка обязаны слать общий fulfillmentFields",
  );
  assert.equal(
    (source.match(/\.\.\.fulfillmentFields/g) ?? []).length,
    2,
    "fulfillmentFields должен уходить и в create, и в patch",
  );
  // Пустой список в патче отправлять нельзя: сервер схлопнул бы мультиточки.
  assert.equal(
    (source.match(/form\.productPickupLocations\.length > 0/g) ?? []).length,
    2,
    "нет guard'ов на пустой список",
  );
});

test("основная точка меняется тапом и не размножается", () => {
  const points = [
    point({ id: "p1", isDefault: true }),
    point({ id: "p2", address: "г Тула, ул Мира, д 3" }),
    point({ id: "p3", address: "г Тверь, ул Софьи, д 8" }),
  ];

  const next = setDefaultPickupLocation(points, "p3");
  assert.deepEqual(
    next.filter((item) => item.isDefault).map((item) => item.id),
    ["p3"],
  );
  assert.equal(validateProductPickupLocationsList(next), null);
  // Порядок и содержимое точек тап не трогает.
  assert.deepEqual(
    next.map((item) => item.address),
    points.map((item) => item.address),
  );

  // Неизвестный id ничего не переносит: молчаливая смена основной хуже отказа.
  assert.deepEqual(setDefaultPickupLocation(points, "нет-такой"), points);
  assert.deepEqual(setDefaultPickupLocation([], "p1"), []);

  // Исходный набор не мутируется.
  assert.equal(points[0].isDefault, true);
  assert.equal(points[2].isDefault, false);
});

test("шаг мастера показывает основную точку, как web", () => {
  const source = readMobileFile("entities/product/ui/ProductPickupLocationFields.tsx");
  const picker = readMobileFile("entities/address/ui/SavedAddressPicker.tsx");
  const webPickup = readRepoFile(
    "client/src/entities/product/ui/ProductPickupLocationFields.jsx",
  );
  const lib = readMobileFile(
    "entities/product/lib/productPickupLocationsFromSavedAddresses.ts",
  );
  // Web не даёт отдельный тап «сделать основной»: первая выбранная — default,
  // бейдж LABEL_DEFAULT. Хелпер setDefaultPickupLocation остаётся в lib.
  assert.ok(
    webPickup.includes("USER_SAVED_ADDRESSES_UI.LABEL_DEFAULT"),
    "web не показывает основную точку",
  );
  assert.ok(
    picker.includes("USER_SAVED_ADDRESSES_UI.LABEL_DEFAULT"),
    "мобилка не показывает бейдж основной точки",
  );
  assert.ok(picker.includes("item.isDefault"), "пикер не читает isDefault");
  assert.ok(
    source.includes("isDefault: point.isDefault"),
    "ручные точки не прокидывают isDefault в пикер",
  );
  assert.ok(
    lib.includes("export const setDefaultPickupLocation"),
    "чистая смена основной удалена из lib",
  );
  assert.ok(
    source.includes("selectedIds={selectedPointIds}"),
    "пикер не получает полный список выбранных точек",
  );
});

test("экран проверки показывает все точки, а не одну", () => {
  assert.equal(
    pickupLocationsSummary(
      [
        point({ id: "p1", isDefault: true }),
        point({ id: "p2", address: "г Тула, ул Мира, д 3" }),
      ],
      "г Тверь, ул Софьи, д 8",
    ),
    "г Москва, ул Арбат, д 5; г Тула, ул Мира, д 3",
  );
  // Точек нет — показываем легаси-адрес, его сервер завернёт в единственную точку.
  assert.equal(
    pickupLocationsSummary([], "  г Тверь, ул Софьи, д 8 "),
    "г Тверь, ул Софьи, д 8",
  );
  assert.equal(pickupLocationsSummary([], ""), "");
  // Пустые адреса в списке не дают висячих «; ».
  assert.equal(
    pickupLocationsSummary(
      [point({ id: "p1", address: "  " }), point({ id: "p2" })],
      "запас",
    ),
    "г Москва, ул Арбат, д 5",
  );

  const source = readMobileFile("features/create-product/ui/CreateProductScreen.tsx");
  const webReview = readRepoFile(
    "client/src/entities/product/ui/create-product-sections/CreateProductReviewSection.jsx",
  );
  assert.match(
    source,
    /pickupLocationsSummary\(\s*form\.productPickupLocations/,
    "экран проверки всё ещё показывает одно легаси-поле",
  );
  assert.match(
    webReview,
    /form\.productPickupLocations/,
    "web review не читает список точек",
  );
});

test("адрес книги без координат догеокодируется, а не блокируется", () => {
  const source = readMobileFile("entities/product/ui/ProductPickupLocationFields.tsx");
  // Раньше опция гасилась просто из-за отсутствия geo — веб так не делает.
  assert.ok(
    !/isOptionDisabled=\{\(id\) => \{[\s\S]{0,300}!canUseSavedAddressAsPickupLocation/.test(
      source,
    ),
    "адрес без координат не должен блокироваться сам по себе",
  );
  assert.ok(
    source.includes("resolvePickupGeoForSavedAddress(item)"),
    "нет догеокодирования при выборе адреса",
  );
  assert.ok(source.includes("unresolvedIds.includes(id)"), "нет отметки о неудаче");
  assert.ok(
    source.includes("PRODUCT_PICKUP_UI.LOCATION_RESOLVING"),
    "нет подсказки на время запроса",
  );

  const resolver = readMobileFile(
    "entities/product/lib/resolvePickupGeoForSavedAddress.ts",
  );
  // Ошибка подсказок не должна ронять шаг — адрес просто останется без точки.
  assert.ok(resolver.includes("} catch {"), "резолвер обязан глотать ошибку подсказок");
  assert.ok(
    resolver.includes("ADDRESS_SUGGEST_MIN_QUERY_LENGTH"),
    "короткую строку в подсказки слать нельзя",
  );
  assert.ok(
    resolver.includes("pickAddressSuggestionForGeo"),
    "координаты берём только у подсказки с домом",
  );
  const contractPick = readRepoFile("contract/src/addressSuggest.js");
  assert.ok(
    contractPick.includes("hasDadataSuggestionHouseNumber"),
    "контракт больше не требует дом у подсказки",
  );

  const copy = readMobileFile("shared/config/appUiCopy.ts");
  assert.ok(copy.includes("LOCATION_RESOLVING"), "нет копирайта LOCATION_RESOLVING");
});

test("склад без самовывоза ограничен одной точкой, как в вебе", () => {
  assert.equal(pickupLocationsLimit(true), PRODUCT_PICKUP_LOCATIONS_MAX);
  assert.equal(pickupLocationsLimit(false), 1);

  const two = [
    point({ id: "p1", isDefault: true }),
    point({ id: "p2", address: "г Тула, ул Мира, д 3" }),
  ];
  assert.deepEqual(
    normalizePickupLocations(two, "p1", pickupLocationsLimit(false)).map((i) => i.id),
    ["p1"],
  );
  assert.deepEqual(
    normalizePickupLocations(two, "p1", pickupLocationsLimit(true)).map((i) => i.id),
    ["p1", "p2"],
  );
  // Лимит меньше единицы набор не обнуляет.
  assert.equal(normalizePickupLocations(two, "p1", 0).length, 1);

  // Кнопка «добавить точку» тоже уважает лимит склада.
  assert.equal(
    canAddPickupLocationAddress([point()], "г Тула, ул Мира, д 3", 55.7, 37.6, 1),
    false,
  );
  assert.equal(
    canAddPickupLocationAddress([point()], "г Тула, ул Мира, д 3", 55.7, 37.6, 5),
    true,
  );

  const source = readMobileFile("entities/product/ui/ProductPickupLocationFields.tsx");
  const webPickup = readRepoFile(
    "client/src/entities/product/ui/ProductPickupLocationFields.jsx",
  );
  // Web: multiSelectEnabled = pickup || courier; иначе одна точка склада.
  assert.ok(
    webPickup.includes(
      "const multiSelectEnabled = pickupEnabled || courierDeliveryEnabled;",
    ),
    "web сменил правило лимита склада",
  );
  assert.ok(
    source.includes("pickupLocationsLimit(pickupEnabled || courierDeliveryEnabled)"),
    "шаг не учитывает режим склада",
  );
  // При лимите в одну точку выбор обязан заменять прежний, а не срезаться.
  assert.ok(
    source.includes("locationsLimit === 1"),
    "нет замены выбора при лимите в одну точку",
  );
  assert.ok(
    !source.includes("PRODUCT_PICKUP_LOCATIONS_MAX"),
    "лимит в шаге должен идти только через pickupLocationsLimit",
  );
});
