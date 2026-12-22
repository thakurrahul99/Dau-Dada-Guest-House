import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer: { stop: () => Promise<unknown> } | null = null;

export async function connectDatabase(): Promise<string> {
  if (mongoose.connection.readyState === 1) {
    return 'already-connected';
  }

  let uri = env.mongodbUri.trim();

  if (!uri && env.useMemoryDb && env.nodeEnv !== 'production') {
    const memoryServerModule = 'mongodb-memory-server';
    const { MongoMemoryServer } = (await import(memoryServerModule)) as {
      MongoMemoryServer: {
        create: (options?: { binary?: { version?: string } }) => Promise<{
          getUri: () => string;
          stop: () => Promise<unknown>;
        }>;
      };
    };
    const mongod = await MongoMemoryServer.create({
      binary: { version: '7.0.14' },
    });
    memoryServer = mongod;
    uri = mongod.getUri();
    console.log('[db] Started in-memory MongoDB instance for local development/testing.');
  }

  if (!uri) {
    throw new Error('MONGODB_URI is not set and USE_MEMORY_DB is disabled.');
  }

  await mongoose.connect(uri, {
    autoIndex: env.nodeEnv !== 'production',
  });

  return uri;
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
