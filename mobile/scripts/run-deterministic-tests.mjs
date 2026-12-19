import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const mobileRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const scriptsDir = join(mobileRoot, "scripts");
const files = readdirSync(scriptsDir)
  .filter((name) => name.endsWith(".test.mjs"))
  .sort();

let failed = 0;
for (const file of files) {
  const run = spawnSync(
    process.execPath,
    ["--import", "tsx", "--test", join("scripts", file)],
    { cwd: mobileRoot, stdio: "inherit", env: process.env },
  );
  if (run.status !== 0) {
    failed += 1;
    process.stderr.write(`FAIL ${file}\n`);
  }
}

process.stdout.write(`deterministic tests: ${files.length} files, fail ${failed}\n`);
process.exit(failed === 0 ? 0 : 1);
