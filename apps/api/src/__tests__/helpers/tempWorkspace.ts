import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export interface TempWorkspace {
  dir: string;
  restore: () => void;
}

/**
 * Switches `process.cwd()` to a fresh temp directory so JSON-backed stores
 * resolving `path.resolve(process.cwd(), 'data', ...)` never touch real data.
 */
export function useTempWorkspace(prefix = 'knault-api-test-'): TempWorkspace {
  const originalCwd = process.cwd();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  process.chdir(dir);

  return {
    dir,
    restore: () => {
      process.chdir(originalCwd);
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}
