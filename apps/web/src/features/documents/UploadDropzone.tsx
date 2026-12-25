import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import { ACCEPTED_FILE_INPUT } from '../../lib/format';

interface UploadDropzoneProps {
  onFilesAdded: (files: FileList | File[]) => void;
}

export function UploadDropzone({ onFilesAdded }: UploadDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      onFilesAdded(event.target.files);
      event.target.value = '';
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files) {
      onFilesAdded(event.dataTransfer.files);
    }
  };

  return (
    <div>
      <label className="block text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
        2. Add Files (PDF, MD, TXT, DOCX, PPTX)
      </label>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`rounded-xl border-2 border-dashed p-7 text-center transition-colors cursor-pointer ${
          isDragging
            ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10'
            : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/40 hover:border-slate-400 dark:hover:border-slate-600'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_FILE_INPUT}
          multiple
          className="hidden"
          onChange={handleFileChange}
        />
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M12 12V4m0 0l-4 4m4-4l4 4" />
          </svg>
        </div>
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
          Drag & drop files here, or{' '}
          <span className="text-indigo-600 dark:text-indigo-400 underline">browse</span>
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Supports .pdf, .md, .txt, .docx, .pptx (multiple files allowed)
        </p>
      </div>
    </div>
  );
}
