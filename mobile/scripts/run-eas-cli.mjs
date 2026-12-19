import { spawn, execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** Последняя версия, которая стояла в mobile lock до удаления eas-cli из deps. */
export const EAS_CLI_VERSION = "20.1.0";

const extraArgs = process.argv.slice(2);
const npmCli = process.env.npm_execpath;
const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

if (!npmCli || !existsSync(npmCli)) {
  console.error("Запускайте через npm run eas -- <args>");
  process.exit(1);
}

const profileFlagIndex = extraArgs.findIndex(
  (arg) => arg === "--profile" || arg.startsWith("--profile="),
);
const profile =
  profileFlagIndex === -1
    ? ""
    : extraArgs[profileFlagIndex].includes("=")
      ? extraArgs[profileFlagIndex].slice("--profile=".length)
      : (extraArgs[profileFlagIndex + 1] ?? "");

const isProductionBuild = extraArgs.includes("build") && profile === "production";

if (isProductionBuild) {
  const porcelain = execFileSync("git", ["status", "--porcelain"], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  if (porcelain.trim()) {
    console.error(
      "Production-сборка запрещена: рабочая копия грязная. Закоммитьте или уберите локальные правки.",
    );
    process.exit(1);
  }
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
