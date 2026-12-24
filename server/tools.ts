import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { z } from 'zod';
import { FICTIONAL_CANDIDATES, FICTIONAL_JOB_REQUIREMENTS } from './data.ts';
import type {
  AgentActivityLog,
  CandidateEvaluation,
  CandidateResume,
  CategoryScore,
  EvidenceItem,
  FairnessTestResult,
  JobRequirements,
  PersistedStore,
  ScoringCategoryKey,
  ToolExecutionLog,
} from '../src/types.ts';

// Confined persistence directory inside workspace root
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'evaluations.json');

function assertConfinedPath(targetPath: string): void {
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path outside data directory.');
  }
}

export function createEmptyStore(): PersistedStore {
  return {
    evaluations: {},
    toolLogs: [],
    activityLogs: [],
    fairnessTests: [],
    customCandidates: [],
    hiddenCandidateIds: [],
    customJob: null,
    lastRunId: null,
    lastUpdatedAt: null,
  };
}

let storeCache: PersistedStore | null = null;
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function flushStoreNow(store: PersistedStore): void {
  assertConfinedPath(STORE_PATH);
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = path.resolve(DATA_DIR, `evaluations.${crypto.randomUUID()}.tmp`);
  assertConfinedPath(tmpPath);
  fs.writeFileSync(tmpPath, JSON.stringify(store), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function scheduleFlush(store: PersistedStore): void {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    try {
      flushStoreNow(store);
    } catch {
      // ignore background flush failure; next synchronous write will persist
    }
  }, 150);
}

export function readStore(): PersistedStore {
  if (storeCache) return storeCache;
  assertConfinedPath(STORE_PATH);
  try {
    if (!fs.existsSync(STORE_PATH)) {
      storeCache = createEmptyStore();
      return storeCache;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<PersistedStore>;
    storeCache = {
      evaluations: parsed.evaluations ?? {},
      toolLogs: Array.isArray(parsed.toolLogs) ? parsed.toolLogs : [],
      activityLogs: Array.isArray(parsed.activityLogs) ? parsed.activityLogs : [],
      fairnessTests: Array.isArray(parsed.fairnessTests) ? parsed.fairnessTests : [],
      customCandidates: Array.isArray(parsed.customCandidates) ? parsed.customCandidates : [],
      hiddenCandidateIds: Array.isArray(parsed.hiddenCandidateIds) ? parsed.hiddenCandidateIds : [],
      customJob: parsed.customJob ?? null,
      lastRunId: typeof parsed.lastRunId === 'string' ? parsed.lastRunId : null,
      lastUpdatedAt: typeof parsed.lastUpdatedAt === 'string' ? parsed.lastUpdatedAt : null,
    };
    return storeCache;
  } catch {
    storeCache = createEmptyStore();
    return storeCache;
  }
}

export function writeStore(store: PersistedStore, immediate = true): void {
  store.lastUpdatedAt = new Date().toISOString();
  storeCache = store;
  if (immediate) {
    if (flushTimer) {
      clearTimeout(flushTimer);
      flushTimer = null;
    }
    flushStoreNow(store);
  } else {
    scheduleFlush(store);
  }
}

/**
 * Clears evaluation scores/logs while preserving custom resumes and job edits
 * unless fullReset is requested.
 */
export function resetEvaluationsStore(): PersistedStore {
  const current = readStore();
  const next: PersistedStore = {
    ...current,
    evaluations: {},
    toolLogs: [],
    activityLogs: [],
    fairnessTests: [],
    lastRunId: null,
  };
  writeStore(next, true);
  return next;
}

export function getAllCandidates(): CandidateResume[] {
  const store = readStore();
  const hidden = new Set(store.hiddenCandidateIds);
  const demos = FICTIONAL_CANDIDATES.filter((c) => !hidden.has(c.id)).map((c) => ({ ...c }));
  const custom = store.customCandidates.map((c) => ({ ...c }));
  return [...demos, ...custom];
}

export function getJobRequirements(): JobRequirements {
  const store = readStore();
  return store.customJob ? { ...store.customJob } : { ...FICTIONAL_JOB_REQUIREMENTS };
}

export function isKnownCandidateId(id: string): boolean {
  return getAllCandidates().some((c) => c.id === id);
}

export function addCustomCandidate(input: {
  displayName: string;
  targetHeadline?: string;
  location?: string;
  resumeText: string;
}): CandidateResume {
  const store = readStore();
  const existingNums = [
    ...FICTIONAL_CANDIDATES.map((c) => c.id),
    ...store.customCandidates.map((c) => c.id),
  ]
    .map((id) => {
      const m = /^CAND-(\d+)$/.exec(id);
      return m ? Number(m[1]) : 0;
    })
    .filter((n) => Number.isFinite(n));

  const nextNum = Math.max(5, ...existingNums) + 1;
  const id = `CAND-${String(nextNum).padStart(3, '0')}`;
  const cleanName = input.displayName.trim();
  const cleanText = input.resumeText.trim();
  const summaryLine =
    cleanText
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.length > 25 && !l.toUpperCase().startsWith(cleanName.toUpperCase())) ??
    'Added custom resume ready for AI screening.';

  const candidate: CandidateResume = {
    id,
    label: `Resume ${nextNum}`,
    displayName: cleanName,
    targetHeadline: input.targetHeadline?.trim() || 'Uploaded Candidate Resume',
    location: input.location?.trim() || 'Not specified',
    resumeText: cleanText,
    profileSummary: summaryLine.slice(0, 180),
    isFictionalDemo: false,
  };

  store.customCandidates = [...store.customCandidates, candidate];
  writeStore(store);
  return candidate;
}

