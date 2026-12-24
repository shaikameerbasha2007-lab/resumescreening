import { useCallback, useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Cpu,
  ShieldCheck,
  FileBarChart2,
  Sun,
  Moon,
  Plus,
  Menu,
  X,
} from 'lucide-react';
import { DashboardView } from './components/DashboardView.tsx';
import { JobDescriptionView } from './components/JobDescriptionView.tsx';
import { CandidateComparisonView } from './components/CandidateComparisonView.tsx';
import { CandidateDetailView } from './components/CandidateDetailView.tsx';
import { AgentView } from './components/AgentView.tsx';
import { FairnessView } from './components/FairnessView.tsx';
import { ReportsView } from './components/ReportsView.tsx';
import { ResumeModal } from './components/ResumeModal.tsx';
import { AddResumeModal } from './components/AddResumeModal.tsx';
import { ToastHost, type ToastItem } from './components/ToastHost.tsx';
import type {
  AgentActivityLog,
  AgentStepStatus,
  AgentWorkflowStage,
  AgentWorkflowStageId,
  AppBootstrapPayload,
  AppPage,
  CandidateEvaluation,
  CandidateResume,
  FairnessTestResult,
  JobRequirements,
  PersistedStore,
  ToolExecutionLog,
} from './types.ts';

function createInitialStages(): AgentWorkflowStage[] {
  return [
    {
      id: 'fetch_requirements',
      title: 'Read job requirements & rubric',
      description: 'Calls get_job_requirements().',
      status: 'pending',
    },
    {
      id: 'read_resumes',
      title: 'Open each resume anonymously',
      description: 'Invokes read_resume(id).',
      status: 'pending',
    },
    {
      id: 'extract_qualifications',
      title: 'Extract skills, experience & education',
      description: 'Pulls structured facts from each resume.',
      status: 'pending',
    },
    {
      id: 'compare_skills',
      title: 'Compare against job criteria',
      description: 'Matches every resume against the same rules.',
      status: 'pending',
    },
    {
      id: 'calculate_scores',
      title: 'Calculate scores out of 100',
      description: 'Applies 35/25/15/15/10 weighting.',
      status: 'pending',
    },
    {
      id: 'verify_evidence',
      title: 'Check quotes verbatim against resumes',
      description: 'Rejects any quote not present in the source text.',
      status: 'pending',
    },
    {
      id: 'fairness_checks',
      title: 'Hide names & locations for unbiased scoring',
      description: 'Redacts identifying details before scoring.',
      status: 'pending',
    },
    {
      id: 'save_evaluations',
      title: 'Save verified scores & reports',
      description: 'Calls save_score(id, score, evidence).',
      status: 'pending',
    },
  ];
}

const NAV_ITEMS: Array<{ id: AppPage; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'job', label: '1. Job Setup', icon: Briefcase },
  { id: 'comparison', label: '2. Resumes', icon: Users },
  { id: 'agent', label: '3. AI Screening', icon: Cpu },
  { id: 'fairness', label: '4. Fairness Test', icon: ShieldCheck },
  { id: 'reports', label: '5. Report', icon: FileBarChart2 },
];

