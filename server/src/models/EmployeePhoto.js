import mongoose from 'mongoose';

// Kept apart from the user, so that loading users never loads their images.
const employeePhotoSchema = new mongoose.Schema({
  _id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // the employee: one photo each
  contentType: { type: String, required: true },
  data: { type: Buffer, required: true },
});

export const EmployeePhoto = mongoose.model('EmployeePhoto', employeePhotoSchema);