export function removeCandidateById(id: string): { removed: boolean; remaining: CandidateResume[] } {
  const store = readStore();
  const isCustom = store.customCandidates.some((c) => c.id === id);
  const isDemo = FICTIONAL_CANDIDATES.some((c) => c.id === id);

  if (!isCustom && !isDemo) {
    return { removed: false, remaining: getAllCandidates() };
  }

  if (isCustom) {
    store.customCandidates = store.customCandidates.filter((c) => c.id !== id);
  } else if (!store.hiddenCandidateIds.includes(id)) {
    store.hiddenCandidateIds = [...store.hiddenCandidateIds, id];
  }

  // Also clear evaluation and fairness history entries for the removed resume
  delete store.evaluations[id];
  store.fairnessTests = store.fairnessTests.filter((t) => t.candidateId !== id);
  writeStore(store);

  return { removed: true, remaining: getAllCandidates() };
}

export function restoreDemoCandidates(): CandidateResume[] {
  const store = readStore();
  store.hiddenCandidateIds = [];
  writeStore(store);
  return getAllCandidates();
}

export function saveCustomJobRequirements(patch: {
  title: string;
  department?: string;
  location?: string;
  employmentType?: string;
  experienceLevel?: string;
  summary: string;
  requiredSkills: string[];
  preferredSkills: string[];
  educationRequirements: string[];
  experienceRequirements: string[];
  responsibilities?: string[];
}): JobRequirements {
  const store = readStore();
  const base = getJobRequirements();
  const updated: JobRequirements = {
    ...base,
    id: base.id.startsWith('JOB-CUSTOM') ? base.id : `JOB-CUSTOM-${Date.now().toString().slice(-4)}`,
    title: patch.title.trim(),
    department: patch.department?.trim() || base.department,
    location: patch.location?.trim() || base.location,
    employmentType: patch.employmentType?.trim() || base.employmentType,
    experienceLevel: patch.experienceLevel?.trim() || base.experienceLevel,
    summary: patch.summary.trim(),
    requiredSkills: patch.requiredSkills.map((s) => s.trim()).filter(Boolean),
    preferredSkills: patch.preferredSkills.map((s) => s.trim()).filter(Boolean),
    educationRequirements: patch.educationRequirements.map((s) => s.trim()).filter(Boolean),
    experienceRequirements: patch.experienceRequirements.map((s) => s.trim()).filter(Boolean),
    responsibilities:
      patch.responsibilities && patch.responsibilities.length > 0
        ? patch.responsibilities.map((s) => s.trim()).filter(Boolean)
        : base.responsibilities,
    isFictionalDemo: false,
  };
  store.customJob = updated;
  writeStore(store);
  return updated;
}

export function resetJobRequirements(): JobRequirements {
  const store = readStore();
  store.customJob = null;
  writeStore(store);
  return { ...FICTIONAL_JOB_REQUIREMENTS };
}

