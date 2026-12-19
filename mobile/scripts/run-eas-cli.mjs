import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

/** Последняя версия, которая стояла в mobile lock до удаления eas-cli из deps. */
export const EAS_CLI_VERSION = "20.1.0";

const extraArgs = process.argv.slice(2);
const npmCli = process.env.npm_execpath;

if (!npmCli || !existsSync(npmCli)) {
  console.error("Запускайте через npm run eas -- <args>");
  process.exit(1);
}

const child = spawn(
  process.execPath,
  [npmCli, "exec", "--yes", "--", `eas-cli@${EAS_CLI_VERSION}`, ...extraArgs],
  { stdio: "inherit" },
);

child.on("error", (error) => {
  console.error(error);
  process.exit(1);
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
