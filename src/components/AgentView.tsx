import { useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Trash2,
  CheckCircle2,
  XCircle,
  Loader2,
  Clock,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type {
  AgentActivityLog,
  AgentStepStatus,
  AgentWorkflowStage,
  ToolExecutionLog,
} from '../types.ts';

interface AgentViewProps {
  stages: AgentWorkflowStage[];
  isRunning: boolean;
  progress: { completed: number; total: number; currentCandidateId?: string };
  failedCandidateIds: string[];
  activityLogs: AgentActivityLog[];
  toolLogs: ToolExecutionLog[];
  toolProviderDescription: string;
  lastError: string | null;
  onStart: () => void;
  onPause: () => void;
  onRetryFailed: () => void;
  onReset: () => void;
}

function StatusLabel({ status }: { status: AgentStepStatus }) {
  if (status === 'completed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Done
      </span>
    );
  }
  if (status === 'running') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        Working
      </span>
    );
  }
  if (status === 'failed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400">
        <XCircle className="h-3.5 w-3.5" />
        Failed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
      <Clock className="h-3.5 w-3.5" />
      Waiting
    </span>
  );
}

export function AgentView({
  stages,
  isRunning,
  progress,
  failedCandidateIds,
  activityLogs,
  toolLogs,
  toolProviderDescription,
  lastError,
  onStart,
  onPause,
  onRetryFailed,
  onReset,
}: AgentViewProps) {
  const [showTechnicalLogs, setShowTechnicalLogs] = useState(false);

  const pct =
    progress.total > 0 ? Math.round((progress.completed / progress.total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Step 3 of 3 · Live automated resume evaluation
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
            AI Screening Progress
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Reads your job requirements, reviews each resume anonymously, checks every quote, and saves scores.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!isRunning ? (
            <button
              type="button"
              onClick={onStart}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Start Screening
            </button>
          ) : (
            <button
              type="button"
              onClick={onPause}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-amber-600 hover:bg-amber-700 text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Pause className="h-3.5 w-3.5" />
              Pause
            </button>
          )}

          {failedCandidateIds.length > 0 && !isRunning && (
            <button
              type="button"
              onClick={onRetryFailed}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-red-300 dark:border-red-800 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retry Failed ({failedCandidateIds.length})
            </button>
          )}

          <button
            type="button"
            onClick={onReset}
            disabled={isRunning}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111419] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Scores
          </button>
        </div>
      </div>

      {lastError && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/20 px-4 py-3 text-xs text-red-800 dark:text-red-300">
          <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <p className="leading-relaxed">{lastError}</p>
        </div>
      )}

      {/* Progress Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] p-5">
        <div className="flex items-center justify-between gap-4 text-xs">
          <span className="font-medium text-slate-900 dark:text-slate-100">
            {isRunning && progress.currentCandidateId
              ? `Reading and scoring ${progress.currentCandidateId}...`
              : progress.completed === progress.total && progress.total > 0
                ? 'All resumes screened and saved'
                : 'Ready to screen'}
          </span>
          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {progress.completed} / {progress.total} · {pct}%
          </span>
        </div>
        <div className="mt-2.5 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full transition-transform duration-500 origin-left ${
              !isRunning && pct === 100 ? 'bg-emerald-600' : 'bg-blue-600'
            }`}
            style={{ transform: `scaleX(${pct / 100})` }}
          />
        </div>
      </div>

      {/* Checklist + Live Updates */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Workflow Checklist
            </h2>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {stages.map((stage, idx) => (
              <div
                key={stage.id}
                className="flex items-center justify-between gap-3 px-5 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm text-slate-900 dark:text-slate-100 truncate">
                    <span className="font-mono text-xs text-slate-400 mr-2 tabular-nums">
                      {idx + 1}.
                    </span>
                    {stage.title}
                  </p>
                </div>
                <div className="shrink-0">
                  <StatusLabel status={stage.status} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Recent Updates
            </h2>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              {activityLogs.length}
            </span>
          </div>
          {activityLogs.length === 0 ? (
            <p className="px-5 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              Updates will appear here once screening starts.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto text-xs">
              {activityLogs.slice(0, 25).map((entry) => (
                <div key={entry.id} className="px-5 py-2.5 flex items-start justify-between gap-3">
                  <span
                    className={`leading-relaxed ${
                      entry.level === 'error'
                        ? 'text-red-600 dark:text-red-400'
                        : entry.level === 'warning'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {entry.message}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">
                    {new Date(entry.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Collapsible Technical Tool Logs (keeps default UI uncluttered!) */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowTechnicalLogs((v) => !v)}
          className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors cursor-pointer"
        >
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Technical Tool Execution Logs
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Inspect raw calls to get_job_requirements(), read_resume(id), and save_score() ({toolLogs.length} recorded)
            </p>
          </div>
          {showTechnicalLogs ? (
            <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
          )}
        </button>

        {showTechnicalLogs && (
          <div className="border-t border-slate-200 dark:border-slate-800">
            <p className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/40 border-b border-slate-200 dark:border-slate-800 leading-relaxed">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Tool Provider:{' '}
              </span>
              {toolProviderDescription}
            </p>
            {toolLogs.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-slate-500">
                No tool executions recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
                {toolLogs.map((log) => (
                  <div key={log.id} className="px-5 py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                        {log.toolName}({Object.keys(log.arguments).length ? JSON.stringify(log.arguments) : ''})
                      </span>
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {log.durationMs}ms
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {log.resultSummary}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
