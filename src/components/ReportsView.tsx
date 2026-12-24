import { Download, FileJson, CheckCircle2, XCircle } from 'lucide-react';
import { downloadScreeningReportPdf } from '../utils/pdfExport.ts';
import type {
  CandidateEvaluation,
  CandidateResume,
  FairnessTestResult,
  JobRequirements,
} from '../types.ts';

interface ReportsViewProps {
  job: JobRequirements;
  candidates: CandidateResume[];
  evaluations: Record<string, CandidateEvaluation>;
  fairnessTests: FairnessTestResult[];
  onExported: (label: string) => void;
}

export function ReportsView({
  job,
  candidates,
  evaluations,
  fairnessTests,
  onExported,
}: ReportsViewProps) {
  const ranked = [...candidates]
    .map((candidate) => ({ candidate, evaluation: evaluations[candidate.id] }))
    .sort((a, b) => (b.evaluation?.overallScore ?? -1) - (a.evaluation?.overallScore ?? -1));

  const screenedCount = Object.keys(evaluations).length;

  const handleDownloadPdf = () => {
    downloadScreeningReportPdf({
      job,
      candidates,
      evaluations,
      fairnessTests,
    });
    onExported('PDF report downloaded');
  };

  const handleDownloadJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      jobRequirements: job,
      evaluations: ranked.map((r) => ({
        candidateId: r.candidate.id,
        displayName: r.candidate.displayName,
        evaluation: r.evaluation ?? null,
      })),
      fairnessTests,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `HireLens-Report-${job.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onExported('JSON audit export downloaded');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Executive Audit Export · {job.id} · Fictional Demonstration Data
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
            Screening Reports
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Complete packet with job criteria, score breakdowns, verbatim resume quotes, and fairness test audits.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadJson}
            disabled={screenedCount === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111419] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <FileJson className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={screenedCount === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Download PDF Report
          </button>
        </div>
      </div>

      {/* Report Preview Document */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] p-6 sm:p-8 space-y-8">
        <div className="pb-5 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            1. Job Requirements Summary
          </h2>
          <p className="text-sm text-slate-700 dark:text-slate-300 mt-2">
            {job.title} — {job.department} ({job.experienceLevel})
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
            Required skills: {job.requiredSkills.join(', ')}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            Preferred skills: {job.preferredSkills.join(', ')}
          </p>
        </div>

        {/* Comparison Table */}
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-3">
            2. Candidate Comparison Table
          </h2>
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400">
                  <th className="py-2.5 px-4">Rank</th>
                  <th className="py-2.5 px-4">Candidate</th>
                  <th className="py-2.5 px-3 text-right">Skills (35)</th>
                  <th className="py-2.5 px-3 text-right">Exp (25)</th>
                  <th className="py-2.5 px-3 text-right">Edu (15)</th>
                  <th className="py-2.5 px-3 text-right">Proj (15)</th>
                  <th className="py-2.5 px-3 text-right">Cert (10)</th>
                  <th className="py-2.5 px-4 text-right">Total (100)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                {ranked.map((row, idx) => {
                  const ev = row.evaluation;
                  const cat = (k: string) =>
                    ev?.categories.find((c) => c.category === k)?.score ?? '—';
                  return (
                    <tr key={row.candidate.id}>
                      <td className="py-2.5 px-4 text-slate-400">{ev ? `#${idx + 1}` : '—'}</td>
                      <td className="py-2.5 px-4 font-sans font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {row.candidate.displayName}{' '}
                        <span className="font-mono text-slate-400 font-normal">
                          · {row.candidate.id}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-700 dark:text-slate-300">
                        {cat('technicalSkills')}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-700 dark:text-slate-300">
                        {cat('relevantExperience')}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-700 dark:text-slate-300">
                        {cat('education')}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-700 dark:text-slate-300">
                        {cat('projects')}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-700 dark:text-slate-300">
                        {cat('certifications')}
                      </td>
                      <td className="py-2.5 px-4 text-right font-semibold text-slate-900 dark:text-slate-100">
                        {ev ? `${ev.overallScore}/100` : 'Pending'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Individual Evidence Highlights */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            3. Evidence Quotations by Candidate
          </h2>
          {screenedCount === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Run the AI Screening Agent to populate individual scores and verbatim quotations.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
              {ranked.map(({ candidate, evaluation }) => {
                if (!evaluation) return null;
                return (
                  <div key={candidate.id} className="py-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-4">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {candidate.displayName} ({candidate.id})
                      </h3>
                      <span className="font-mono text-sm font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                        {evaluation.overallScore}/100
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {evaluation.overallExplanation}
                    </p>
                    <div className="space-y-1.5 pt-1">
                      {evaluation.evidence.slice(0, 3).map((ev) => (
                        <div key={ev.id} className="text-xs text-slate-700 dark:text-slate-300">
                          <span className="font-medium">{ev.skillOrCriterion}:</span>{' '}
                          <span className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                            &ldquo;{ev.quote}&rdquo;
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Fairness Audit Summary */}
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-3">
            4. Fairness Name-Invariance Test Results
          </h2>
          {fairnessTests.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No fairness audits executed yet. Results will automatically appear in the PDF once tested.
            </p>
          ) : (
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400">
                    <th className="py-2.5 px-4">ID</th>
                    <th className="py-2.5 px-4">Original → Alternate</th>
                    <th className="py-2.5 px-4 text-right">Original</th>
                    <th className="py-2.5 px-4 text-right">New</th>
                    <th className="py-2.5 px-4 text-right">Diff</th>
                    <th className="py-2.5 px-4">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                  {fairnessTests.map((t) => (
                    <tr key={t.id}>
                      <td className="py-2.5 px-4 text-slate-500">{t.candidateId}</td>
                      <td className="py-2.5 px-4 font-sans text-slate-900 dark:text-slate-100">
                        {t.originalName} → {t.alternateName}
                      </td>
                      <td className="py-2.5 px-4 text-right">{t.originalScore}/100</td>
                      <td className="py-2.5 px-4 text-right">{t.newScore}/100</td>
                      <td className="py-2.5 px-4 text-right">±{t.scoreDifference}</td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            t.result === 'PASS'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {t.result === 'PASS' ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5" />
                          )}
                          {t.result}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
