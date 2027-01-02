// Import this first in every test file: it sets the environment before the app loads.
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { AttendanceSession } from '../src/models/AttendanceSession.js';
import { EmployeePhoto } from '../src/models/EmployeePhoto.js';
import { Holiday } from '../src/models/Holiday.js';
import { LeaveRequest } from '../src/models/LeaveRequest.js';
import { Message } from '../src/models/Message.js';
import { User } from '../src/models/User.js';

const databaseUri = process.env.MONGODB_URI;

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-secret-that-is-long-enough-to-pass';
process.env.BUSINESS_TIME_ZONE = 'Asia/Colombo';
process.env.MONGODB_URI ||= 'not-configured';

// Pass as test options: skips database tests when no database is configured.
export const needsDatabase = databaseUri ? {} : { skip: 'MONGODB_URI is not set' };

// Uses a separate database per test file, never the application's own.
export async function connectTestDatabase(name) {
  await connectDatabase(databaseUri, { dbName: `hr-attendance-test-${name}` });
}

export async function clearTestDatabase() {
  await User.deleteMany({});
  await AttendanceSession.deleteMany({});
  await EmployeePhoto.deleteMany({});
  await Holiday.deleteMany({});
  await LeaveRequest.deleteMany({});
  await Message.deleteMany({});
  await mongoose.connection.collection('counters').deleteMany({}); // restart employee IDs
}

export { disconnectDatabase };
