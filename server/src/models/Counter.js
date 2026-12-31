import mongoose from 'mongoose';

// Named counters, used to generate IDs that are never repeated.
const counterSchema = new mongoose.Schema({
  _id: String,
  value: { type: Number, default: 0 },
});

const Counter = mongoose.model('Counter', counterSchema);

// The increase is atomic, so two simultaneous requests always get different numbers.
export async function nextEmployeeId() {
  const counter = await Counter.findOneAndUpdate(
    { _id: 'employeeId' },
    { $inc: { value: 1 } },
    { upsert: true, returnDocument: 'after' },
  );
  return `EMP-${String(counter.value).padStart(4, '0')}`;
}
