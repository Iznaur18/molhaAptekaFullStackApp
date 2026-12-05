/**
 * КАНОН локального Expo Go (docs/deploy/SHPARGALKA-LOCAL.md).
 * Проверено: 2026-11-28; iPhone снова OK 2026-12-02.
 *
 * - только `--go --offline --port 8081` (без `--lan`/`--tunnel`)
 * - REACT_NATIVE_PACKAGER_HOSTNAME = host из EXPO_PUBLIC_API_URL
 * - телефон в той же LAN; VPN на телефоне выкл; URL: exp://<LAN>:8081
 * - expo login не нужен
 *
 * Usage:
 *   node ./scripts/start-expo-go.mjs
 *   node ./scripts/start-expo-go.mjs --clear
 */
import { Buffer } from "node:buffer";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mobileRoot = path.resolve(__dirname, "..");
const envPath = path.join(mobileRoot, ".env");

const loadDotEnv = () => {
  if (!fs.existsSync(envPath)) {
    return;
  }
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    const eq = trimmed.indexOf("=");
    if (eq <= 0) {
      continue;
    }
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
};

const hostFromApiUrl = (apiUrl) => {
  try {
    return new URL(apiUrl).hostname;
  } catch {
    return "";
  }
};

loadDotEnv();

const apiUrl = (process.env.EXPO_PUBLIC_API_URL ?? "").trim();
const lanHost = hostFromApiUrl(apiUrl);

if (!lanHost || lanHost === "127.0.0.1" || lanHost === "localhost") {
  console.error(
    [
      "EXPO_PUBLIC_API_URL должен быть LAN IP ПК, не 127.0.0.1.",
      "Пример в mobile/.env:",
      "  EXPO_PUBLIC_API_URL=http://192.168.100.164:4444",
      "Узнать IP: ipconfig → IPv4 Ethernet/Wi‑Fi.",
    ].join("\n"),
  );
  process.exit(1);
}

process.env.REACT_NATIVE_PACKAGER_HOSTNAME = lanHost;
process.env.EXPO_OFFLINE = "1";
process.env.EXPO_NO_DEPENDENCY_VALIDATION = "1";
process.env.EXPO_NO_TELEMETRY ??= "1";
delete process.env.CI;

const expUrl = `exp://${lanHost}:8081`;
fs.writeFileSync(path.join(mobileRoot, "expo-connect-url.txt"), `${expUrl}\n`, "utf8");

try {
  const QR = (await import("qrcode-generator")).default;
  const zlib = await import("node:zlib");
  const qr = QR(0, "M");
  qr.addData(expUrl);
  qr.make();
  const size = qr.getModuleCount();
  const cell = 10;
  const margin = 4;
  const dim = (size + margin * 2) * cell;
  const crc32 = (buf) => {
    let c = ~0;
    for (let i = 0; i < buf.length; i += 1) {
      c ^= buf[i];
      for (let k = 0; k < 8; k += 1) {
        c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
      }
    }
    return ~c >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const typeB = Buffer.from(type);
    const crcB = Buffer.alloc(4);
    crcB.writeUInt32BE(crc32(Buffer.concat([typeB, data])));
    return Buffer.concat([len, typeB, data, crcB]);
  };
  const raw = Buffer.alloc((dim * 4 + 1) * dim);
  for (let y = 0; y < dim; y += 1) {
    raw[y * (dim * 4 + 1)] = 0;
    for (let x = 0; x < dim; x += 1) {
      const mx = Math.floor(x / cell) - margin;
      const my = Math.floor(y / cell) - margin;
      const dark = mx >= 0 && my >= 0 && mx < size && my < size && qr.isDark(my, mx);
      const i = y * (dim * 4 + 1) + 1 + x * 4;
      const v = dark ? 0 : 255;
      raw[i] = v;
      raw[i + 1] = v;
      raw[i + 2] = v;
      raw[i + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(dim, 0);
  ihdr.writeUInt32BE(dim, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  fs.writeFileSync(path.join(mobileRoot, "expo-lan-qr.png"), png);
} catch (err) {
  console.warn("QR PNG skip:", err instanceof Error ? err.message : err);
}

fs.writeFileSync(
  path.join(mobileRoot, "expo-go-connect.html"),
  `<!doctype html><meta charset=utf-8><title>Expo Go</title>
<body style="font-family:system-ui;display:grid;place-items:center;min-height:100vh;margin:0;background:#111;color:#fff">
<div style="text-align:center">
<h1>Gitorg → Expo Go</h1>
<p>ПК и телефон в одной Wi‑Fi (${lanHost})</p>
<img src="expo-lan-qr.png" width="360" height="360" alt="QR"/>
<p style="font-size:20px;word-break:break-all"><a style="color:#7dd3fc" href="${expUrl}">${expUrl}</a></p>
<p>Expo Go → Scan QR / Enter URL вручную</p>
</div></body>
`,
  "utf8",
);

console.log("");
console.log("=== Expo Go (LAN / offline) ===");
console.log(`API:  ${apiUrl}`);
console.log(`QR:   ${expUrl}`);
console.log("Файлы: mobile/expo-lan-qr.png , mobile/expo-go-connect.html");
console.log("Нельзя: --lan/--tunnel вместе с --offline; 127.0.0.1 в API URL.");
console.log("");

const extraArgs = process.argv.slice(2).filter((a) => a !== "--");
const expoArgs = ["expo", "start", "--go", "--offline", "--port", "8081", ...extraArgs];

const child = spawn("npx", expoArgs, {
  cwd: mobileRoot,
  env: process.env,
  stdio: "inherit",
  shell: true,
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
