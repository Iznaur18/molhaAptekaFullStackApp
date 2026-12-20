/**
 * CI e2e: replica set нужен транзакциям координации медиа.
 * Пишет URI в /tmp/b27b2-mongo-uri.txt (или $B27B2_MONGO_URI_FILE) и не завершается.
 */
import { MongoMemoryReplSet } from "mongodb-memory-server";
import fs from "node:fs";

const port = Number(process.env.B27B2_MONGO_PORT || 27017);
const uriFile = process.env.B27B2_MONGO_URI_FILE || "/tmp/b27b2-mongo-uri.txt";
const readyFile = process.env.B27B2_MONGO_READY_FILE || "/tmp/b27b2-mongo-ready";
const dbName = process.env.B27B2_MONGO_DB || "molha_e2e_ci";

const mongod = await MongoMemoryReplSet.create({
  replSet: { count: 1, storageEngine: "wiredTiger" },
  instanceOpts: [{ port }],
});
await mongod.waitUntilRunning();
const rawUri = mongod.getUri(dbName);
const uri = rawUri.includes("?")
  ? `${rawUri}&retryWrites=false`
  : `${rawUri}?retryWrites=false`;
fs.writeFileSync(uriFile, uri);
fs.writeFileSync(readyFile, "ok");
console.log(`memory_mongo_ready uri=${uri}`);

const shutdown = async () => {
  try {
    await mongod.stop();
  } catch (e) {
    console.error("mongod_stop_error", e);
  }
  process.exit(0);
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

await new Promise(() => {});
