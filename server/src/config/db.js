import mongoose from 'mongoose';

// Pass `dbName` to use a different database from the one named in the URI.
export async function connectDatabase(uri, { dbName } = {}) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000, dbName });
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === mongoose.ConnectionStates.connected;
}
