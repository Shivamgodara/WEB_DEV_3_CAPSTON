import fs from 'node:fs/promises';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';

export const STORAGE_ROOT = path.resolve(process.cwd(), 'storage');
export const UPLOADS_EVENTS_DIR = path.resolve(process.cwd(), 'uploads', 'events');
export const RECEIPTS_DIR = path.resolve(STORAGE_ROOT, 'receipts');
export const LOGS_DIR = path.resolve(STORAGE_ROOT, 'logs');

export function ensureDirectories(): void {
  [UPLOADS_EVENTS_DIR, RECEIPTS_DIR, LOGS_DIR].forEach((dir) => {
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
  });
}

export function resolveSafePath(baseDir: string, targetRelativePath: string): string {
  const normalizedBase = path.resolve(baseDir);
  const resolved = path.resolve(normalizedBase, targetRelativePath);
  if (resolved !== normalizedBase && !resolved.startsWith(normalizedBase + path.sep)) {
    throw new Error('Invalid file path: directory traversal blocked');
  }
  return resolved;
}

export async function writeTextFile(baseDir: string, filename: string, content: string): Promise<string> {
  ensureDirectories();
  const safePath = resolveSafePath(baseDir, path.basename(filename));
  await fs.writeFile(safePath, content, 'utf8');
  return safePath;
}

export async function readTextFile(baseDir: string, filename: string): Promise<string | null> {
  try {
    const safePath = resolveSafePath(baseDir, path.basename(filename));
    return await fs.readFile(safePath, 'utf8');
  } catch {
    return null;
  }
}

export async function deleteUploadedEventImage(imageUrl: string | undefined | null): Promise<boolean> {
  if (!imageUrl || !imageUrl.startsWith('/uploads/events/')) {
    return false;
  }
  const filename = path.basename(imageUrl);
  if (!filename) return false;
  try {
    const safePath = resolveSafePath(UPLOADS_EVENTS_DIR, filename);
    if (existsSync(safePath)) {
      await fs.unlink(safePath);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
