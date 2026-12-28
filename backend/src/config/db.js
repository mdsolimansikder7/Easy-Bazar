import mongoose from "mongoose";
import { MongoClient } from "mongodb";

let mongoClient = null;
let nativeDb = null;
let memoryServer = null;
let activeUri = null;
let isInMemory = false;
let connectPromise = null;

export async function connectDatabase() {
  if (nativeDb && mongoose.connection.readyState === 1) {
    return { db: nativeDb, client: mongoClient, uri: activeUri, isInMemory };
  }

  if (connectPromise) {
    return connectPromise;
  }

  connectPromise = (async () => {
    const configuredUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/easy_bazar";
    const allowFallback =
      !process.env.VERCEL && process.env.ALLOW_IN_MEMORY_FALLBACK === "true";

    let uriToUse = configuredUri;

    try {
      await mongoose.connect(uriToUse, {
        serverSelectionTimeoutMS: 10000,
      });
      activeUri = uriToUse;
      isInMemory = false;
    } catch (err) {
      if (!allowFallback) {
        connectPromise = null;
        console.error("[DB] Failed to connect to MongoDB:", err.message);
        throw err;
      }
      console.warn(
        "[DB] Local MongoDB unreachable (" +
          err.message +
          "). Starting in-memory MongoDB fallback for development..."
      );
      const { MongoMemoryServer } = await import("mongodb-memory-server");
      memoryServer = await MongoMemoryServer.create({
        instance: { dbName: "easy_bazar", launchTimeout: 30000 },
      });
      uriToUse = memoryServer.getUri("easy_bazar");
      await mongoose.connect(uriToUse);
      activeUri = uriToUse;
      isInMemory = true;
    }

    mongoClient = new MongoClient(uriToUse);
    await mongoClient.connect();
    nativeDb = mongoClient.db();

    console.log(
      `[DB] Connected to MongoDB (${isInMemory ? "in-memory dev instance" : "Atlas/Remote"})`
    );

    return { db: nativeDb, client: mongoClient, uri: activeUri, isInMemory };
  })();

  return connectPromise;
}

export function getDbInfo() {
  return {
    connected: mongoose.connection.readyState === 1,
    isInMemory,
    dbName: nativeDb?.databaseName || "easy_bazar",
  };
}
