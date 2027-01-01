import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createConnection } from "node:net";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { MONGO_REPLICA_SET_NAME } from "./mongoReplicaSetDev.mjs";

const requireServer = createRequire(new URL("../server/package.json", import.meta.url));
const config = {
  ...requireServer("dotenv").parse(readFileSync("server/.env")),
  ...process.env,
};
const { MongoClient } = requireServer("mongoose").mongo;
const host = "127.0.0.1";
const children = new Set();
let stopping = false;

function listening(port) {
  return new Promise((resolve) => {
    const socket = createConnection({ host, port });
    const finish = (ok) => {
      socket.destroy();
      resolve(ok);
    };
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
    socket.setTimeout(800, () => finish(false));
  });
}

async function ensureMongo() {
  const { MONGO_URI, DEV_MONGO_BIN, DEV_MONGO_DATA, DEV_MONGO_LOG } = config;
  const uri = new URL(MONGO_URI);
  if (
    uri.protocol !== "mongodb:" ||
    uri.hostname !== host ||
    uri.searchParams.get("replicaSet") !== MONGO_REPLICA_SET_NAME
  ) {
    throw new Error("Expected local MongoDB on 127.0.0.1 with replicaSet=rs0");
  }
  const port = Number(uri.port || 27017);
  if (!(await listening(port))) {
    if (
      !DEV_MONGO_BIN ||
      !DEV_MONGO_DATA ||
      !DEV_MONGO_LOG ||
      !existsSync(join(DEV_MONGO_DATA, "WiredTiger"))
    ) {
      throw new Error(
        "Check DEV_MONGO_* and existing data directory or run npm run mongo:up for Docker",
      );
    }
    const mongo = spawn(
      DEV_MONGO_BIN,
      [
        "--replSet",
        MONGO_REPLICA_SET_NAME,
        "--bind_ip",
        host,
        "--port",
        String(port),
        "--dbpath",
        DEV_MONGO_DATA,
        "--logpath",
        DEV_MONGO_LOG,
        "--logappend",
      ],
      { detached: true, windowsHide: true, stdio: "ignore" },
    );
    mongo.on("error", (err) => stop(1, err.message));
    mongo.on("exit", () => stop(1, "MongoDB stopped. Check " + DEV_MONGO_LOG));
    mongo.unref();
  }
  const client = new MongoClient(MONGO_URI, { serverSelectionTimeoutMS: 45000 });
  try {
    await client.connect();
    await client.db().command({ ping: 1 });
    console.log("MongoDB ready:", client.db().databaseName);
  } finally {
    await client.close();
  }
}

function stop(code, message) {
  if (stopping) return;
  stopping = true;
  if (message) console.error(message);
  for (const child of children) {
    if (process.platform === "win32") {
      spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
        stdio: "ignore",
      });
    } else {
      try {
        process.kill(-child.pid, "SIGTERM");
      } catch (error) {
        if (error.code !== "ESRCH") throw error;
      }
    }
  }
  process.exit(code);
}

function run(cwd, script) {
  const child = spawn(process.execPath, [process.env.npm_execpath, "run", script], {
    cwd,
    // Only Expo should consume interactive terminal shortcuts.
    stdio: [cwd === "mobile" ? "inherit" : "ignore", "inherit", "inherit"],
    detached: process.platform !== "win32",
  });
  children.add(child);
  child.once("error", (err) => stop(1, err.message));
  child.once("exit", (code) => {
    children.delete(child);
    stop(code ?? 1, cwd + " stopped");
  });
}

async function main() {
  const port = Number(config.PORT || 4444);
  if (
    (await listening(port)) ||
    (await listening(Number(process.env.VITE_DEV_PORT ?? 5173))) ||
    (await listening(8081))
  ) {
    throw new Error(
      "API, Vite or Expo port already in use. Stop the previous dev session.",
    );
  }
  await ensureMongo();
  run("server", "start:dev");
  for (let i = 0; i < 90; i++) {
    await sleep(500);
    const response = await fetch("http://" + host + ":" + port + "/health", {
      signal: AbortSignal.timeout(1000),
    }).catch(() => null);
    if (response?.ok && (await response.json()).status === "ok") {
      run("client", "dev");
      run("mobile", "start");
      return;
    }
  }
  throw new Error("API /health timeout");
}

process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
main().catch((err) => stop(1, err.message));
