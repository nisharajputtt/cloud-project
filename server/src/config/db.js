import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const SCENARIOS_FILE = path.join(DATA_DIR, 'scenarios.json');

let mongoClient = null;
let mongoDb = null;
let storageMode = 'json-file';
let initError = null;

/**
 * Initialize persistent storage.
 * Uses MongoDB when MONGODB_URI is configured (recommended for production/Render/Vercel).
 * Falls back to atomic JSON file persistence for zero-config local development.
 */
export async function initDatabase() {
  const uri = process.env.MONGODB_URI?.trim();
  if (uri) {
    try {
      const { MongoClient } = await import('mongodb');
      const dbName = process.env.MONGODB_DB_NAME?.trim() || 'cloudzen';
      mongoClient = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
      await mongoClient.connect();
      mongoDb = mongoClient.db(dbName);
      await mongoDb.collection('scenarios').createIndex({ createdAt: -1 });
      storageMode = 'mongodb';
      initError = null;
      console.log(`CloudZen storage: connected to MongoDB (${dbName})`);
      return { mode: storageMode, db: mongoDb };
    } catch (err) {
      initError = err.message;
      console.warn(`MongoDB connection failed (${err.message}). Falling back to persistent JSON file storage.`);
    }
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  storageMode = 'json-file';
  console.log(`CloudZen storage: persistent JSON file (${SCENARIOS_FILE})`);
  return { mode: storageMode, filePath: SCENARIOS_FILE };
}

export function getStorageInfo() {
  return {
    mode: storageMode,
    persistent: true,
    filePath: storageMode === 'json-file' ? SCENARIOS_FILE : undefined,
    mongoConnected: storageMode === 'mongodb',
    fallbackReason: initError || undefined,
  };
}

export function getMongoDb() {
  return mongoDb;
}

export function getScenariosFilePath() {
  return SCENARIOS_FILE;
}
