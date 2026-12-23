export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export const ACCEPTED_EXTENSIONS = [
  '.pdf',
  '.md',
  '.markdown',
  '.txt',
  '.docx',
  '.pptx',
];

export const ACCEPTED_FILE_INPUT =
  '.pdf,.md,.markdown,.txt,.docx,.pptx,application/pdf,text/markdown,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation';

export function getFileBadge(filename: string): { label: string; className: string } {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.md') || lower.endsWith('.markdown')) {
    return {
      label: 'MD',
      className:
        'bg-indigo-500/10 dark:bg-indigo-500/15 border-indigo-500/20 text-indigo-600 dark:text-indigo-400',
    };
  }
  if (lower.endsWith('.txt')) {
    return {
      label: 'TXT',
      className:
        'bg-slate-500/10 dark:bg-slate-500/20 border-slate-500/20 text-slate-600 dark:text-slate-300',
    };
  }
  if (lower.endsWith('.docx')) {
    return {
      label: 'DOCX',
      className:
        'bg-blue-500/10 dark:bg-blue-500/15 border-blue-500/20 text-blue-600 dark:text-blue-400',
    };
  }
  if (lower.endsWith('.pptx')) {
    return {
      label: 'PPTX',
      className:
        'bg-amber-500/10 dark:bg-amber-500/15 border-amber-500/20 text-amber-700 dark:text-amber-400',
    };
  }
  return {
    label: 'PDF',
    className:
      'bg-rose-500/10 dark:bg-rose-500/15 border-rose-500/20 text-rose-600 dark:text-rose-400',
  };
}
