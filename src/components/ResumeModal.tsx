import { X, FileText } from 'lucide-react';
import { useEffect } from 'react';
import type { CandidateResume } from '../types.ts';

interface ResumeModalProps {
  candidate: CandidateResume | null;
  highlightQuote?: string | null;
  onClose: () => void;
}

function renderHighlightedLine(line: string, highlightQuote?: string | null) {
  if (!highlightQuote || highlightQuote.trim().length < 8) return line;
  const cleanLine = line.toLowerCase();
  const cleanNeedle = highlightQuote.replace(/^[“"]+|[”"]+$/g, '').trim().toLowerCase();
  const idx = cleanLine.indexOf(cleanNeedle);
  if (idx === -1) return line;
  return (
    <>
      {line.slice(0, idx)}
      <mark className="bg-amber-200/80 dark:bg-amber-500/30 text-slate-900 dark:text-amber-100 rounded px-0.5">
        {line.slice(idx, idx + cleanNeedle.length)}
      </mark>
      {line.slice(idx + cleanNeedle.length)}
    </>
  );
}

export function ResumeModal({ candidate, highlightQuote, onClose }: ResumeModalProps) {
  useEffect(() => {
    if (!candidate) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [candidate, onClose]);

  if (!candidate) return null;

  const lines = candidate.resumeText.split('\n');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-modal-title"
    >
      <div
        className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <FileText className="h-4 w-4 text-slate-500 shrink-0" />
            <div className="min-w-0">
              <h2
                id="resume-modal-title"
                className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate"
              >
                {candidate.displayName} — {candidate.id}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Source Resume · Fictional Demonstration Data · read_resume(&quot;{candidate.id}&quot;)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close resume preview"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {highlightQuote && (
          <div className="px-6 py-2.5 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200/70 dark:border-amber-900/50 text-xs text-amber-900 dark:text-amber-200">
            Highlighting verbatim evidence quote:{' '}
            <span className="font-medium">&ldquo;{highlightQuote}&rdquo;</span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <div className="font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
            {lines.map((line, idx) => (
              <div key={idx} className="min-h-[1.45rem]">
                {renderHighlightedLine(line, highlightQuote)}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
