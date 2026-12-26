const crypto = require('crypto');
const fs = require('fs/promises');
const fsSync = require('fs');
const path = require('path');
const multer = require('multer');
const ApiError = require('../utils/ApiError');
const stored = require('../utils/files');

const { storageDir } = require('../config/env');

const UPLOAD_DIR = path.join(storageDir, 'uploads');
// Outside the public uploads folder: only the authenticated download route reads it.
const PRIVATE_DIR = path.join(storageDir, 'private');
fsSync.mkdirSync(UPLOAD_DIR, { recursive: true });
fsSync.mkdirSync(PRIVATE_DIR, { recursive: true });
// Vercel refuses requests above 4.5 MB.
const MAX_BYTES = 4 * 1024 * 1024;
const EXTENSIONS = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => cb(null, crypto.randomUUID() + EXTENSIONS[file.mimetype]),
  }),
  limits: { fileSize: MAX_BYTES, files: 8 },
  fileFilter: (_req, file, cb) =>
    EXTENSIONS[file.mimetype] ? cb(null, true) : cb(ApiError.badRequest('Only JPG, PNG and WebP images are allowed')),
});

const removeFiles = (names) =>
  Promise.all(names.map((name) => stored.remove(UPLOAD_DIR, path.basename(name))));

async function hasTrueType(file) {
  const handle = await fs.open(file.path);
  try {
    const { buffer } = await handle.read(Buffer.alloc(12), 0, 12, 0);
    if (file.mimetype === 'image/jpeg') return buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
    if (file.mimetype === 'application/pdf') return buffer.subarray(0, 5).toString() === '%PDF-';
    if (file.mimetype === 'image/png') return buffer.subarray(1, 4).toString() === 'PNG';
    return buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP';
  } finally {
    await handle.close();
  }
}

/** The declared type comes from the client, so check the file's own signature too. */
async function verifyImages(req, _res, next) {
  try {
    const files = req.files || [];
    if (!files.length) throw ApiError.badRequest('Choose at least one image');
    const checks = await Promise.all(files.map(hasTrueType));
    if (checks.includes(false)) {
      await removeFiles(files.map((f) => f.filename));
      throw ApiError.badRequest('One of the files is not a valid image');
    }
    await Promise.all(files.map((f) => stored.save(UPLOAD_DIR, f.filename)));
    next();
  } catch (err) {
    next(err);
  }
}

const DOCUMENT_EXTENSIONS = { ...EXTENSIONS, 'application/pdf': '.pdf' };
const receiveDocument = multer({
  storage: multer.diskStorage({
    destination: PRIVATE_DIR,
    filename: (_req, file, cb) => cb(null, crypto.randomUUID() + DOCUMENT_EXTENSIONS[file.mimetype]),
  }),
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => (DOCUMENT_EXTENSIONS[file.mimetype] ? cb(null, true) : cb(ApiError.badRequest('Upload a PDF, JPG, PNG or WebP file'))),
}).single('file');

async function verifyDocument(req, res, next) {
  const { file } = req;
  if (!file) return next(ApiError.badRequest('Choose a file'));
  // Whatever fails after this point, a rejected request leaves no file behind.
  res.on('finish', () => res.statusCode >= 400 && stored.remove(PRIVATE_DIR, file.filename).catch(() => {}));
  try {
    if (!(await hasTrueType(file))) throw ApiError.badRequest('The file is damaged or not the type it claims to be');
    await stored.save(PRIVATE_DIR, file.filename);
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = { UPLOAD_DIR, PRIVATE_DIR, removeFiles, uploadDocument: [receiveDocument, verifyDocument], uploadImages: [upload.array('images', 8), verifyImages] };
