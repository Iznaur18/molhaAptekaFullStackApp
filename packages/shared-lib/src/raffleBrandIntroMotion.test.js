import assert from "node:assert/strict";
import { test } from "node:test";

import {
  RAFFLE_BRAND_INTRO_MOTION,
  armRaffleBrandIntro,
  clearRaffleBrandIntro,
  flushRaffleBrandIntroNavigate,
  getRaffleBrandIntroGeneration,
  isRaffleBrandIntroPending,
  resetRaffleBrandIntroArm,
  subscribeRaffleBrandIntro,
} from "../dist/raffleBrandIntroMotion.js";

test("raffle brand intro timings + deferred navigate", () => {
  resetRaffleBrandIntroArm();
  assert.equal(RAFFLE_BRAND_INTRO_MOTION.enterMs, 400);
  assert.equal(RAFFLE_BRAND_INTRO_MOTION.holdMs, 1400);
  assert.equal(RAFFLE_BRAND_INTRO_MOTION.fadeMs, 450);

  let navigated = 0;
  armRaffleBrandIntro(() => {
    navigated += 1;
  });
  assert.equal(isRaffleBrandIntroPending(), true);
  assert.equal(navigated, 0);
  assert.equal(getRaffleBrandIntroGeneration(), 1);

  flushRaffleBrandIntroNavigate();
  assert.equal(navigated, 1);
  flushRaffleBrandIntroNavigate();
  assert.equal(navigated, 1);

  clearRaffleBrandIntro();
  assert.equal(isRaffleBrandIntroPending(), false);

  const gens = [];
  const unsubscribe = subscribeRaffleBrandIntro((gen) => {
    gens.push(gen);
  });
  armRaffleBrandIntro();
  armRaffleBrandIntro();
  assert.deepEqual(gens, [2, 3]);
  unsubscribe();
});
