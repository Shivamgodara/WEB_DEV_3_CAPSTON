import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { LOGS_DIR, ensureDirectories, resolveSafePath } from './fileHelper.ts';

const AUDIT_LOG_FILE = 'eventease-audit.log';

export interface AuditEntry {
  timestamp: string;
  action: string;
  actorId?: string;
  actorRole?: string;
  details: string;
}

export async function appendAuditLog(entry: Omit<AuditEntry, 'timestamp'>): Promise<void> {
  try {
    ensureDirectories();
    const safePath = resolveSafePath(LOGS_DIR, AUDIT_LOG_FILE);
    const record: AuditEntry = {
      timestamp: new Date().toISOString(),
      ...entry,
    };
    await fs.appendFile(safePath, JSON.stringify(record) + os.EOL, 'utf8');
  } catch (err) {
    console.error('[AuditLogger] Failed to write audit log:', err);
  }
}

export async function readRecentAuditLogs(limit = 50): Promise<AuditEntry[]> {
  try {
    const safePath = resolveSafePath(LOGS_DIR, AUDIT_LOG_FILE);
    const content = await fs.readFile(safePath, 'utf8');
    const lines = content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    return lines
      .slice(-Math.min(limit, 200))
      .reverse()
      .map((line) => {
        try {
          return JSON.parse(line) as AuditEntry;
        } catch {
          return {
            timestamp: new Date().toISOString(),
            action: 'RAW_LOG',
            details: line,
          };
        }
      });
  } catch {
    return [];
  }
}

export function getLogFileInfo(): { directory: string; fileName: string; hostPlatform: string } {
  return {
    directory: path.relative(process.cwd(), LOGS_DIR),
    fileName: AUDIT_LOG_FILE,
    hostPlatform: os.platform(),
  };
}
