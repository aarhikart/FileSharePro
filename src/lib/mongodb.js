import { MongoClient, GridFSBucket } from 'mongodb';

const MONGODB_DB = process.env.MONGODB_DB || 'fileshare_pro';
const globalForMongo = globalThis;

export async function getMongoClient() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('Missing MONGODB_URI environment variable.');
  }

  if (!globalForMongo._mongoClientPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 60000,
    });
    globalForMongo._mongoClientPromise = client.connect().catch((err) => {
      globalForMongo._mongoClientPromise = null;
      throw err;
    });
  }

  return globalForMongo._mongoClientPromise;
}

export async function getDatabase() {
  const client = await getMongoClient();
  return client.db(MONGODB_DB);
}

export async function getUsersCollection() {
  const db = await getDatabase();
  const collection = db.collection('users');

  if (!globalForMongo._usersIndexesReady) {
    globalForMongo._usersIndexesReady = Promise.all([
      collection.createIndex({ userId: 1 }, { unique: true }),
      collection.createIndex({ email: 1 }, { unique: true }),
    ]).catch((err) => {
      globalForMongo._usersIndexesReady = null;
      throw err;
    });
  }

  await globalForMongo._usersIndexesReady;
  return collection;
}

export async function getFilesCollection() {
  const db = await getDatabase();
  const collection = db.collection('file_metadata');

  if (!globalForMongo._filesIndexesReady) {
    globalForMongo._filesIndexesReady = Promise.all([
      collection.createIndex({ fileId: 1 }, { unique: true }),
      collection.createIndex({ shareId: 1 }, { unique: true }),
      collection.createIndex({ ownerId: 1, uploadedAt: -1 }),
      collection.createIndex({ ownerId: 1, isShared: 1 }),
      collection.createIndex({ ownerId: 1, category: 1 }),
    ]).catch((err) => {
      globalForMongo._filesIndexesReady = null;
      throw err;
    });
  }

  await globalForMongo._filesIndexesReady;
  return collection;
}

export async function getNotesCollection() {
  const db = await getDatabase();
  const collection = db.collection('notes');

  if (!globalForMongo._notesIndexesReady) {
    globalForMongo._notesIndexesReady = Promise.all([
      collection.createIndex({ noteId: 1 }, { unique: true }),
      collection.createIndex({ shareId: 1 }, { unique: true }),
      collection.createIndex({ ownerId: 1, updatedAt: -1 }),
    ]).catch((err) => {
      globalForMongo._notesIndexesReady = null;
      throw err;
    });
  }

  await globalForMongo._notesIndexesReady;
  return collection;
}

export async function getGridFSBucket() {
  const db = await getDatabase();
  return new GridFSBucket(db, {
    bucketName: 'uploads',
    chunkSizeBytes: 261120, // 255 KB chunks
  });
}
