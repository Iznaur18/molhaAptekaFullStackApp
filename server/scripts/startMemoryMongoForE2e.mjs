/**
 * B2.7B.2: start mongodb-memory-server for CI e2e without Docker Hub.
 * Writes URI to /tmp/b27b2-mongo-uri.txt (or $B27B2_MONGO_URI_FILE) and stays alive.
 */
import { MongoMemoryServer } from "mongodb-memory-server";
import fs from "node:fs";

const port = Number(process.env.B27B2_MONGO_PORT || 27017);
const uriFile = process.env.B27B2_MONGO_URI_FILE || "/tmp/b27b2-mongo-uri.txt";
const readyFile = process.env.B27B2_MONGO_READY_FILE || "/tmp/b27b2-mongo-ready";

const mongod = await MongoMemoryServer.create({
  instance: { port, dbName: "molha_b27b2_e2e" },
});
const uri = mongod.getUri();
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
