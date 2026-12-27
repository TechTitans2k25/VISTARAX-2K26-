import sharp from "sharp";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

export type AllowedImageMime = "image/png" | "image/jpeg" | "image/webp";

const STORAGE_ROOT = path.resolve(process.cwd(), process.env.PRIVATE_STORAGE_DIR || "./storage");
const publicPath = path.resolve("public");
if (STORAGE_ROOT === publicPath || STORAGE_ROOT.startsWith(publicPath + path.sep)) {
  throw new Error("Storage must be outside public");
}
const PROOFS_DIR = path.join(STORAGE_ROOT, "proofs");
const QR_DIR = path.join(STORAGE_ROOT, "qr");

function detectImageMimeFromBytes(buf: Buffer): { mime: AllowedImageMime; ext: string } | null {
  if (buf.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { mime: "image/png", ext: "png" };
  }

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }

  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return { mime: "image/webp", ext: "webp" };
  }

  return null;
}

function assertSafeStorageKey(storageKey: string): string {
  // Strictly allow flat alphanumeric/hyphen/underscore/dot filenames (no slashes, no ..)
  if (!/^[a-zA-Z0-9_-]+\.(png|jpg|webp)$/.test(storageKey)) {
    throw new Error("Invalid storage key.");
  }
  return storageKey;
}

export async function savePrivateImage(
  folder: "proofs" | "qr",
  file: File,
  maxBytes: number
): Promise<{
  storageKey: string;
  mimeType: AllowedImageMime;
  fileSize: number;
  sha256Hash: string;
  originalFilename: string;
}> {
  if (file.size <= 0) {
    throw new Error("Uploaded file is empty.");
  }
  if (file.size > maxBytes) {
    const mb = (maxBytes / (1024 * 1024)).toFixed(0);
    throw new Error(`File exceeds maximum allowed size of ${mb} MB.`);
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  // Verify binary magic bytes instead of trusting user-supplied MIME header
  const detected = detectImageMimeFromBytes(buffer);
  if (!detected) {
    throw new Error("Invalid image file. Only genuine PNG, JPG, and WebP images are permitted.");
  }

  // Decode before accepting an image. Strip receipt metadata and trailing content.
  let bytes: Buffer = buffer;
  try {
    const image = sharp(buffer, { limitInputPixels: 16000000, failOn: "warning" });
    const info = await image.metadata();
    if ((info.pages || 1) !== 1 || !["jpeg", "png", "webp"].includes(info.format)) throw new Error();
    const decoded = await image.rotate().resize({ width: 3200, height: 3200, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 92 }).toBuffer();
    if (folder === "proofs") {
      bytes = decoded;
      detected.mime = "image/webp";
      detected.ext = "webp";
    }
  } catch { throw new Error("Invalid image. Upload a single PNG, JPEG or WebP up to 16 megapixels."); }

  const targetDir = folder === "proofs" ? PROOFS_DIR : QR_DIR;
  await fs.mkdir(targetDir, { recursive: true, mode: 0o700 });

  const storageKey = `${crypto.randomUUID()}.${detected.ext}`;
  const fullPath = path.join(targetDir, storageKey);
  await fs.writeFile(fullPath, bytes, { mode: 0o600, flag: "wx" });

  const sha256Hash = crypto.createHash("sha256").update(bytes).digest("hex");
  const safeOriginal = `receipt.${detected.ext}`;

  return {
    storageKey,
    mimeType: detected.mime,
    fileSize: bytes.length,
    sha256Hash,
    originalFilename: safeOriginal,
  };
}

export async function readPrivateImage(
  folder: "proofs" | "qr",
  storageKey: string
): Promise<Buffer | null> {
  const safeKey = assertSafeStorageKey(storageKey);
  const targetDir = folder === "proofs" ? PROOFS_DIR : QR_DIR;
  const fullPath = path.resolve(targetDir, safeKey);
  if (!fullPath.startsWith(targetDir + path.sep)) {
    throw new Error("Path traversal blocked.");
  }
  try {
    return await fs.readFile(fullPath);
  } catch {
    return null;
  }
}

export async function deletePrivateImage(folder: "proofs" | "qr", storageKey: string): Promise<void> {
  try {
    const safeKey = assertSafeStorageKey(storageKey);
    const targetDir = folder === "proofs" ? PROOFS_DIR : QR_DIR;
    const fullPath = path.resolve(targetDir, safeKey);
    if (!fullPath.startsWith(targetDir + path.sep)) return;
    await fs.unlink(fullPath);
  } catch {
    // Ignore missing file on cleanup
  }
}
