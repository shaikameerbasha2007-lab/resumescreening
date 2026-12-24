import { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  FileText,
  Play,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { ScoreRing } from './ScoreRing.tsx';
import type { CandidateEvaluation, CandidateResume } from '../types.ts';

interface CandidateDetailViewProps {
  candidate: CandidateResume;
  evaluation: CandidateEvaluation | undefined;
  onBack: () => void;
  onViewResume: (candidate: CandidateResume, highlightQuote?: string) => void;
  onScreenSingle: (candidateId: string) => void;
  onTestFairness: (candidateId: string) => void;
  isRunning: boolean;
}

export function CandidateDetailView({
  candidate,
  evaluation,
  onBack,
  onViewResume,
  onScreenSingle,
  onTestFairness,
  isRunning,
}: CandidateDetailViewProps) {
  const [expandedEvidenceId, setExpandedEvidenceId] = useState<string | null>(null);

  if (!evaluation) {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to comparison
        </button>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] p-10 text-center">
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            {candidate.displayName} ({candidate.id})
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-md mx-auto">
            This candidate has not been evaluated yet. Run the screening agent on this profile to extract verified skills, scores, and verbatim resume evidence.
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onViewResume(candidate)}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Read Source Resume
            </button>
            <button
              type="button"
              onClick={() => onScreenSingle(candidate.id)}
              disabled={isRunning}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Screen This Candidate
            </button>
          </div>
        </div>
      </div>
    );
  }

  const chartData = evaluation.categories.map((c) => ({
    name: c.label.replace(' & Practical Experience', '').replace(' & Qualifications', '').replace(' Match', ''),
    score: c.score,
    max: c.maxPoints,
    pct: Math.round((c.score / c.maxPoints) * 100),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Candidate Comparison
        </button>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onViewResume(candidate)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111419] hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5" />
            Full Resume
          </button>
          <button
            type="button"
            onClick={() => onTestFairness(candidate.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Test Name-Invariance
          </button>
        </div>
      </div>

      {/* 1. Candidate Overview & 2. Overall Score */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {candidate.label} · {candidate.id} · Anonymized Scoring Verified ·{' '}
            {new Date(evaluation.evaluatedAt).toLocaleString()}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {candidate.displayName}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {evaluation.overallExplanation}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
            Consistency audit: {evaluation.consistencyNotes}
          </p>
        </div>
        <div className="shrink-0">
          <ScoreRing score={evaluation.overallScore} size={112} strokeWidth={8} />
        </div>
      </div>

      {/* 3. Category-wise Score Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Category Score Breakdown
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Exact rubric allocation summing to {evaluation.overallScore}/100
          </p>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {evaluation.categories.map((cat) => (
              <div key={cat.category} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {cat.label}
                  </span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {cat.score} <span className="text-slate-400 font-normal">/ {cat.maxPoints}</span>
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-transform duration-500 origin-left"
                    style={{ transform: `scaleX(${cat.score / cat.maxPoints})` }}
                  />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {cat.rationale}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Match Percentage Profile
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Normalized attainment across rubric categories
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(148,163,184,0.2)" />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={108}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                  formatter={(val: unknown) => [`${String(val)}%`, 'Rubric Attainment']}
                />
                <Bar dataKey="pct" fill="#2563EB" radius={[0, 5, 5, 0]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 4. Matching Skills & 5. Missing Required Skills */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] p-6">
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            <h2 className="text-sm font-semibold">Matching Skills</h2>
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-300 mt-3 leading-relaxed">
            {evaluation.matchingSkills.length > 0
              ? evaluation.matchingSkills.join(' · ')
              : 'No required skills directly verified in resume.'}
          </p>
          {evaluation.matchingPreferredSkills.length > 0 && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              Preferred skills matched: {evaluation.matchingPreferredSkills.join(' · ')}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] p-6">
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
            <AlertTriangle className="h-4 w-4" />
            <h2 className="text-sm font-semibold">Missing Required Skills</h2>
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-300 mt-3 leading-relaxed">
            {evaluation.missingRequiredSkills.length > 0
              ? evaluation.missingRequiredSkills.join(' · ')
              : 'No major gaps identified among required skills.'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            Missing qualifications are never assumed as confirmed experience.
          </p>
        </div>
      </div>

      {/* 6. Relevant Experience & 7. Project Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] p-6 space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Relevant Experience
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
              {evaluation.relevantExperienceSummary}
            </p>
          </div>
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Key Strengths
            </h3>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-600 dark:text-slate-300 list-disc pl-4">
              {evaluation.strengths.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Areas Requiring Further Verification
            </h3>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-600 dark:text-slate-300 list-disc pl-4">
              {evaluation.areasRequiringVerification.length > 0 ? (
                evaluation.areasRequiringVerification.map((item) => <li key={item}>{item}</li>)
              ) : (
                <li>Confirm depth of production deployment ownership during technical interview.</li>
              )}
            </ul>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] p-6">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Project Analysis
          </h2>
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {evaluation.projectAnalysis.map((proj) => (
              <div key={proj.name} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {proj.name}
                  </h3>
                  <span
                    className={`text-xs font-medium ${
                      proj.relevance === 'High'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : proj.relevance === 'Medium'
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {proj.relevance} relevance
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  {proj.summary}
                </p>
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1.5">
                  {proj.technologies.join(' · ')}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 10. Expandable Direct Evidence Quotations */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Verified Evidence Quotations
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Every quotation below was server-verified as an exact substring of the candidate resume.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {evaluation.evidence.length} verified
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {evaluation.evidence.map((item) => {
            const isExpanded = expandedEvidenceId === item.id;
            return (
              <div key={item.id} className="px-6 py-4">
                <button
                  type="button"
                  onClick={() => setExpandedEvidenceId(isExpanded ? null : item.id)}
                  className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {item.skillOrCriterion}
                      <span className="font-mono text-xs font-normal text-slate-400 ml-2">
                        · {item.category}
                      </span>
                    </p>
                    {!isExpanded && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        &ldquo;{item.quote}&rdquo;
                      </p>
                    )}
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
                  )}
                </button>

                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    <div>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Exact Resume Quotation
                      </p>
                      <blockquote className="mt-1 font-mono text-xs text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-900/70 rounded-lg px-3.5 py-2.5 leading-relaxed">
                        &ldquo;{item.quote}&rdquo;
                      </blockquote>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Explanation
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                        {item.explanation}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onViewResume(candidate, item.quote)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer pt-1"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Locate &amp; highlight in full resume
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
