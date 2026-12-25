import { ACCEPTED_EXTENSIONS } from '../../lib/format';

export function partitionIncomingFiles(incoming: FileList | File[]): {
  validFiles: File[];
  error: string | null;
} {
  const list = Array.from(incoming);
  const validFiles: File[] = [];
  let rejectedCount = 0;
  let legacyPptCount = 0;

  for (const file of list) {
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.ppt')) {
      legacyPptCount += 1;
      continue;
    }
    const isSupported = ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (isSupported) {
      validFiles.push(file);
    } else {
      rejectedCount += 1;
    }
  }

  let error: string | null = null;
  if (legacyPptCount > 0) {
    error = 'Legacy binary .ppt is not supported directly. Please save as .pptx or .pdf.';
  } else if (rejectedCount > 0) {
    error = `Supported: PDF, MD, TXT, DOCX, PPTX. Skipped ${rejectedCount} unsupported file(s).`;
  }

  return { validFiles, error };
}

export function mergeUniqueFiles(existing: File[], incoming: File[]): File[] {
  const existingKeys = new Set(existing.map((f) => `${f.name}-${f.size}`));
  const uniqueNew = incoming.filter((f) => !existingKeys.has(`${f.name}-${f.size}`));
  return [...existing, ...uniqueNew];
}
