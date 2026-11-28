import { spawnSync } from "node:child_process";

process.env.EXPO_DEV_CLIENT = "1";

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error("usage: with-dev-client.mjs <cmd> [args...]");
  process.exit(1);
}

const result = spawnSync(args[0], args.slice(1), {
  stdio: "inherit",
  env: process.env,
  shell: true,
});

process.exit(result.status ?? 1);
