const fs = require('fs');
const path = require('path');
const { pipeline } = require('stream/promises');
const crypto = require('crypto');
const mongoose = require('mongoose');

// The database holds every uploaded file. The disk is only a cache, because hosts such as Vercel
// erase it on each restart.
const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'files' });
const key = (dir, name) => `${path.basename(dir)}/${name}`;

/** Copies a file that is already on disk into the database. */
async function save(dir, name) {
  await pipeline(fs.createReadStream(path.join(dir, name)), bucket().openUploadStreamWithId(key(dir, name), name));
}

/** Makes sure the file is on disk, fetching it from the database if needed. False if it exists nowhere. */
async function restore(dir, name) {
  const target = path.join(dir, name);
  if (fs.existsSync(target)) return true;
  if (!(await bucket().find({ _id: key(dir, name) }).hasNext())) return false;
  // Written under another name first, so a parallel request never reads half a file.
  const partial = `${target}.${crypto.randomUUID()}.part`;
  try {
    await pipeline(bucket().openDownloadStream(key(dir, name)), fs.createWriteStream(partial));
    await fs.promises.rename(partial, target);
  } catch (err) {
    await fs.promises.rm(partial, { force: true });
    if (!fs.existsSync(target)) throw err;
  }
  return true;
}

async function remove(dir, name) {
  await fs.promises.rm(path.join(dir, name), { force: true });
  await bucket().delete(key(dir, name)).catch(() => {}); // rejects when the file was never saved
}

module.exports = { save, restore, remove };
