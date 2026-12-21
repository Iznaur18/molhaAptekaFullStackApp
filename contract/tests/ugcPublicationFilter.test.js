import assert from "node:assert/strict";
import { test } from "node:test";

import { inspectUgcPublicationText } from "../src/ugcPublicationFilter.js";

test("бытовые слова без контекста продажи не блокируются", () => {
  assert.equal(inspectUgcPublicationText("Дубовый стол, крепкий ствол").blocked, false);
  assert.equal(inspectUgcPublicationText("Морская соль для ванны").blocked, false);
  assert.equal(
    inspectUgcPublicationText("Закладка для книги ручной работы").blocked,
    false,
  );
  assert.equal(
    inspectUgcPublicationText("Игрушечный автомат для ребёнка").blocked,
    false,
  );
});

test("предложение наркотиков в контексте продажи блокируется", () => {
  assert.equal(inspectUgcPublicationText("Продам героин оптом").blocked, true);
  assert.equal(inspectUgcPublicationText("Куплю кокаин сегодня").blocked, true);
});

test("жёсткая запретная фраза блокируется без маркера продажи", () => {
  assert.equal(inspectUgcPublicationText("детская порнография архив").blocked, true);
});

test("обычное объявление проходит", () => {
  assert.equal(
    inspectUgcPublicationText("Продам новый телефон, полный комплект").blocked,
    false,
  );
});
