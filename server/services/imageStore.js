import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { v2 as cloudinary } from 'cloudinary';

/**
 * Where uploaded/generated images are kept.
 *  - Cloudinary configured -> uploaded there (served from their fast CDN, smaller format via f_auto,q_auto).
 *  - Otherwise -> saved on this server in server/public/uploads and served at /assets/uploads/... (fine for a single VPS).
 */
export const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const cloudinaryConfigured = () => !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

/** Identify the REAL image type from the first bytes (never trust the filename or the browser's claim). */
export function sniffImage(buf) {
  if (buf.length > 12 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: 'image/png', ext: 'png' };
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
  if (buf.length > 12 && buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return { mime: 'image/webp', ext: 'webp' };
  return null;
}

export async function saveImage(buffer, { folder, name, ext }) {
  if (cloudinaryConfigured()) {
    cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET });
    const url = await new Promise((resolve, reject) =>
      cloudinary.uploader.upload_stream({ folder, public_id: name, resource_type: 'image' }, (e, r) => (e ? reject(e) : resolve(r.secure_url))).end(buffer));
    return url.replace('/upload/', '/upload/f_auto,q_auto/');
  }
  const dir = path.join(publicDir, 'uploads', folder);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, `${name}.${ext}`), buffer);
  return `/assets/uploads/${folder}/${name}.${ext}`;
}

/** Remove a file we saved on this server (images hosted on Cloudinary are left alone). */
export async function removeLocalImage(url) {
  if (!url?.startsWith('/assets/uploads/')) return;
  const file = path.join(publicDir, url.replace('/assets/', ''));
  if (file.startsWith(path.join(publicDir, 'uploads'))) await fs.rm(file, { force: true });
}
