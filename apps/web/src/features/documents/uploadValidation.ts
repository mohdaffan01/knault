import { ACCEPTED_EXTENSIONS } from '../../lib/format';

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;
const MAX_UPLOAD_FILES = 15;

/** Returns supported files within the per-file size limit and explains any rejections. */
export function partitionIncomingFiles(incoming: FileList | File[]): {
  validFiles: File[];
  error: string | null;
} {
  const list = Array.from(incoming);
  const validFiles: File[] = [];
  let rejectedCount = 0;
  let oversizedCount = 0;
  let legacyPptCount = 0;

  for (const file of list) {
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.ppt')) {
      legacyPptCount += 1;
      continue;
    }
    const isSupported = ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!isSupported) {
      rejectedCount += 1;
    } else if (file.size > MAX_FILE_SIZE_BYTES) {
      oversizedCount += 1;
    } else {
      validFiles.push(file);
    }
  }

  let error: string | null = null;
  if (legacyPptCount > 0) {
    error = 'Legacy binary .ppt is not supported directly. Please save as .pptx or .pdf.';
  } else if (rejectedCount > 0) {
    error = `Supported: PDF, MD, TXT, DOCX, PPTX. Skipped ${rejectedCount} unsupported file(s).`;
  }
  if (oversizedCount > 0) {
    const sizeError = `Skipped ${oversizedCount} file(s) larger than 25 MB.`;
    error = error ? `${error} ${sizeError}` : sizeError;
  }

  return { validFiles, error };
}

export function mergeUniqueFiles(existing: File[], incoming: File[]): File[] {
  const existingKeys = new Set(existing.map((f) => `${f.name}-${f.size}`));
  const uniqueNew: File[] = [];
  for (const file of incoming) {
    const key = `${file.name}-${file.size}`;
    if (existingKeys.has(key)) continue;
    existingKeys.add(key);
    uniqueNew.push(file);
  }
  return [...existing, ...uniqueNew];
}

/** Returns the updated upload selection and any validation message.
 * Duplicate files do not count toward the batch limit.
 */
export function validateUploadSelection(
  existing: File[],
  incoming: FileList | File[],
): { files: File[]; error: string | null } {
  const { validFiles, error: fileError } = partitionIncomingFiles(incoming);
  const merged = mergeUniqueFiles(existing, validFiles);
  const limitError =
    merged.length > MAX_UPLOAD_FILES
      ? `You can upload up to ${MAX_UPLOAD_FILES} files at a time. Extra files were skipped.`
      : null;

  return {
    files: merged.slice(0, MAX_UPLOAD_FILES),
    error: [fileError, limitError].filter(Boolean).join(' ') || null,
  };
}
