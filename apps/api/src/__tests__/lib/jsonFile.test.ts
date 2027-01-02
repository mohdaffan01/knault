import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { writeJsonFileAtomic } from '../../lib/jsonFile.js';

describe('writeJsonFileAtomic', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kv-json-atomic-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('writes JSON atomically and leaves no temp files behind', () => {
    const filePath = path.join(tmpDir, 'data.json');
    writeJsonFileAtomic(filePath, { ok: true });
    expect(JSON.parse(fs.readFileSync(filePath, 'utf-8'))).toEqual({ ok: true });
    expect(fs.readdirSync(tmpDir)).toEqual(['data.json']);
  });

  it('removes the temp file when renaming over the target fails', () => {
    const targetDir = path.join(tmpDir, 'existing-dir');
    fs.mkdirSync(targetDir);

    expect(() => writeJsonFileAtomic(targetDir, { fail: true })).toThrow();
    expect(fs.readdirSync(tmpDir)).toEqual(['existing-dir']);
  });
});