const PAGE_TITLES: Record<AppPage, string> = {
  dashboard: 'Overview',
  job: 'Job Setup',
  comparison: 'Resumes',
  detail: 'Candidate Details',
  agent: 'AI Screening',
  fairness: 'Fairness Test',
  reports: 'Report',
};

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('hirelens-theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage failure
    }
    return 'light';
  });

  const [bootstrap, setBootstrap] = useState<AppBootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [page, setPage] = useState<AppPage>('dashboard');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [fairnessTargetId, setFairnessTargetId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);

  const [resumeModalState, setResumeModalState] = useState<{
    candidate: CandidateResume | null;
    highlightQuote?: string | null;
  }>({ candidate: null, highlightQuote: null });

  const [stages, setStages] = useState<AgentWorkflowStage[]>(createInitialStages);
  const [isRunning, setIsRunning] = useState(false);
  const [isTestingFairness, setIsTestingFairness] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const [failedCandidateIds, setFailedCandidateIds] = useState<string[]>([]);
  const [progress, setProgress] = useState<{
    completed: number;
    total: number;
    currentCandidateId?: string;
  }>({ completed: 0, total: 5 });

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const sessionIdRef = useRef<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('hirelens-theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const fetchBootstrap = useCallback(async () => {
    try {
      setLoadError(null);
      const res = await fetch('/api/bootstrap');
      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }
      const data = (await res.json()) as AppBootstrapPayload;
      setBootstrap(data);
      const screenedCount = data.candidates.filter((c) => Boolean(data.store.evaluations[c.id])).length;
      setProgress({ completed: screenedCount, total: data.candidates.length });
      if (screenedCount === data.candidates.length && data.candidates.length > 0) {
        setStages(
          createInitialStages().map((s) => ({
            ...s,
            status: 'completed',
          })),
        );
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to connect to HireLens backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBootstrap();
  }, [fetchBootstrap]);

  const updateStore = useCallback((updater: (prev: PersistedStore) => PersistedStore) => {
    setBootstrap((prev) => (prev ? { ...prev, store: updater(prev.store) } : prev));
  }, []);

  const runScreening = useCallback(
    async (candidateIds?: string[]) => {
      if (isRunning || !bootstrap) return;
      if (bootstrap.candidates.length === 0) {
        pushToast({
          tone: 'info',
          title: 'Add a resume first',
          description: 'Upload or paste at least one resume before screening.',
        });
        setAddModalOpen(true);
        return;
      }

      setIsRunning(true);
      setLastError(null);
      setFailedCandidateIds([]);
      setPage('agent');

      const totalTargets = candidateIds?.length || bootstrap.candidates.length;
      setProgress({ completed: 0, total: totalTargets });
      setStages(createInitialStages());

      const sessionId = `sess-${Date.now()}`;
      sessionIdRef.current = sessionId;
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const failedSet = new Set<string>();

      try {
        const res = await fetch('/api/agent/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            ...(candidateIds && candidateIds.length > 0 ? { candidateIds } : {}),
          }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          const text = await res.text().catch(() => '');
          throw new Error(text || `Failed to start screening (HTTP ${res.status}).`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const chunks = buffer.split('\n\n');
          buffer = chunks.pop() ?? '';

          for (const chunk of chunks) {
            const line = chunk.trim();
            if (!line.startsWith('data:')) continue;
            const jsonText = line.slice(5).trim();
            if (!jsonText) continue;

            const evt = JSON.parse(jsonText) as
              | {
                  type: 'stage';
                  stageId: AgentWorkflowStageId;
                  status: AgentStepStatus;
                  detail?: string;
                  updatedAt: string;
                }
              | { type: 'activity'; log: AgentActivityLog }
              | { type: 'tool'; log: ToolExecutionLog }
              | { type: 'evaluation'; evaluation: CandidateEvaluation }
              | {
                  type: 'progress';
                  completed: number;
                  total: number;
                  currentCandidateId?: string;
                }
              | { type: 'run_error'; message: string; candidateId?: string }
              | { type: 'done'; runId: string; completedCount: number; failedCount: number }
              | { type: 'session'; sessionId: string };

            if (evt.type === 'stage') {
              setStages((prev) =>
                prev.map((s) =>
                  s.id === evt.stageId
                    ? { ...s, status: evt.status, detail: evt.detail, updatedAt: evt.updatedAt }
                    : s,
                ),
              );
            } else if (evt.type === 'activity') {
              updateStore((s) => ({
                ...s,
                activityLogs: [evt.log, ...s.activityLogs].slice(0, 200),
              }));
            } else if (evt.type === 'tool') {
              updateStore((s) => ({
                ...s,
                toolLogs: [evt.log, ...s.toolLogs].slice(0, 200),
              }));
            } else if (evt.type === 'evaluation') {
              updateStore((s) => ({
                ...s,
                evaluations: {
                  ...s.evaluations,
                  [evt.evaluation.candidateId]: evt.evaluation,
                },
              }));
            } else if (evt.type === 'progress') {
              setProgress({
                completed: evt.completed,
                total: evt.total,
                currentCandidateId: evt.currentCandidateId,
              });
            } else if (evt.type === 'run_error') {
              setLastError(evt.message);
              if (evt.candidateId) {
                failedSet.add(evt.candidateId);
                setFailedCandidateIds(Array.from(failedSet));
              }
            } else if (evt.type === 'done') {
              if (evt.failedCount === 0 && evt.completedCount > 0) {
                pushToast({
                  tone: 'success',
                  title: 'Screening finished',
                  description: `Saved ${evt.completedCount} scored resume(s). Open Resumes to compare.`,
                });
              } else if (evt.failedCount > 0) {
                pushToast({
                  tone: 'error',
                  title: 'Some resumes failed',
                  description: `${evt.completedCount} saved, ${evt.failedCount} failed. Click Retry Failed.`,
                });
              }
            }
          }
        }
      } catch (err) {
        if ((err as { name?: string }).name === 'AbortError') {
          pushToast({
            tone: 'info',
            title: 'Screening paused',
            description: 'Completed scores remain saved.',
          });
        } else {
          const msg = err instanceof Error ? err.message : 'Unexpected screening error.';
          setLastError(msg);
          pushToast({ tone: 'error', title: 'Screening error', description: msg });
        }
      } finally {
        setIsRunning(false);
        sessionIdRef.current = null;
        abortControllerRef.current = null;
      }
    },
    [isRunning, bootstrap, pushToast, updateStore],
  );

  const handlePauseScreening = useCallback(async () => {
    const sid = sessionIdRef.current;
    if (sid) {
      await fetch('/api/agent/pause', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: sid }),
      }).catch(() => undefined);
    }
    abortControllerRef.current?.abort();
  }, []);

  const handleResetStore = useCallback(async () => {
    try {
      const res = await fetch('/api/store/reset', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to clear scores.');
      const data = (await res.json()) as { store: PersistedStore };
      setBootstrap((prev) => (prev ? { ...prev, store: data.store } : prev));
      setStages(createInitialStages());
      setProgress({ completed: 0, total: bootstrap?.candidates.length ?? 0 });
      setFailedCandidateIds([]);
      setLastError(null);
      pushToast({ tone: 'info', title: 'Saved scores cleared (resumes kept)' });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Reset failed',
        description: err instanceof Error ? err.message : 'Could not clear scores.',
      });
    }
  }, [bootstrap?.candidates.length, pushToast]);

  const handleSaveJob = useCallback(
    async (updated: {
      title: string;
      department: string;
      location: string;
      experienceLevel: string;
      summary: string;
      requiredSkills: string[];
      preferredSkills: string[];
      educationRequirements: string[];
      experienceRequirements: string[];
    }): Promise<boolean> => {
      try {
        const res = await fetch('/api/job', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updated),
        });
        const data = (await res.json()) as { job?: JobRequirements; error?: string };
        if (!res.ok || !data.job) {
          throw new Error(data.error || 'Could not save job requirements.');
        }
        setBootstrap((prev) =>
          prev
            ? {
                ...prev,
                job: data.job!,
                store: { ...prev.store, customJob: data.job! },
              }
            : prev,
        );
        pushToast({
          tone: 'success',
          title: 'Job requirements saved',
          description: 'Future screenings will evaluate resumes against this updated role.',
        });
        return true;
      } catch (err) {
        pushToast({
          tone: 'error',
          title: 'Save failed',
          description: err instanceof Error ? err.message : 'Unable to update job.',
        });
        return false;
      }
    },
    [pushToast],
  );

  const handleResetJob = useCallback(async () => {
    try {
      const res = await fetch('/api/job/reset', { method: 'POST' });
      const data = (await res.json()) as { job: JobRequirements };
      setBootstrap((prev) =>
        prev ? { ...prev, job: data.job, store: { ...prev.store, customJob: null } } : prev,
      );
      pushToast({ tone: 'info', title: 'Restored sample ML Engineer role' });
    } catch {
      pushToast({ tone: 'error', title: 'Could not restore sample role' });
    }
  }, [pushToast]);

  const handleResumeAdded = useCallback(
    (candidate: CandidateResume, candidates: CandidateResume[], screenNow: boolean) => {
      setBootstrap((prev) => (prev ? { ...prev, candidates } : prev));
      pushToast({
        tone: 'success',
        title: `Added ${candidate.displayName}`,
        description: screenNow ? 'Starting AI screening now...' : `Saved as ${candidate.id}.`,
      });
      if (screenNow) {
        setTimeout(() => {
          void runScreening([candidate.id]);
        }, 50);
      } else {
        setPage('comparison');
      }
    },
    [pushToast, runScreening],
  );

  const handleDeleteCandidate = useCallback(
    async (id: string, name: string) => {
      try {
        const res = await fetch(`/api/candidates/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
        const data = (await res.json()) as {
          candidates?: CandidateResume[];
          store?: PersistedStore;
          error?: string;
        };
        if (!res.ok || !data.candidates || !data.store) {
          throw new Error(data.error || 'Could not remove resume.');
        }
        setBootstrap((prev) =>
          prev ? { ...prev, candidates: data.candidates!, store: data.store! } : prev,
        );
        if (selectedCandidateId === id) {
          setSelectedCandidateId(null);
          setPage('comparison');
        }
        pushToast({ tone: 'info', title: `Removed ${name}` });
      } catch (err) {
        pushToast({
          tone: 'error',
          title: 'Remove failed',
          description: err instanceof Error ? err.message : 'Unable to remove resume.',
        });
      }
    },
    [selectedCandidateId, pushToast],
  );

  const handleRestoreDemo = useCallback(async () => {
    try {
      const res = await fetch('/api/candidates/restore-demo', { method: 'POST' });
      const data = (await res.json()) as { candidates: CandidateResume[]; store: PersistedStore };
      setBootstrap((prev) =>
        prev ? { ...prev, candidates: data.candidates, store: data.store } : prev,
      );
      pushToast({ tone: 'success', title: 'Sample resumes restored' });
    } catch {
      pushToast({ tone: 'error', title: 'Could not restore sample resumes' });
    }
  }, [pushToast]);

  const handleRunFairnessTest = useCallback(
    async (candidateId: string, alternateName: string) => {
      setIsTestingFairness(true);
      try {
        const res = await fetch('/api/fairness/test', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ candidateId, alternateName }),
        });
        const data = (await res.json()) as { result?: FairnessTestResult; error?: string };
        if (!res.ok || !data.result) {
          throw new Error(data.error || 'Fairness test failed.');
        }
        const testResult = data.result;
        updateStore((s) => ({
          ...s,
          fairnessTests: [testResult, ...s.fairnessTests],
        }));
        pushToast({
          tone: testResult.result === 'PASS' ? 'success' : 'error',
          title: `Fairness Test: ${testResult.result}`,
          description: `${testResult.originalName} → ${testResult.alternateName} (${testResult.originalScore} vs ${testResult.newScore}, Δ=${testResult.scoreDifference}).`,
        });
      } catch (err) {
        pushToast({
          tone: 'error',
          title: 'Fairness test error',
          description: err instanceof Error ? err.message : 'Unable to execute test.',
        });
      } finally {
        setIsTestingFairness(false);
      }
    },
    [pushToast, updateStore],
  );

  const handleSelectCandidate = useCallback((id: string) => {
    setSelectedCandidateId(id);
    setPage('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigate = (nextPage: AppPage) => {
    setPage(nextPage);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex bg-[#F8F9FB] dark:bg-[#090B0E]">
        <aside className="hidden lg:block w-60 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1014] p-5 space-y-4">
          <div className="h-6 w-32 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="space-y-2 pt-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-9 rounded-lg bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
            ))}
          </div>
        </aside>
        <main className="flex-1 p-8 space-y-6">
          <div className="h-8 w-64 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-28 rounded-xl bg-white dark:bg-[#111419] border border-slate-200 dark:border-slate-800 animate-pulse" />
            ))}
          </div>
        </main>
      </div>
    );
  }

  if (loadError || !bootstrap) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FB] dark:bg-[#090B0E] p-6">
        <div className="max-w-md w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] p-6 text-center space-y-3">
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Unable to load HireLens AI
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {loadError || 'Backend initialization returned empty data.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void fetchBootstrap();
            }}
            className="mt-2 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const selectedCandidate =
    bootstrap.candidates.find((c) => c.id === selectedCandidateId) ?? bootstrap.candidates[0];
  const screenedCount = bootstrap.candidates.filter(
    (c) => Boolean(bootstrap.store.evaluations[c.id]),
  ).length;
  const hasHiddenDemo = (bootstrap.store.hiddenCandidateIds?.length ?? 0) > 0;

  return (
    <div className="min-h-screen flex bg-[#F8F9FB] dark:bg-[#090B0E] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1014] sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap cursor-pointer"
          >
            HireLens AI
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              page === item.id || (page === 'detail' && item.id === 'comparison');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/70 dark:hover:bg-slate-800/50'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 space-y-1">
          <p className="text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums">
            {bootstrap.candidates.length} resumes · {screenedCount} scored
          </p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-snug">
            Upload PDF/TXT or edit job anytime
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-slate-950/50"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-64 h-full bg-white dark:bg-[#0D1014] border-r border-slate-200 dark:border-slate-800 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <span className="font-display text-base font-bold">HireLens AI</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  page === item.id || (page === 'detail' && item.id === 'comparison');
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg ${
                      active
                        ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 sticky top-0 z-30 flex items-center justify-between gap-4 px-4 sm:px-8 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0D1014]/90 backdrop-blur-sm">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-1 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 truncate">
              HireLens AI <span className="mx-1.5 text-slate-300 dark:text-slate-700">/</span>{' '}
              <span className="text-slate-900 dark:text-slate-100">{PAGE_TITLES[page]}</span>
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Resume
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1240px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {page === 'dashboard' && (
            <DashboardView
              job={bootstrap.job}
              candidates={bootstrap.candidates}
              evaluations={bootstrap.store.evaluations}
              fairnessTests={bootstrap.store.fairnessTests}
              isRunning={isRunning}
              onStartScreening={() => void runScreening()}
              onOpenAddResume={() => setAddModalOpen(true)}
              onNavigateJob={() => handleNavigate('job')}
              onNavigateResumes={() => handleNavigate('comparison')}
              onSelectCandidate={handleSelectCandidate}
              onNavigateFairness={() => handleNavigate('fairness')}
            />
          )}

          {page === 'job' && (
            <JobDescriptionView
              job={bootstrap.job}
              onSaveJob={handleSaveJob}
              onResetJob={handleResetJob}
            />
          )}

          {page === 'comparison' && (
            <CandidateComparisonView
              candidates={bootstrap.candidates}
              evaluations={bootstrap.store.evaluations}
              hasHiddenDemo={hasHiddenDemo}
              isRunning={isRunning}
              onSelectCandidate={handleSelectCandidate}
              onViewResume={(candidate) =>
                setResumeModalState({ candidate, highlightQuote: null })
              }
              onOpenAddResume={() => setAddModalOpen(true)}
              onDeleteCandidate={(id, name) => void handleDeleteCandidate(id, name)}
              onRestoreDemo={() => void handleRestoreDemo()}
              onScreenSingle={(id) => void runScreening([id])}
            />
          )}

          {page === 'detail' && selectedCandidate && (
            <CandidateDetailView
              candidate={selectedCandidate}
              evaluation={bootstrap.store.evaluations[selectedCandidate.id]}
              onBack={() => handleNavigate('comparison')}
              onViewResume={(candidate, highlightQuote) =>
                setResumeModalState({ candidate, highlightQuote })
              }
              onScreenSingle={(id) => void runScreening([id])}
              onTestFairness={(id) => {
                setFairnessTargetId(id);
                handleNavigate('fairness');
              }}
              isRunning={isRunning}
            />
          )}

          {page === 'agent' && (
            <AgentView
              stages={stages}
              isRunning={isRunning}
              progress={progress}
              failedCandidateIds={failedCandidateIds}
              activityLogs={bootstrap.store.activityLogs}
              toolLogs={bootstrap.store.toolLogs}
              toolProviderDescription={bootstrap.toolProviderInfo.description}
              lastError={lastError}
              onStart={() => void runScreening()}
              onPause={() => void handlePauseScreening()}
              onRetryFailed={() => void runScreening(failedCandidateIds)}
              onReset={() => void handleResetStore()}
            />
          )}

          {page === 'fairness' && (
            <FairnessView
              candidates={bootstrap.candidates}
              evaluations={bootstrap.store.evaluations}
              fairnessTests={bootstrap.store.fairnessTests}
              initialCandidateId={fairnessTargetId}
              onRunFairnessTest={handleRunFairnessTest}
              isTesting={isTestingFairness}
            />
          )}

          {page === 'reports' && (
            <ReportsView
              job={bootstrap.job}
              candidates={bootstrap.candidates}
              evaluations={bootstrap.store.evaluations}
              fairnessTests={bootstrap.store.fairnessTests}
              onExported={(label) => pushToast({ tone: 'success', title: label })}
            />
          )}
        </main>

        <footer className="px-4 sm:px-8 py-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
          <span>HireLens AI — Simple, Explainable Resume Screening</span>
          <span>5 sample resumes included · Add your own PDF or text resumes anytime</span>
        </footer>
      </div>

      <AddResumeModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onAdded={handleResumeAdded}
      />

      <ResumeModal
        candidate={resumeModalState.candidate}
        highlightQuote={resumeModalState.highlightQuote}
        onClose={() => setResumeModalState({ candidate: null, highlightQuote: null })}
      />

      <ToastHost toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
