import mongoose from 'mongoose';

// Pass `dbName` to use a different database from the one named in the URI.
export async function connectDatabase(uri, { dbName } = {}) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000, dbName });
  // Wait for the unique indexes: they are what prevents duplicates and double check-ins.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === mongoose.ConnectionStates.connected;
}
