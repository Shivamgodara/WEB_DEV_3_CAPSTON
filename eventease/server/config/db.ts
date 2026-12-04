import mongoose from 'mongoose';

let connectionAttempted = false;
let lastConnectionError: string | null = null;
let memoryServerInstance: { stop: () => Promise<boolean> } | null = null;
let connectionMode: 'atlas' | 'local' | 'embedded' | 'disconnected' = 'disconnected';

function isLocalMongoUri(uri: string): boolean {
  return /^mongodb:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/i.test(uri.trim());
}

async function startEmbeddedMongo(): Promise<boolean> {
  try {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create({
      instance: {
        dbName: 'eventease',
      },
    });
    memoryServerInstance = mongod;
    const memUri = mongod.getUri();
    await mongoose.connect(memUri);
    lastConnectionError = null;
    connectionMode = 'embedded';
    console.log('[Database] Connected to embedded MongoDB instance (eventease).');
    return true;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to start embedded MongoDB';
    lastConnectionError = message;
    connectionMode = 'disconnected';
    console.error('[Database] Embedded MongoDB error:', message);
    return false;
  }
}

export async function connectDatabase(): Promise<boolean> {
  const uri = process.env.MONGODB_URI?.trim();
  connectionAttempted = true;

  if (!uri) {
    return startEmbeddedMongo();
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: isLocalMongoUri(uri) ? 2000 : 8000,
    });
    lastConnectionError = null;
    connectionMode = isLocalMongoUri(uri) ? 'local' : 'atlas';
    console.log('[Database] Connected to MongoDB successfully.');
    return true;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to connect to MongoDB';
    if (isLocalMongoUri(uri)) {
      // Local mongod daemon is not running in this environment; fall back cleanly to embedded MongoDB
      return startEmbeddedMongo();
    }
    lastConnectionError = message;
    connectionMode = 'disconnected';
    console.error('[Database] MongoDB connection error:', message);
    return false;
  }
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect().catch(() => undefined);
  if (memoryServerInstance) {
    await memoryServerInstance.stop().catch(() => undefined);
    memoryServerInstance = null;
  }
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

export function getDatabaseStatus(): {
  connected: boolean;
  configured: boolean;
  attempted: boolean;
  mode: 'atlas' | 'local' | 'embedded' | 'disconnected';
  error: string | null;
} {
  return {
    connected: isDatabaseConnected(),
    configured: Boolean(process.env.MONGODB_URI?.trim()),
    attempted: connectionAttempted,
    mode: isDatabaseConnected() ? connectionMode : 'disconnected',
    error: isDatabaseConnected() ? null : lastConnectionError,
  };
}
