import "server-only";
import { mkdir, writeFile, readFile, unlink } from "fs/promises";
import path from "path";
import { randomBytes } from "crypto";
import sharp from "sharp";
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

// Dosya depolama: STORAGE_DRIVER=local (sunucu diski) ya da s3 (AWS S3, Cloudflare R2, MinIO vb. S3 uyumlu).
const LOCAL_ROOT = path.join(process.cwd(), "storage", "uploads");

let s3: S3Client | null = null;
function getS3() {
  if (!s3) {
    s3 = new S3Client({
      region: process.env.S3_REGION || "auto",
      endpoint: process.env.S3_ENDPOINT || undefined,
      forcePathStyle: !!process.env.S3_FORCE_PATH_STYLE,
      credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID!, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY! },
    });
  }
  return s3;
}

const isS3 = () => process.env.STORAGE_DRIVER === "s3";

async function put(key: string, body: Buffer, contentType: string): Promise<string> {
  if (isS3()) {
    await getS3().send(new PutObjectCommand({
      Bucket: process.env.S3_BUCKET!, Key: key, Body: body, ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }));
    return `${process.env.S3_PUBLIC_URL!.replace(/\/$/, "")}/${key}`;
  }
  const full = path.join(LOCAL_ROOT, key);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, body);
  return `/uploads/${key}`;
}

export async function removeStored(key: string) {
  try {
    if (isS3()) await getS3().send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET!, Key: key }));
    else await unlink(path.join(LOCAL_ROOT, key));
  } catch {
    /* zaten yok */
  }
}

export async function readLocal(key: string): Promise<Buffer | null> {
  const full = path.normalize(path.join(LOCAL_ROOT, key));
  if (!full.startsWith(LOCAL_ROOT + path.sep)) return null; // dizin dışına çıkma koruması
  try {
    return await readFile(full);
  } catch {
    return null;
  }
}

const MAX_IMAGE = 15 * 1024 * 1024;
const MAX_VIDEO = Number(process.env.MAX_VIDEO_MB || 500) * 1024 * 1024;

function newKey(ext: string) {
  const d = new Date();
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${randomBytes(12).toString("hex")}.${ext}`;
}

/** Dosya içeriğinin ilk baytlarına bakarak gerçek türü doğrular (uzantıya güvenilmez). */
function sniffVideo(buf: Buffer): "mp4" | "webm" | null {
  if (buf.length > 12 && buf.subarray(4, 8).toString("ascii") === "ftyp") return "mp4";
  if (buf.length > 4 && buf.readUInt32BE(0) === 0x1a45dfa3) return "webm";
  return null;
}

export type StoredFile = { url: string; key: string; mimeType: string; size: number; width?: number; height?: number; kind: "IMAGE" | "VIDEO" };

/** Güvenli yükleme: görseller yeniden kodlanır (EXIF ve gömülü içerik temizlenir, WebP'ye çevrilir). */
export async function storeUpload(file: File, opts: { allowVideo?: boolean } = {}): Promise<StoredFile> {
  const buf = Buffer.from(await file.arrayBuffer());
  const video = sniffVideo(buf);
  if (video) {
    if (!opts.allowVideo) throw new Error("Bu alana video yüklenemez.");
    if (buf.length > MAX_VIDEO) throw new Error("Video dosyası çok büyük.");
    const key = newKey(video);
    const mime = video === "mp4" ? "video/mp4" : "video/webm";
    const url = await put(key, buf, mime);
    return { url, key, mimeType: mime, size: buf.length, kind: "VIDEO" };
  }
  if (buf.length > MAX_IMAGE) throw new Error("Görsel en fazla 15 MB olabilir.");
  let img: ReturnType<typeof sharp>;
  try {
    img = sharp(buf, { failOn: "error", limitInputPixels: 80_000_000 }).rotate();
    await img.metadata();
  } catch {
    throw new Error("Desteklenmeyen dosya türü. JPG, PNG, WebP, GIF, AVIF görseller veya MP4/WebM videolar yüklenebilir.");
  }
  const out = await img.resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
  const key = newKey("webp");
  const url = await put(key, out.data, "image/webp");
  return { url, key, mimeType: "image/webp", size: out.info.size, width: out.info.width, height: out.info.height, kind: "IMAGE" };
}
