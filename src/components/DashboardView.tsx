import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { ArrowRight, Play, Plus, Pencil, CheckCircle2 } from 'lucide-react';
import type {
  CandidateEvaluation,
  CandidateResume,
  FairnessTestResult,
  JobRequirements,
} from '../types.ts';

interface DashboardViewProps {
  job: JobRequirements;
  candidates: CandidateResume[];
  evaluations: Record<string, CandidateEvaluation>;
  fairnessTests: FairnessTestResult[];
  isRunning: boolean;
  onStartScreening: () => void;
  onOpenAddResume: () => void;
  onNavigateJob: () => void;
  onNavigateResumes: () => void;
  onSelectCandidate: (id: string) => void;
  onNavigateFairness: () => void;
}

export function DashboardView({
  job,
  candidates,
  evaluations,
  fairnessTests,
  isRunning,
  onStartScreening,
  onOpenAddResume,
  onNavigateJob,
  onNavigateResumes,
  onSelectCandidate,
  onNavigateFairness,
}: DashboardViewProps) {
  const evalList = candidates.map((c) => evaluations[c.id]).filter(Boolean);
  const totalCandidates = candidates.length;
  const screenedCount = evalList.length;
  const completionPct =
    totalCandidates > 0 ? Math.round((screenedCount / totalCandidates) * 100) : 0;

  const avgScore =
    screenedCount > 0
      ? Math.round((evalList.reduce((acc, e) => acc + e.overallScore, 0) / screenedCount) * 10) / 10
      : null;

  const highestEval =
    screenedCount > 0
      ? [...evalList].sort((a, b) => b.overallScore - a.overallScore)[0]
      : null;
  const highestCandidate = highestEval
    ? candidates.find((c) => c.id === highestEval.candidateId)
    : null;

  const customCount = candidates.filter((c) => !c.isFictionalDemo).length;

  const scoreChartData = candidates.map((c) => {
    const ev = evaluations[c.id];
    return {
      id: c.id,
      name: c.displayName.split(' ')[0],
      fullName: c.displayName,
      score: ev ? ev.overallScore : 0,
      hasScore: Boolean(ev),
    };
  });

  const getBarColor = (score: number, hasScore: boolean) => {
    if (!hasScore) return '#CBD5E1';
    if (score >= 80) return '#16A34A';
    if (score >= 60) return '#2563EB';
    return '#D97706';
  };

  return (
    <div className="space-y-6">
      {/* Simple, Clear Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Active Job Role · {job.isFictionalDemo ? 'Sample Role (editable)' : 'Custom Role'}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
            {job.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Add real resumes (PDF or text), screen them against your job requirements, and inspect the exact quote behind every score.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenAddResume}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111419] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Add Resume
          </button>
          <button
            type="button"
            onClick={onStartScreening}
            disabled={isRunning || totalCandidates === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {isRunning ? 'Screening...' : 'Screen All Resumes'}
          </button>
        </div>
      </div>

      {/* Crystal-Clear 3-Step Flow Guide */}
      <div className="grid grid-cols-1 md:grid-cols-3 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111419] divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800 overflow-hidden">
        <div className="p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-medium text-slate-400">Step 1</span>
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Ready
              </span>
            </div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-2">
              Set Job Requirements
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              {job.requiredSkills.length} required skills configured for {job.title}. Edit anytime for a new role.
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateJob}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline w-fit cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" />
            View or Edit Job
          </button>
        </div>

        <div className="p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-medium text-slate-400">Step 2</span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {totalCandidates} loaded
              </span>
            </div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-2">
              Upload or Paste Resumes
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              {customCount > 0
                ? `${customCount} custom resume(s) added alongside sample resumes.`
                : '5 sample resumes included so you can test right away, or upload your own PDF/TXT.'}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onOpenAddResume}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Resume
            </button>
            <button
              type="button"
              onClick={onNavigateResumes}
              className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
            >
              Manage List
            </button>
          </div>
        </div>

        <div className="p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-medium text-slate-400">Step 3</span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {completionPct}% done
              </span>
            </div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-2">
              Screen, Compare &amp; Export
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              {screenedCount > 0
                ? `${screenedCount} of ${totalCandidates} candidates scored. Click any name to read exact evidence.`
                : 'AI scores every resume out of 100 using only skills, experience, education, and projects.'}
            </p>
          </div>
          <button
            type="button"
            onClick={screenedCount === totalCandidates && totalCandidates > 0 ? onNavigateFairness : onStartScreening}
            disabled={isRunning || totalCandidates === 0}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline w-fit cursor-pointer disabled:opacity-50"
          >
            {screenedCount === totalCandidates && totalCandidates > 0
              ? 'Check Name Fairness'
              : 'Start Screening'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Concise 4-Metric KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111419] divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 overflow-hidden">
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Screened</p>
          <p className="text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1.5">
            {screenedCount}
            <span className="text-sm font-normal text-slate-400"> / {totalCandidates}</span>
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Average Score</p>
          <p className="text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1.5">
            {avgScore === null ? '—' : avgScore.toFixed(1)}
            {avgScore !== null && <span className="text-sm font-normal text-slate-400"> /100</span>}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Top Candidate</p>
          <p className="text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1.5">
            {highestEval ? `${highestEval.overallScore}` : '—'}
            {highestEval && <span className="text-sm font-normal text-slate-400"> /100</span>}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            {highestCandidate ? highestCandidate.displayName : 'Not screened yet'}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Fairness Checks</p>
          <p className="text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1.5">
            {fairnessTests.length === 0
              ? '—'
              : `${fairnessTests.filter((t) => t.result === 'PASS').length}/${fairnessTests.length}`}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {fairnessTests.length === 0 ? 'Optional audit' : 'Passed (±1 pt)'}
          </p>
        </div>
      </div>

      {/* Results Area: Chart + Ranked List */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Score Comparison
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {screenedCount > 0
                  ? 'Click any bar to inspect the full explanation and quotes'
                  : 'Bars will populate once you run AI screening'}
              </p>
            </div>
            <span className="text-xs font-mono text-slate-400">0–100</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scoreChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.2)" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(148,163,184,0.08)' }}
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown, _name, props) => {
                    const hasScore = Boolean((props?.payload as { hasScore?: boolean })?.hasScore);
                    return [hasScore ? `${String(value)} / 100` : 'Not screened yet', 'Score'];
                  }}
                  labelFormatter={(label) => {
                    const found = scoreChartData.find((d) => d.name === label);
                    return found ? found.fullName : String(label);
                  }}
                />
                <Bar
                  dataKey="score"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={48}
                  onClick={(entry) => {
                    if (entry?.id) onSelectCandidate(String(entry.id));
                  }}
                  className="cursor-pointer"
                >
                  {scoreChartData.map((entry) => (
                    <Cell key={entry.id} fill={getBarColor(entry.score, entry.hasScore)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Candidate Ranking
            </h2>
            <button
              type="button"
              onClick={onNavigateResumes}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>
          {candidates.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-slate-500">
              No resumes yet. Click Add Resume to get started.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[268px] overflow-y-auto">
              {[...candidates]
                .sort(
                  (a, b) =>
                    (evaluations[b.id]?.overallScore ?? -1) -
                    (evaluations[a.id]?.overallScore ?? -1),
                )
                .map((cand, idx) => {
                  const ev = evaluations[cand.id];
                  return (
                    <button
                      key={cand.id}
                      type="button"
                      onClick={() => onSelectCandidate(cand.id)}
                      className="w-full flex items-center justify-between gap-3 px-5 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          <span className="font-mono text-xs text-slate-400 mr-2 tabular-nums">
                            {ev ? `#${idx + 1}` : '—'}
                          </span>
                          {cand.displayName}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 pl-6">
                          {cand.isFictionalDemo ? 'Sample' : 'Custom upload'} · {cand.id}
                        </p>
                      </div>
                      <span
                        className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${
                          !ev
                            ? 'text-slate-400'
                            : ev.overallScore >= 80
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : ev.overallScore >= 60
                                ? 'text-blue-600 dark:text-blue-400'
                                : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {ev ? `${ev.overallScore}/100` : 'Pending'}
                      </span>
                    </button>
                  );
                })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
