import assert from "node:assert/strict";
import { test } from "node:test";

import { SOFT_PANEL_MOTION, SOFT_PANEL_MOTION_ID } from "../dist/softPanelMotion.js";

test("soft-panel canon timings + id", () => {
  assert.equal(SOFT_PANEL_MOTION_ID, "soft-panel");
  assert.equal(SOFT_PANEL_MOTION.id, "soft-panel");
  assert.equal(SOFT_PANEL_MOTION.enterMs, 500);
  assert.equal(SOFT_PANEL_MOTION.exitMs, 750);
  assert.equal(SOFT_PANEL_MOTION.contentFadeMs, 360);
  assert.equal(SOFT_PANEL_MOTION.lockPointerDuringMotion, true);
  assert.equal(SOFT_PANEL_MOTION.enterEasingCss, "cubic-bezier(0.215, 0.61, 0.355, 1)");
  assert.equal(SOFT_PANEL_MOTION.exitEasingCss, "cubic-bezier(0.55, 0.055, 0.675, 1)");
});
