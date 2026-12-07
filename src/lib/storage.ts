import { and, eq } from "drizzle-orm";
import fs from "node:fs/promises";
import path from "node:path";
import { db } from "./db";
import { files } from "./db/schema";

const dataDir = process.env.DATA_DIR ?? path.join(process.cwd(), "data");
const uploadsDir = path.join(dataDir, "uploads");

export const ALLOWED_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

/**
 * Save a buffer to local storage and register it in the files table.
 * Layout: uploads/{userId8}/{fileId8}/{fileId}.{ext}
 */
export async function saveFile(
  userId: string,
  buffer: Buffer,
  mimeType: string,
  purpose: string,
): Promise<{ id: string; storagePath: string }> {
  const id = crypto.randomUUID();
  const ext = extFor(mimeType);
  const dir = path.join(uploadsDir, userId.slice(0, 8), id.slice(0, 8));
  await fs.mkdir(dir, { recursive: true });
  const fileName = `${id}${ext}`;
  const absPath = path.join(dir, fileName);
  await fs.writeFile(absPath, buffer);
  const storagePath = path.relative(dataDir, absPath);
  db.insert(files)
    .values({
      id,
      userId,
      storagePath,
      mimeType,
      sizeBytes: buffer.byteLength,
      purpose,
    })
    .run();
  return { id, storagePath };
}

export function absolutePath(storagePath: string): string {
  // prevent traversal: resolve and require it to stay inside dataDir
  const base = path.resolve(/* turbopackIgnore: true */ dataDir);
  const abs = path.resolve(/* turbopackIgnore: true */ base, storagePath);
  if (!abs.startsWith(base + path.sep)) {
    throw new Error("Invalid storage path");
  }
  return abs;
}

export async function readFile(storagePath: string): Promise<Buffer> {
  return fs.readFile(/* turbopackIgnore: true */ absolutePath(storagePath));
}

export async function getFileRecord(userId: string, fileId: string) {
  return db
    .select()
    .from(files)
    .where(and(eq(files.id, fileId), eq(files.userId, userId)))
    .get();
}

function extFor(mimeType: string): string {
  switch (mimeType) {
    case "image/png":
      return ".png";
    case "image/jpeg":
      return ".jpg";
    case "image/webp":
      return ".webp";
    case "application/zip":
      return ".zip";
    default:
      return ".bin";
  }
}
