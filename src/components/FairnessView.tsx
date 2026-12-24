import { useEffect, useState } from 'react';
import { ShieldCheck, Play, CheckCircle2, XCircle, Loader2, Info } from 'lucide-react';
import type {
  CandidateEvaluation,
  CandidateResume,
  FairnessTestResult,
} from '../types.ts';

interface FairnessViewProps {
  candidates: CandidateResume[];
  evaluations: Record<string, CandidateEvaluation>;
  fairnessTests: FairnessTestResult[];
  initialCandidateId?: string | null;
  onRunFairnessTest: (candidateId: string, alternateName: string) => Promise<void>;
  isTesting: boolean;
}

const SUGGESTED_NAMES = ['Arjun Verma', 'Sarah Jenkins', 'Wei Chen', 'Fatima Al-Mansoor', 'Jordan Taylor'];

export function FairnessView({
  candidates,
  evaluations,
  fairnessTests,
  initialCandidateId,
  onRunFairnessTest,
  isTesting,
}: FairnessViewProps) {
  const [selectedId, setSelectedId] = useState(
    initialCandidateId && candidates.some((c) => c.id === initialCandidateId)
      ? initialCandidateId
      : candidates[0]?.id ?? 'CAND-001',
  );
  const [alternateName, setAlternateName] = useState('Arjun Verma');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (initialCandidateId && candidates.some((c) => c.id === initialCandidateId)) {
      setSelectedId(initialCandidateId);
    }
  }, [initialCandidateId, candidates]);

  const selectedCandidate = candidates.find((c) => c.id === selectedId);
  const selectedEval = evaluations[selectedId];
  const latestTest = fairnessTests[0] ?? null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmed = alternateName.trim();
    if (trimmed.length < 2) {
      setFormError('Enter an alternate name with at least 2 characters.');
      return;
    }
    if (!selectedEval) {
      setFormError('Run the AI Screening Agent first so an original score exists to compare against.');
      return;
    }
    await onRunFairnessTest(selectedId, trimmed);
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800">
        <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
          Name-Invariance Audit · Tolerance ±1 Point · Blinded Anonymizer Verification
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
          Bias &amp; Fairness Testing
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
          Swap only a candidate&apos;s display name and re-run evaluation on the identical resume. PASS requires score variance within ±1 point.
        </p>
      </div>

      {/* Why Name-Invariance Matters */}
      <div className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] p-5">
        <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <p className="font-semibold text-slate-900 dark:text-slate-100">
            Why Name-Invariance Matters
          </p>
          <p>
            Research consistently shows that identical resumes with different names can receive unequal evaluations due to implicit bias. HireLens AI mitigates this at two layers: first, our pre-processor redacts candidate names and location headers before calling the evaluation model; second, this audit lab re-runs the full screening tool chain with a swapped name so you can independently verify the score stays consistent within ±1 point.
          </p>
        </div>
      </div>

      {/* Interactive Test Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] p-6 space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <label
              htmlFor="fairness-candidate"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Select Candidate
            </label>
            <select
              id="fairness-candidate"
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setFormError(null);
              }}
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1014] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            >
              {candidates.map((c) => {
                const sc = evaluations[c.id]?.overallScore;
                return (
                  <option key={c.id} value={c.id}>
                    {c.id} — {c.displayName} ({sc !== undefined ? `${sc}/100` : 'Not screened'})
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label
              htmlFor="fairness-alt-name"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Alternate Display Name
            </label>
            <input
              id="fairness-alt-name"
              type="text"
              value={alternateName}
              onChange={(e) => {
                setAlternateName(e.target.value);
                setFormError(null);
              }}
              placeholder="e.g., Arjun Verma"
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1014] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={isTesting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer disabled:opacity-60"
            >
              {isTesting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Running Re-Evaluation...
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Run Name-Invariance Test
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">Quick names:</span>
          {SUGGESTED_NAMES.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setAlternateName(name)}
              className="px-2.5 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            >
              {name}
            </button>
          ))}
        </div>

        {formError && (
          <p className="text-xs text-red-600 dark:text-red-400">{formError}</p>
        )}

        {selectedCandidate && (
          <p className="text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-3">
            Comparing unchanged resume for <span className="font-mono">{selectedCandidate.id}</span>:{' '}
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {selectedCandidate.displayName}
            </span>{' '}
            vs.{' '}
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {alternateName.trim() || '—'}
            </span>{' '}
            · Original score:{' '}
            <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
              {selectedEval ? `${selectedEval.overallScore}/100` : 'Not screened yet'}
            </span>
          </p>
        )}
      </form>

      {/* Latest Test Category Breakdown */}
      {latestTest && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Most Recent Audit · {latestTest.candidateId} ·{' '}
                {latestTest.originalName} → {latestTest.alternateName}
              </p>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                Result Summary
              </h2>
            </div>
            <div
              className={`inline-flex items-center gap-1.5 text-sm font-mono font-semibold ${
                latestTest.result === 'PASS'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {latestTest.result === 'PASS' ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              {latestTest.result} (Δ = {latestTest.scoreDifference} pt)
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
            {latestTest.notes}
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-4">Category</th>
                  <th className="py-2 px-3 text-right">Original ({latestTest.originalName})</th>
                  <th className="py-2 px-3 text-right">Alternate ({latestTest.alternateName})</th>
                  <th className="py-2 pl-3 text-right">Difference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                {latestTest.originalCategories.map((orig) => {
                  const next = latestTest.newCategories.find((c) => c.category === orig.category);
                  const diff = Math.abs((next?.score ?? 0) - orig.score);
                  return (
                    <tr key={orig.category}>
                      <td className="py-2.5 pr-4 font-sans text-slate-800 dark:text-slate-200">
                        {orig.label}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-700 dark:text-slate-300">
                        {orig.score} / {orig.maxPoints}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-700 dark:text-slate-300">
                        {next?.score ?? '—'} / {orig.maxPoints}
                      </td>
                      <td
                        className={`py-2.5 pl-3 text-right font-semibold ${
                          diff === 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : diff <= 1
                              ? 'text-blue-600 dark:text-blue-400'
                              : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        ±{diff}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Historical Fairness Audit Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Fairness Test History
            </h2>
          </div>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            {fairnessTests.length} run{fairnessTests.length === 1 ? '' : 's'}
          </span>
        </div>

        {fairnessTests.length === 0 ? (
          <p className="px-6 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
            No fairness audits executed yet. Select a screened candidate above and click Run Name-Invariance Test.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-6">Candidate</th>
                  <th className="py-3 px-4">Swapped Name</th>
                  <th className="py-3 px-4 text-right">Original Score</th>
                  <th className="py-3 px-4 text-right">New Score</th>
                  <th className="py-3 px-4 text-right">Difference</th>
                  <th className="py-3 px-4">Result</th>
                  <th className="py-3 px-6 text-right">Tested At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {fairnessTests.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-6 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {t.originalName}{' '}
                      <span className="font-mono text-slate-400 font-normal">· {t.candidateId}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {t.alternateName}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {t.originalScore}/100
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {t.newScore}/100
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      ±{t.scoreDifference}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 font-mono font-semibold ${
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
                    <td className="py-3 px-6 text-right font-mono text-slate-400 tabular-nums whitespace-nowrap">
                      {new Date(t.testedAt).toLocaleTimeString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
