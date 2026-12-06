import assert from "node:assert/strict";
import test from "node:test";

/** Зеркало формулы из useVisualViewportKeyboardBottomInset (baseline). */
const resolveInset = (baselineHeight, viewport) => {
  if (!viewport) {
    return 0;
  }
  return Math.max(0, Math.round(baselineHeight - viewport.height - viewport.offsetTop));
};

test("baseline inset ловит клавиатуру когда innerHeight тоже ужался", () => {
  // До клавиатуры: 800. После Android Chrome: innerHeight=420, vv.height=420 →
  // против живой высоты inset=0; против baseline=800 → 380.
  assert.equal(resolveInset(800, { height: 420, offsetTop: 0 }), 380);
  assert.equal(resolveInset(420, { height: 420, offsetTop: 0 }), 0);
});

test("учитывает offsetTop visualViewport", () => {
  assert.equal(resolveInset(800, { height: 420, offsetTop: 100 }), 280);
});

test("не уходит в минус", () => {
  assert.equal(resolveInset(800, { height: 900, offsetTop: 0 }), 0);
  assert.equal(resolveInset(800, null), 0);
});
