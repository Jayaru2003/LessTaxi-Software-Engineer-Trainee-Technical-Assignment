const SIZE = 400; // pixels, enough for the largest place a photo is shown

export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Crops an image file to a small square JPEG. Drawing it again also leaves out
// hidden details, such as the place where it was taken. Fails if it is no image.
export async function preparePhoto(file) {
  if (!PHOTO_TYPES.includes(file.type)) throw new Error("Unsupported type");
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);

  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext("2d");
  context.fillStyle = "white"; // behind transparent images
  context.fillRect(0, 0, SIZE, SIZE);
  context.imageSmoothingQuality = "high";
  context.drawImage(
    image,
    (image.width - side) / 2,
    (image.height - side) / 4, // in tall photos the face is above the middle
    side,
    side,
    0,
    0,
    SIZE,
    SIZE,
  );
  image.close();

  const photo = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.85),
  );
  if (!photo) throw new Error("The image could not be converted");
  return photo;
}
