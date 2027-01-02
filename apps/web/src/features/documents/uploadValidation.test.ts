import { describe, expect, it } from 'vitest';
import { mergeUniqueFiles, partitionIncomingFiles, validateUploadSelection } from './uploadValidation';

function makeFile(name: string, size = 128, type = 'application/octet-stream'): File {
  return new File([new Uint8Array(size)], name, { type });
}

describe('partitionIncomingFiles', () => {
  it('accepts a file at 25 MB and skips a file one byte over', () => {
    const maxBytes = 25 * 1024 * 1024;
    const atLimit = makeFile('at-limit.pdf', maxBytes);
    const overLimit = makeFile('over-limit.pdf', maxBytes + 1);

    expect(partitionIncomingFiles([atLimit])).toEqual({ validFiles: [atLimit], error: null });
    expect(partitionIncomingFiles([atLimit, overLimit])).toEqual({
      validFiles: [atLimit],
      error: 'Skipped 1 file(s) larger than 25 MB.',
    });
  });

  it('accepts all supported document extensions regardless of case', () => {
    const files = [
      makeFile('lecture.PDF'),
      makeFile('notes.md'),
      makeFile('summary.MARKDOWN'),
      makeFile('readme.txt'),
      makeFile('chapter.Docx'),
      makeFile('slides.pptx'),
    ];

    const result = partitionIncomingFiles(files);

    expect(result.error).toBeNull();
    expect(result.validFiles.map((f) => f.name)).toEqual(files.map((f) => f.name));
  });

  it('rejects unsupported files and reports the skipped count', () => {
    const pdf = makeFile('unit1.pdf');
    const image = makeFile('diagram.png');
    const archive = makeFile('bundle.zip');

    const result = partitionIncomingFiles([pdf, image, archive]);

    expect(result.validFiles).toEqual([pdf]);
    expect(result.error).toBe('Supported: PDF, MD, TXT, DOCX, PPTX. Skipped 2 unsupported file(s).');
  });

  it('prioritizes the legacy .ppt error message over other unsupported files', () => {
    const legacyPpt = makeFile('old-deck.PPT');
    const validMd = makeFile('notes.md');
    const image = makeFile('photo.jpg');

    const result = partitionIncomingFiles([image, legacyPpt, validMd]);

    expect(result.validFiles).toEqual([validMd]);
    expect(result.error).toBe(
      'Legacy binary .ppt is not supported directly. Please save as .pptx or .pdf.',
    );
  });

  it('returns empty results with no error for an empty list', () => {
    expect(partitionIncomingFiles([])).toEqual({ validFiles: [], error: null });
  });
});

describe('validateUploadSelection', () => {
  const firstBatch = () => Array.from({ length: 14 }, (_, i) => makeFile(`notes-${i}.pdf`));

  it('accepts exactly 15 unique files without counting duplicates', () => {
    const existing = firstBatch();
    const last = makeFile('last.pdf');
    const duplicate = makeFile(existing[0].name);

    expect(validateUploadSelection(existing, [duplicate, last])).toEqual({
      files: [...existing, last],
      error: null,
    });
  });

  it('shows a limit error and skips the extra file when adding two to an existing 14', () => {
    const existing = validateUploadSelection([], firstBatch()).files;
    const last = makeFile('last.pdf');

    expect(validateUploadSelection(existing, [last, makeFile('extra.pdf')])).toEqual({
      files: [...existing, last],
      error: 'You can upload up to 15 files at a time. Extra files were skipped.',
    });
  });
});

describe('mergeUniqueFiles', () => {
  it('appends only files with a new name-size pair', () => {
    const existing = [makeFile('a.pdf', 100), makeFile('b.md', 200)];
    const duplicate = makeFile('a.pdf', 100);
    const sameNameDifferentSize = makeFile('a.pdf', 150);
    const brandNew = makeFile('c.txt', 50);

    const merged = mergeUniqueFiles(existing, [duplicate, sameNameDifferentSize, brandNew]);

    expect(merged.map((f) => `${f.name}:${f.size}`)).toEqual([
      'a.pdf:100',
      'b.md:200',
      'a.pdf:150',
      'c.txt:50',
    ]);
  });

  it('preserves existing files when incoming is empty', () => {
    const existing = [makeFile('notes.md', 64)];
    expect(mergeUniqueFiles(existing, [])).toEqual(existing);
  });
});
