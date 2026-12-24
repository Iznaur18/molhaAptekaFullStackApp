import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const mobileRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const eas = JSON.parse(readFileSync(join(mobileRoot, "eas.json"), "utf8"));
const app = JSON.parse(readFileSync(join(mobileRoot, "app.json"), "utf8"));
const pkg = JSON.parse(readFileSync(join(mobileRoot, "package.json"), "utf8"));

const SDK54_AUTO_IMAGE = "macos-sequoia-15.6-xcode-26.0";
const SDK54_XCODE = "26.0";
const SDK54_IOS_SDK = "26";

const fail = (message) => {
  console.error(`EAS_PREFLIGHT_FAIL ${message}`);
  process.exit(1);
};

const expoRange = String(pkg.dependencies?.expo ?? "");
if (!expoRange.includes("54.")) {
  fail(`Expo SDK не 54: ${expoRange}`);
}

const production = eas.build?.production ?? {};
if (String(production.node ?? "") !== "24.24.0") {
  fail(`production.node должен быть 24.24.0, сейчас ${production.node}`);
}

const image = production.ios?.image ?? production.image ?? "auto";
if (image === "latest") {
  fail("image=latest берёт Xcode 27, для App Store нужен Xcode 26 / iOS SDK 26");
}

const resolvedImage = image === "auto" || image === "sdk-54" ? SDK54_AUTO_IMAGE : image;
if (resolvedImage !== SDK54_AUTO_IMAGE && !String(resolvedImage).includes("xcode-26")) {
  fail(`ожидался образ Xcode 26, сейчас ${resolvedImage}`);
}

console.log(`EXPO_SDK=${expoRange}`);
console.log(`EAS_IMAGE_CONFIG=${image}`);
console.log(`EAS_IMAGE_RESOLVED=${resolvedImage}`);
console.log(`XCODE=${SDK54_XCODE}`);
console.log(`IOS_SDK=${SDK54_IOS_SDK}`);
console.log(`BUNDLE=${app.expo?.ios?.bundleIdentifier ?? ""}`);
console.log("EAS_PREFLIGHT_OK");
console.log("Этот скрипт не запускает eas build/submit.");
