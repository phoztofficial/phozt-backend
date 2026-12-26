import crypto from "crypto";
import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { s3, S3_BUCKET } from "../config/s3.js";

// Images are immutable once uploaded (every upload gets a new random key),
// so browsers and CDNs can cache them for a long time.
const CACHE_CONTROL = "public, max-age=31536000, immutable";

/**
 * Detects the image type from its first bytes. We do not trust the
 * client-supplied mimetype, and we only accept image formats.
 */
function detectImageType(buffer) {
  const head = buffer.subarray(0, 16);

  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) {
    return { ext: "jpg", contentType: "image/jpeg" };
  }
  if (head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { ext: "png", contentType: "image/png" };
  }
  const ascii = head.toString("ascii");
  if (ascii.startsWith("GIF87a") || ascii.startsWith("GIF89a")) {
    return { ext: "gif", contentType: "image/gif" };
  }
  if (ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP") {
    return { ext: "webp", contentType: "image/webp" };
  }
  if (ascii.slice(4, 12) === "ftypavif") {
    return { ext: "avif", contentType: "image/avif" };
  }
  const text = buffer.subarray(0, 512).toString("utf8").trimStart();
  if (text.startsWith("<") && text.includes("<svg")) {
    return { ext: "svg", contentType: "image/svg+xml" };
  }

  throw new Error("Unsupported image type");
}

/** Keeps folder names to safe S3 key segments, e.g. "portfolio/abc/Hero Banner" -> "portfolio/abc/Hero_Banner". */
function sanitizeFolder(folder = "") {
  return folder
    .split("/")
    .map((part) => part.trim().replace(/[^a-zA-Z0-9_-]/g, "_"))
    .filter(Boolean)
    .join("/");
}

/**
 * Uploads an image buffer to S3.
 *
 * Returns { key }, the relative object path (e.g. "footer/3f2a...jpg").
 * Store this key in the database, not a full URL. The frontend adds the
 * base URL when it displays the image (see IMAGE_BASE_URL).
 */
export async function uploadImage(buffer, folder = "uploads") {
  const { ext, contentType } = detectImageType(buffer);
  const key = `${sanitizeFolder(folder) || "uploads"}/${crypto.randomUUID()}.${ext}`;

  await s3.send(
    new PutObjectCommand({
      Bucket: S3_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      CacheControl: CACHE_CONTROL,
    })
  );

  return { key };
}

/**
 * True for a saved image value: an S3 key ("footer/abc.jpg") or a full URL
 * from before the migration. Rejects empty values and inline previews
 * (data:/blob:), which are never stored.
 */
export function isStoredImage(value) {
  return (
    typeof value === "string" &&
    value.trim() !== "" &&
    !/^(data|blob):/i.test(value.trim())
  );
}

/**
 * Deletes an object by key. Values that are still full URLs (images saved
 * before the S3 migration) are ignored, because they are not S3 keys.
 */
export async function deleteImage(key) {
  if (!key || /^https?:\/\//i.test(key)) return;

  await s3.send(
    new DeleteObjectCommand({
      Bucket: S3_BUCKET,
      Key: key,
    })
  );
}