export function appendToolLog(log: Omit<ToolExecutionLog, 'id' | 'timestamp'>): ToolExecutionLog {
  const store = readStore();
  const entry: ToolExecutionLog = {
    ...log,
    id: `tool-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: new Date().toISOString(),
  };
  store.toolLogs = [entry, ...store.toolLogs].slice(0, 200);
  writeStore(store, false);
  return entry;
}

export function appendActivityLog(
  entry: Omit<AgentActivityLog, 'id' | 'timestamp'>,
): AgentActivityLog {
  const store = readStore();
  const log: AgentActivityLog = {
    ...entry,
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: new Date().toISOString(),
  };
  store.activityLogs = [log, ...store.activityLogs].slice(0, 200);
  writeStore(store, false);
  return log;
}

export function saveFairnessTestResult(result: FairnessTestResult): FairnessTestResult {
  const store = readStore();
  store.fairnessTests = [result, ...store.fairnessTests].slice(0, 100);
  writeStore(store);
  return result;
}

/**
 * Strip candidate display name and protected/identifying markers before scoring
 * so the evaluation model strictly enforces name-invariance and bias-free scoring.
 */
export function anonymizeResumeText(
  resumeText: string,
  candidateId: string,
  namesToRedact: string[],
): string {
  let sanitized = resumeText;
  for (const name of namesToRedact) {
    const trimmed = name.trim();
    if (!trimmed) continue;
    const escapedFull = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    sanitized = sanitized.replace(new RegExp(escapedFull, 'gi'), `[ANONYMIZED ${candidateId}]`);
    const parts = trimmed.split(/\s+/).filter((p) => p.length >= 2);
    for (const part of parts) {
      const escapedPart = part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      sanitized = sanitized.replace(
        new RegExp(`\\b${escapedPart}\\b`, 'gi'),
        `[REDACTED_NAME]`,
      );
    }
  }
  sanitized = sanitized.replace(/^Location:.*$/gim, 'Location: [REDACTED]');
  return sanitized;
}

function normalizeForMatch(value: string): string {
  return value
    .replace(/[“”"]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function verifyVerbatimQuote(quote: string, resumeText: string): boolean {
  const cleanQuote = normalizeForMatch(quote);
  if (cleanQuote.length < 10) return false;
  const cleanResume = normalizeForMatch(resumeText);
  return cleanResume.includes(cleanQuote);
}

export const saveScoreEvidenceSchema = z.object({
  category: z.enum([
    'technicalSkills',
    'relevantExperience',
    'education',
    'projects',
    'certifications',
  ]),
  skillOrCriterion: z.string().min(1).max(120),
  quote: z.string().min(8).max(600),
  explanation: z.string().min(8).max(500),
});

export const saveScorePayloadSchema = z.object({
  id: z.string().min(1),
  score: z.number().finite().min(0).max(100),
  evidence: z.array(saveScoreEvidenceSchema).min(1),
});

export interface ScreeningToolProvider {
  get_job_requirements(): JobRequirements;
  read_resume(id: string): CandidateResume | null;
  save_score(params: {
    id: string;
    score: number;
    evidence: Array<{
      category: ScoringCategoryKey;
      skillOrCriterion: string;
      quote: string;
      explanation: string;
    }>;
    fullEvaluation: CandidateEvaluation;
    allowOverwrite?: boolean;
  }): { saved: boolean; candidateId: string; overallScore: number; verifiedQuoteCount: number };
}

const RUBRIC_MAX: Record<ScoringCategoryKey, number> = {
  technicalSkills: 35,
  relevantExperience: 25,
  education: 15,
  projects: 15,
  certifications: 10,
};

export const mockScreeningTools: ScreeningToolProvider = {
  get_job_requirements(): JobRequirements {
    return getJobRequirements();
  },

  read_resume(id: string): CandidateResume | null {
    const found = getAllCandidates().find((c) => c.id === id);
    return found ? { ...found } : null;
  },

  save_score({ id, score, evidence, fullEvaluation, allowOverwrite = true }) {
    const resume = getAllCandidates().find((c) => c.id === id);
    if (!resume) {
      throw new Error(`Candidate resume not found for ID: ${id}`);
    }

    const parsed = saveScorePayloadSchema.safeParse({ id, score, evidence });
    if (!parsed.success) {
      throw new Error(`Invalid save_score payload: ${parsed.error.message}`);
    }

    let computedTotal = 0;
    const normalizedCategories: CategoryScore[] = fullEvaluation.categories.map((cat) => {
      const maxAllowed = RUBRIC_MAX[cat.category];
      const clamped = Math.max(0, Math.min(maxAllowed, Math.round(cat.score)));
      computedTotal += clamped;
      return {
        ...cat,
        score: clamped,
        maxPoints: maxAllowed,
      };
    });

    if (Math.abs(computedTotal - Math.round(score)) > 2) {
      throw new Error(
        `Scoring inconsistency detected for ${id}: reported ${score} vs category sum ${computedTotal}.`,
      );
    }

    const verifiedEvidence: EvidenceItem[] = evidence
      .map((item, idx) => {
        const verified = verifyVerbatimQuote(item.quote, resume.resumeText);
        return {
          id: `ev-${id}-${idx + 1}`,
          category: item.category,
          skillOrCriterion: item.skillOrCriterion,
          quote: item.quote.replace(/^[“"]+|[”"]+$/g, '').trim(),
          explanation: item.explanation,
          verifiedVerbatim: verified,
        };
      })
      .filter((item) => item.verifiedVerbatim);

    if (verifiedEvidence.length === 0) {
      throw new Error(
        `save_score rejected for ${id}: no evidence quotations matched the actual resume text verbatim.`,
      );
    }

    const store = readStore();
    if (
      !allowOverwrite &&
      store.evaluations[id] &&
      store.evaluations[id].runId === fullEvaluation.runId
    ) {
      throw new Error(`Duplicate score submission blocked for ${id} in run ${fullEvaluation.runId}.`);
    }

    const finalized: CandidateEvaluation = {
      ...fullEvaluation,
      candidateId: id,
      overallScore: computedTotal,
      maxScore: 100,
      categories: normalizedCategories,
      evidence: verifiedEvidence,
      evaluatedAt: new Date().toISOString(),
    };

    store.evaluations[id] = finalized;
    writeStore(store);

    return {
      saved: true,
      candidateId: id,
      overallScore: finalized.overallScore,
      verifiedQuoteCount: verifiedEvidence.length,
    };
  },
};
