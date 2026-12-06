import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

import { resolveUserStoryStripEmptyPlaceholderCount } from "../entities/user-story/lib/resolveUserStoryStripEmptyPlaceholderCount.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const readMobile = (p) => readFileSync(join(ROOT, p), "utf8");
const readClient = (p) => readFileSync(join(ROOT, "../client/src", p), "utf8");

test("empty placeholder count fills track when no other stories", () => {
  assert.equal(
    resolveUserStoryStripEmptyPlaceholderCount({
      trackWidth: 321,
      occupiedItemCount: 1,
    }),
    3,
  );
  assert.equal(
    resolveUserStoryStripEmptyPlaceholderCount({
      trackWidth: 321,
      occupiedItemCount: 2,
    }),
    2,
  );
  assert.equal(
    resolveUserStoryStripEmptyPlaceholderCount({
      trackWidth: 0,
      occupiedItemCount: 1,
    }),
    0,
  );
});

test("stories strip wires empty placeholders when no other rings", () => {
  const mobile = readMobile("features/home-feed/ui/UserStoriesStrip.tsx");
  const items = readMobile("features/home-feed/ui/UserStoryStripItems.tsx");
  const web = readClient("entities/user-story/ui/UserStoriesStrip.jsx");
  const css = readClient("entities/user-story/ui/UserStoriesStrip.css");

  assert.match(mobile, /hasOtherStories/);
  assert.match(mobile, /StoryEmptyPlaceholder/);
  assert.match(items, /ringPlaceholder/);
  assert.match(web, /user-stories-strip__ring_placeholder/);
  assert.match(css, /\.user-stories-strip__ring_placeholder/);
  assert.match(web, /resolveUserStoryStripEmptyPlaceholderCount/);
});
