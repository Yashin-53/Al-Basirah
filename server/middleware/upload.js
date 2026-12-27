import multer from 'multer';

const types = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

export default multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 4 },
  fileFilter: (req, file, cb) =>
    types.has(file.mimetype) ? cb(null, true) : cb(Object.assign(new Error('Only JPG, PNG, WEBP or GIF photos'), { status: 400 })),
}).array('images', 4);
