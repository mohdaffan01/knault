import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Writes JSON to a sibling temp file then renames over `filePath` so a crash
 * mid-write never truncates the live data file.
 */
export function writeJsonFileAtomic(
  filePath: string,
  data: unknown,
  pretty = true,
  options?: { dirMode?: number; fileMode?: number },
): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true, mode: options?.dirMode });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  const payload = pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data);
  try {
    fs.writeFileSync(tmpPath, payload, {
      encoding: 'utf-8',
      mode: options?.fileMode,
    });
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    fs.rmSync(tmpPath, { force: true });
    throw err;
  }
}

/**
 * Reads and parses a JSON file. On parse/read error, backs up the corrupt file
 * to `<filePath>.corrupt-<timestamp>` instead of silently losing it.
 */
export function readJsonFileSafe<T>(
  filePath: string,
  fallback: T,
  label: string,
): T {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
  } catch (err) {
    const backupPath = `${filePath}.corrupt-${Date.now()}`;
    try {
      fs.copyFileSync(filePath, backupPath);
      console.warn(`[${label}] Corrupt JSON backed up to ${backupPath}:`, err);
    } catch (backupErr) {
      console.error(
        `[${label}] Failed to parse or back up ${filePath}:`,
        err,
        backupErr,
      );
    }
    return fallback;
  }
}
