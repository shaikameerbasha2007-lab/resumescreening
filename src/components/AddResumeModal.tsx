import { useEffect, useRef, useState } from 'react';
import { X, Upload, FileText, Loader2, Play } from 'lucide-react';
import type { CandidateResume } from '../types.ts';

interface AddResumeModalProps {
  open: boolean;
  onClose: () => void;
  onAdded: (candidate: CandidateResume, candidates: CandidateResume[], screenNow: boolean) => void;
}

export function AddResumeModal({ open, onClose, onAdded }: AddResumeModalProps) {
  const [mode, setMode] = useState<'upload' | 'paste'>('upload');
  const [displayName, setDisplayName] = useState('');
  const [targetHeadline, setTargetHeadline] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving && !extracting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, saving, extracting, onClose]);

  if (!open) return null;

  const resetForm = () => {
    setDisplayName('');
    setTargetHeadline('');
    setResumeText('');
    setFileName(null);
    setError(null);
  };

  const handleClose = () => {
    if (saving || extracting) return;
    resetForm();
    onClose();
  };

  const guessNameFromFilename = (name: string) => {
    const cleaned = name
      .replace(/\.(pdf|txt|md)$/i, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\b(resume|cv|final|updated|\d{4})\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleaned.length >= 2 && cleaned.length <= 50) {
      return cleaned
        .split(' ')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
    }
    return '';
  };

  const handleFileSelected = async (file: File) => {
    setError(null);
    if (file.size > 5 * 1024 * 1024) {
      setError('File is too large. Please upload a PDF or text file under 5 MB.');
      return;
    }

    const lower = file.name.toLowerCase();
    const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf');
    const isText =
      file.type.startsWith('text/') || lower.endsWith('.txt') || lower.endsWith('.md');

    if (!isPdf && !isText) {
      setError('Unsupported file type. Upload a .pdf, .txt, or .md resume, or switch to Paste Text.');
      return;
    }

    setFileName(file.name);
    if (!displayName.trim()) {
      const guessed = guessNameFromFilename(file.name);
      if (guessed) setDisplayName(guessed);
    }

    if (isText) {
      const text = await file.text();
      setResumeText(text);
      return;
    }

    // PDF: send base64 to server for Gemini verbatim text extraction
    setExtracting(true);
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read the selected file.'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/candidates/extract-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ base64Data, fileName: file.name }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || !data.text) {
        throw new Error(data.error || 'Could not extract text from PDF.');
      }
      setResumeText(data.text);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to read PDF. You can switch to Paste Text instead.',
      );
      setFileName(null);
    } finally {
      setExtracting(false);
    }
  };

  const handleSave = async (screenNow: boolean) => {
    setError(null);
    const trimmedName = displayName.trim();
    const trimmedText = resumeText.trim();

    if (trimmedName.length < 2) {
      setError('Please enter the candidate name.');
      return;
    }
    if (trimmedText.length < 30) {
      setError('Please upload a resume file or paste at least a few lines of resume text.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/candidates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: trimmedName,
          targetHeadline: targetHeadline.trim() || undefined,
          resumeText: trimmedText,
        }),
      });
      const data = (await res.json()) as {
        candidate?: CandidateResume;
        candidates?: CandidateResume[];
        error?: string;
      };
      if (!res.ok || !data.candidate || !data.candidates) {
        throw new Error(data.error || 'Failed to save resume.');
      }
      resetForm();
      onAdded(data.candidate, data.candidates, screenNow);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save resume.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-resume-title"
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2
              id="add-resume-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              Add a Candidate Resume
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Upload a PDF or text file, or paste the resume directly. Names are hidden during AI scoring.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Segmented Mode Toggle */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 w-fit">
            <button
              type="button"
              onClick={() => {
                setMode('upload');
                setError(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'upload'
                  ? 'bg-white dark:bg-[#191E26] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              Upload File (PDF / TXT)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('paste');
                setError(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'paste'
                  ? 'bg-white dark:bg-[#191E26] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Paste Resume Text
            </button>
          </div>

          {mode === 'upload' && (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleFileSelected(f);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={extracting}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files?.[0];
                  if (f) void handleFileSelected(f);
                }}
                className="w-full rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-500 bg-slate-50/70 dark:bg-slate-900/40 px-6 py-7 text-center transition-colors cursor-pointer disabled:opacity-60"
              >
                {extracting ? (
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 className="h-5 w-5 text-blue-600 animate-spin" />
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      Reading text from {fileName}...
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Extracting exact lines so every quote can be verified verbatim.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1.5">
                    <Upload className="h-5 w-5 text-slate-400" />
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {fileName ? `Loaded: ${fileName}` : 'Click to choose a file or drag and drop'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Supports PDF, TXT, or Markdown up to 5 MB
                    </p>
                  </div>
                )}
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="new-candidate-name"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Candidate Name
              </label>
              <input
                id="new-candidate-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g., Ananya Sharma"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1014] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>
            <div>
              <label
                htmlFor="new-candidate-headline"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Short Role Headline (optional)
              </label>
              <input
                id="new-candidate-headline"
                type="text"
                value={targetHeadline}
                onChange={(e) => setTargetHeadline(e.target.value)}
                placeholder="e.g., Python & ML Engineer"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1014] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="new-candidate-text"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {mode === 'upload' ? 'Extracted Resume Text (review or edit)' : 'Full Resume Text'}
            </label>
            <textarea
              id="new-candidate-text"
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              rows={8}
              placeholder="Paste skills, education, work experience, projects, and certifications here..."
              className="w-full px-3.5 py-2.5 font-mono text-xs leading-relaxed rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1014] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
          </div>

          {error && (
            <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2.5 bg-slate-50/50 dark:bg-[#0D1014]">
          <button
            type="button"
            onClick={handleClose}
            disabled={saving || extracting}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleSave(false)}
            disabled={saving || extracting}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111419] text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Resume'}
          </button>
          <button
            type="button"
            onClick={() => void handleSave(true)}
            disabled={saving || extracting}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3 w-3 fill-current" />
            )}
            Save &amp; Screen Now
          </button>
        </div>
      </div>
    </div>
  );
}
