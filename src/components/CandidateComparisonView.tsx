import { useMemo, useState } from 'react';
import { ArrowRight, Search, FileText, Plus, Trash2, Play, RotateCcw } from 'lucide-react';
import { ScoreRing } from './ScoreRing.tsx';
import type { CandidateEvaluation, CandidateResume } from '../types.ts';

interface CandidateComparisonViewProps {
  candidates: CandidateResume[];
  evaluations: Record<string, CandidateEvaluation>;
  hasHiddenDemo: boolean;
  isRunning: boolean;
  onSelectCandidate: (id: string) => void;
  onViewResume: (candidate: CandidateResume) => void;
  onOpenAddResume: () => void;
  onDeleteCandidate: (id: string, name: string) => void;
  onRestoreDemo: () => void;
  onScreenSingle: (id: string) => void;
}

type ScoreFilter = 'all' | 'above80' | '60to80' | 'below60';
type SortMode = 'highest' | 'lowest' | 'alphabetical';

export function CandidateComparisonView({
  candidates,
  evaluations,
  hasHiddenDemo,
  isRunning,
  onSelectCandidate,
  onViewResume,
  onOpenAddResume,
  onDeleteCandidate,
  onRestoreDemo,
  onScreenSingle,
}: CandidateComparisonViewProps) {
  const [filter, setFilter] = useState<ScoreFilter>('all');
  const [sort, setSort] = useState<SortMode>('highest');
  const [query, setQuery] = useState('');

  const rankMap = useMemo(() => {
    const sortedAll = [...candidates]
      .filter((c) => Boolean(evaluations[c.id]))
      .sort(
        (a, b) =>
          (evaluations[b.id]?.overallScore ?? 0) - (evaluations[a.id]?.overallScore ?? 0),
      );
    const map: Record<string, number> = {};
    sortedAll.forEach((c, idx) => {
      map[c.id] = idx + 1;
    });
    return map;
  }, [candidates, evaluations]);

  const filteredCandidates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return candidates
      .filter((c) => {
        if (q) {
          const haystack = `${c.displayName} ${c.id} ${c.targetHeadline} ${c.profileSummary}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        const ev = evaluations[c.id];
        if (filter === 'all') return true;
        if (!ev) return false;
        if (filter === 'above80') return ev.overallScore >= 80;
        if (filter === '60to80') return ev.overallScore >= 60 && ev.overallScore < 80;
        return ev.overallScore < 60;
      })
      .sort((a, b) => {
        if (sort === 'alphabetical') return a.displayName.localeCompare(b.displayName);
        const sa = evaluations[a.id]?.overallScore ?? -1;
        const sb = evaluations[b.id]?.overallScore ?? -1;
        return sort === 'highest' ? sb - sa : sa - sb;
      });
  }, [candidates, evaluations, filter, sort, query]);

  const getCategoryPct = (ev: CandidateEvaluation | undefined, key: string) => {
    const cat = ev?.categories.find((c) => c.category === key);
    if (!cat) return null;
    return Math.round((cat.score / cat.maxPoints) * 100);
  };

  const filters: Array<{ key: ScoreFilter; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'above80', label: '80+' },
    { key: '60to80', label: '60–80' },
    { key: 'below60', label: 'Below 60' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Step 2 of 3 · {candidates.length} resume{candidates.length === 1 ? '' : 's'} ready · Click any card for detailed score &amp; quotes
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
            Resumes &amp; Comparison
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {hasHiddenDemo && (
            <button
              type="button"
              onClick={onRestoreDemo}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111419] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore Samples
            </button>
          )}
          <button
            type="button"
            onClick={onOpenAddResume}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Resume (PDF / Text)
          </button>
        </div>
      </div>

      {/* Filter / Search / Sort */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 w-fit">
          {filters.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                filter === item.key
                  ? 'bg-white dark:bg-[#191E26] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, ID, or skill..."
              className="w-full sm:w-60 pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortMode)}
            aria-label="Sort candidates"
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600/30 cursor-pointer"
          >
            <option value="highest">Highest score</option>
            <option value="lowest">Lowest score</option>
            <option value="alphabetical">A to Z</option>
          </select>
        </div>
      </div>

      {/* Candidate Cards */}
      {filteredCandidates.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] p-10 text-center">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            {candidates.length === 0 ? 'No resumes added yet' : 'No resumes match this filter'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {candidates.length === 0
              ? 'Upload a PDF or paste a resume to start screening.'
              : 'Clear your filter or add a new candidate resume.'}
          </p>
          <div className="mt-4 flex items-center justify-center gap-2.5">
            {candidates.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setQuery('');
                }}
                className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Clear Filters
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAddResume}
              className="px-3.5 py-1.5 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
            >
              Add Resume
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredCandidates.map((cand) => {
            const ev = evaluations[cand.id];
            const rank = rankMap[cand.id];
            const skillsPct = getCategoryPct(ev, 'technicalSkills');
            const expPct = getCategoryPct(ev, 'relevantExperience');
            const eduPct = getCategoryPct(ev, 'education');

            return (
              <div
                key={cand.id}
                onClick={() => onSelectCandidate(cand.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectCandidate(cand.id);
                  }
                }}
                className="group flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] p-5 hover:border-blue-500/60 dark:hover:border-blue-500/60 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      {rank ? `#${rank} · ` : ''}
                      {cand.isFictionalDemo ? 'Sample' : 'Custom'} · {cand.id}
                    </p>
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors truncate">
                      {cand.displayName}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                      {cand.targetHeadline}
                    </p>
                  </div>
                  <ScoreRing score={ev ? ev.overallScore : null} size={74} strokeWidth={6} />
                </div>

                {ev ? (
                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2 flex-1">
                    {[
                      { label: 'Skills', pct: skillsPct },
                      { label: 'Experience', pct: expPct },
                      { label: 'Education', pct: eduPct },
                    ].map((metric) => (
                      <div key={metric.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-600 dark:text-slate-400">{metric.label}</span>
                          <span className="font-mono tabular-nums text-slate-900 dark:text-slate-200">
                            {metric.pct}%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full transition-transform duration-500 origin-left ${
                              (metric.pct ?? 0) >= 80
                                ? 'bg-emerald-600'
                                : (metric.pct ?? 0) >= 60
                                  ? 'bg-blue-600'
                                  : 'bg-amber-600'
                            }`}
                            style={{ transform: `scaleX(${(metric.pct ?? 0) / 100})` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex-1 flex items-center justify-between gap-3">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Not screened yet
                    </p>
                    <button
                      type="button"
                      disabled={isRunning}
                      onClick={(e) => {
                        e.stopPropagation();
                        onScreenSingle(cand.id);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:opacity-50"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      Screen Now
                    </button>
                  </div>
                )}

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onViewResume(cand);
                      }}
                      className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Resume
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteCandidate(cand.id, cand.displayName);
                      }}
                      aria-label={`Remove ${cand.displayName}`}
                      className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400">
                    Details
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
