import { EmployeePhoto } from '../models/EmployeePhoto.js';
import { ApiError } from '../utils/ApiError.js';
import { detectImageType } from '../utils/imageType.js';
import { findEmployee } from './employee.controller.js';

export async function getPhoto(req, res) {
  // An administrator who was promoted still has the photo from before.
  const isSelf = req.params.id === req.user.id;
  const employee = isSelf ? req.user : await findEmployee(req.params.id);
  const photo = await EmployeePhoto.findById(employee._id);
  if (!photo) throw new ApiError(404, 'PHOTO_NOT_FOUND', 'This employee has no photo.');
  // The address includes the photo version, so a new photo is always fetched.
  res.set('Cache-Control', 'private, max-age=3600');
  res.type(photo.contentType).send(photo.data);
}

// The request body is the image itself.
export async function savePhoto(req, res) {
  const employee = await findEmployee(req.params.id);
  const contentType = Buffer.isBuffer(req.body) ? detectImageType(req.body) : null;
  if (!contentType) {
    throw new ApiError(400, 'INVALID_IMAGE', 'Choose a JPG, PNG or WebP image.');
  }

  await EmployeePhoto.updateOne(
    { _id: employee._id },
    { $set: { contentType, data: req.body } },
    { upsert: true },
  );
  employee.photoUpdatedAt = new Date();
  await employee.save();
  res.json({ employee: employee.toPublic() });
}

export async function deletePhoto(req, res) {
  const employee = await findEmployee(req.params.id);
  employee.photoUpdatedAt = undefined;
  await employee.save();
  await EmployeePhoto.deleteOne({ _id: employee._id });
  res.json({ employee: employee.toPublic() });
}
