import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({ secure: true });

function uploadPhoto(file) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ resource_type: 'image', asset_folder: 'al-basirah/posts' }, (error, result) => {
      if (error) return reject(error);
      if (!result?.secure_url || !result.public_id) return reject(new Error('Cloudinary returned an incomplete photo result'));
      resolve({ secure_url: result.secure_url, public_id: result.public_id });
    });
    stream.end(file.buffer);
  });
}

export async function deletePhotos(images = []) {
  await Promise.all(images.map(async (image) => {
    const publicId = image && typeof image === 'object' ? image.public_id : null;
    if (!publicId) return;
    const result = await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
    if (!['ok', 'not found'].includes(result.result)) {
      throw new Error(`Cloudinary could not delete photo ${publicId}`);
    }
  }));
}

export async function uploadPhotos(files = []) {
  const uploaded = [];
  try {
    for (const file of files) uploaded.push(await uploadPhoto(file));
    return uploaded;
  } catch (error) {
    try {
      await deletePhotos(uploaded);
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], 'Photo upload failed and uploaded photo cleanup also failed');
    }
    throw error;
  }
}
