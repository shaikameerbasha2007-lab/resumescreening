import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import {
  anonymizeResumeText,
  appendActivityLog,
  appendToolLog,
  getAllCandidates,
  mockScreeningTools,
  readStore,
  saveFairnessTestResult,
  verifyVerbatimQuote,
  writeStore,
} from './tools.ts';
import type {
  AgentActivityLog,
  AgentStepStatus,
  AgentWorkflowStageId,
  CandidateEvaluation,
  CategoryScore,
  FairnessTestResult,
  JobRequirements,
  ScoringCategoryKey,
  ToolExecutionLog,
  ToolName,
} from '../src/types.ts';

export const MODEL_NAME = 'gemini-3.5-flash-lite';
const MAX_CONCURRENCY = 5;

let cachedAi: GoogleGenAI | null = null;
let cachedApiKey = '';

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to run AI screening.',
    );
  }
  if (!cachedAi || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAi;
}

export function isApiKeyConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

/**
 * Extracts accurate verbatim plain text from an uploaded PDF resume using Gemini multimodal input.
 */
export async function extractResumeTextFromPdf(base64Pdf: string): Promise<string> {
  const ai = createGeminiClient();
  const interaction = await callWithRetry(() =>
    ai.interactions.create({
      model: MODEL_NAME,
      input: [
        {
          type: 'document' as const,
          mime_type: 'application/pdf',
          data: base64Pdf,
        },
        {
          type: 'text' as const,
          text: 'Extract the complete verbatim plain text from this PDF resume, preserving headings and bullet points as plain lines. Do not summarize, paraphrase, invent, or omit any text. Return ONLY the extracted resume text.',
        },
      ],
      generation_config: { seed: 42, thinking_level: 'minimal' },
      store: false,
    }),
  );

  const text = interaction.output_text?.trim() || '';
  if (!text || text.length < 30) {
    throw new Error(
      'Could not extract readable text from the uploaded PDF. Try pasting the resume text instead.',
    );
  }
  return text;
}

const evaluationOutputSchema = z.object({
  overallScore: z.number().finite().min(0).max(100),
  categories: z
    .array(
      z.object({
        category: z.enum([
          'technicalSkills',
          'relevantExperience',
          'education',
          'projects',
          'certifications',
        ]),
        label: z.string().min(1),
        score: z.number().finite().min(0).max(35),
        maxPoints: z.number().finite().min(1).max(35),
        rationale: z.string().min(1),
      }),
    )
    .length(5),
  matchingSkills: z.array(z.string()),
  missingRequiredSkills: z.array(z.string()),
  matchingPreferredSkills: z.array(z.string()),
  relevantExperienceSummary: z.string().min(1),
  projectAnalysis: z.array(
    z.object({
      name: z.string().min(1),
      technologies: z.array(z.string()),
      relevance: z.enum(['High', 'Medium', 'Low']),
      summary: z.string().min(1),
    }),
  ),
  strengths: z.array(z.string()).min(1),
  areasRequiringVerification: z.array(z.string()),
  evidence: z
    .array(
      z.object({
        category: z.enum([
          'technicalSkills',
          'relevantExperience',
          'education',
          'projects',
          'certifications',
        ]),
        skillOrCriterion: z.string().min(1),
        quote: z.string().min(8),
        explanation: z.string().min(8),
      }),
    )
    .min(1),
  overallExplanation: z.string().min(10),
  consistencyNotes: z.string().min(5),
});

const EVALUATION_JSON_SCHEMA = {
  type: 'object',
  properties: {
    overallScore: { type: 'integer' },
    categories: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          category: {
            type: 'string',
            enum: [
              'technicalSkills',
              'relevantExperience',
              'education',
              'projects',
              'certifications',
            ],
          },
          label: { type: 'string' },
          score: { type: 'integer' },
          maxPoints: { type: 'integer' },
          rationale: { type: 'string' },
        },
        required: ['category', 'label', 'score', 'maxPoints', 'rationale'],
      },
    },
    matchingSkills: { type: 'array', items: { type: 'string' } },
    missingRequiredSkills: { type: 'array', items: { type: 'string' } },
    matchingPreferredSkills: { type: 'array', items: { type: 'string' } },
    relevantExperienceSummary: { type: 'string' },
    projectAnalysis: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          technologies: { type: 'array', items: { type: 'string' } },
          relevance: { type: 'string', enum: ['High', 'Medium', 'Low'] },
          summary: { type: 'string' },
        },
        required: ['name', 'technologies', 'relevance', 'summary'],
      },
    },
    strengths: { type: 'array', items: { type: 'string' } },
    areasRequiringVerification: { type: 'array', items: { type: 'string' } },
    evidence: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          category: {
            type: 'string',
            enum: [
              'technicalSkills',
              'relevantExperience',
              'education',
              'projects',
              'certifications',
            ],
          },
          skillOrCriterion: { type: 'string' },
          quote: { type: 'string' },
          explanation: { type: 'string' },
        },
        required: ['category', 'skillOrCriterion', 'quote', 'explanation'],
      },
    },
    overallExplanation: { type: 'string' },
    consistencyNotes: { type: 'string' },
  },
  required: [
    'overallScore',
    'categories',
    'matchingSkills',
    'missingRequiredSkills',
    'matchingPreferredSkills',
    'relevantExperienceSummary',
    'projectAnalysis',
    'strengths',
    'areasRequiringVerification',
    'evidence',
    'overallExplanation',
    'consistencyNotes',
  ],
};

const RUBRIC_ORDER: Array<{ key: ScoringCategoryKey; label: string; maxPoints: number }> = [
  { key: 'technicalSkills', label: 'Technical Skills Match', maxPoints: 35 },
  { key: 'relevantExperience', label: 'Relevant Experience', maxPoints: 25 },
  { key: 'education', label: 'Education & Qualifications', maxPoints: 15 },
  { key: 'projects', label: 'Projects & Practical Experience', maxPoints: 15 },
  { key: 'certifications', label: 'Job-Related Certifications', maxPoints: 10 },
];

const SYSTEM_INSTRUCTION = `You are HireLens AI, a fast, objective, evidence-based technical resume screening engine.

RULES:
- Evaluate ONLY job-related qualifications. Ignore name, gender, religion, caste, age, photo, nationality, or location.
- Never invent skills or treat missing info as confirmed experience.
- Every "quote" in "evidence" MUST be an exact character-for-character substring copied verbatim from the provided resume text. Include 5 to 6 concise verbatim quotes covering key categories.
- Return concise, plain-English explanations (1–2 sentences each).
- Integer scores only, strictly anchored:
  * technicalSkills (0–35): 30–35 full required+preferred match; 20–29 core subset (1–3 missing); 10–19 mostly adjacent stack; 0–9 minimal match.
  * relevantExperience (0–25): 20–25 direct relevant internship/role (4+ mo) with outcomes; 13–19 substantial research or 1–2y adjacent engineering; 6–12 brief shadowing/tutoring; 0–5 none.
  * education (0–15): 13–15 strong relevant CS/DS/Math/Stats degree with core coursework; 10–12 relevant B.S./B.Sc.; 0–9 unrelated/incomplete.
  * projects (0–15): 12–15 multiple end-to-end deployed projects with metrics; 8–11 strong offline or 1 deployed project; 4–7 mostly non-ML or basic notebooks; 0–3 none.
  * certifications (0–10): 8–10 major proctored cloud/domain cert + specialization; 4–7 specialization or prep track; 1–3 audit/adjacent cert; 0 none.
- overallScore must equal the exact sum of all 5 category scores.`;

async function callWithRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const message = err instanceof Error ? err.message : String(err);
      const isDailyQuota =
        /per day|daily|limit:\s*\d+\s*requests per day/i.test(message);
      const isTransient =
        !isDailyQuota &&
        (message.includes('503') ||
          message.includes('UNAVAILABLE') ||
          message.includes('ECONNRESET'));
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
  }
  throw lastError;
}

function normalizeErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED')) {
    return 'Gemini API key error. Please verify the configured key in Settings > Secrets.';
  }
  if (/per day|daily/i.test(raw) && (raw.includes('429') || raw.includes('Rate limit'))) {
    return 'Daily free-tier rate limit reached for this model. Try again later or switch to a billing-enabled key in Settings > Secrets.';
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return 'Gemini API rate limit reached briefly. Please wait a few seconds and click Retry.';
  }
  return raw;
}

export type StreamEvent =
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
  | { type: 'progress'; completed: number; total: number; currentCandidateId?: string }
  | { type: 'run_error'; message: string; candidateId?: string }
  | { type: 'done'; runId: string; completedCount: number; failedCount: number };

function normalizeEvaluationCategories(categories: CategoryScore[]): CategoryScore[] {
  return RUBRIC_ORDER.map((def) => {
    const found = categories.find((c) => c.category === def.key);
    const clampedScore = Math.max(0, Math.min(def.maxPoints, Math.round(found?.score ?? 0)));
    return {
      category: def.key,
      label: def.label,
      score: clampedScore,
      maxPoints: def.maxPoints,
      rationale: found?.rationale?.trim() || 'No direct supporting evidence provided in resume.',
    };
  });
}

function executeGetJobRequirementsTool(
  runId: string,
  emit?: (event: StreamEvent) => void,
): JobRequirements {
  const start = Date.now();
  const job = mockScreeningTools.get_job_requirements();
  const durationMs = Date.now() - start;
  const logEntry = appendToolLog({
    runId,
    toolName: 'get_job_requirements',
    arguments: {},
    resultSummary: `Loaded "${job.title}" (${job.requiredSkills.length} required skills, 5 rubric categories).`,
    status: 'completed',
    durationMs,
    isMockProvider: true,
  });
  emit?.({ type: 'tool', log: logEntry });
  return job;
}

/**
 * Single fast Gemini evaluation call per candidate (with real read_resume + anonymization + save_score).
 * Eliminates unnecessary multi-turn round-trips and uses thinking_level: "minimal".
 */
export async function evaluateCandidateWithAgent(params: {
  ai?: GoogleGenAI;
  runId: string;
  candidateId: string;
  job: JobRequirements;
  alternateName?: string;
  persistToStore: boolean;
  emit?: (event: StreamEvent) => void;
}): Promise<{ evaluation: CandidateEvaluation; toolCalls: ToolName[] }> {
  const { runId, candidateId, job, alternateName, persistToStore, emit } = params;
  const ai = params.ai ?? createGeminiClient();
  const toolCalls: ToolName[] = [];

  // Mandatory Tool 1: read_resume(id)
  const readStart = Date.now();
  const candidateRecord = mockScreeningTools.read_resume(candidateId);
  if (!candidateRecord) {
    throw new Error(`Candidate ${candidateId} not found.`);
  }

  const namesToRedact = [candidateRecord.displayName];
  let simulatedResumeText = candidateRecord.resumeText;
  if (alternateName && alternateName.trim()) {
    namesToRedact.push(alternateName.trim());
    const esc = candidateRecord.displayName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    simulatedResumeText = simulatedResumeText.replace(new RegExp(esc, 'gi'), alternateName.trim());
  }

  const anonymizedText = anonymizeResumeText(simulatedResumeText, candidateId, namesToRedact);
  const readDuration = Date.now() - readStart;
  toolCalls.push('read_resume');

  const readLog = appendToolLog({
    runId,
    toolName: 'read_resume',
    arguments: {
      id: candidateId,
      anonymized: true,
      ...(alternateName ? { fairnessTestAlternateName: alternateName } : {}),
    },
    resultSummary: `Loaded anonymized resume for ${candidateId} (${anonymizedText.length} chars; name/location redacted).`,
    status: 'completed',
    durationMs: readDuration,
    isMockProvider: true,
  });
  emit?.({ type: 'tool', log: readLog });

  const prompt = `JOB: ${job.title}
Required Skills: ${job.requiredSkills.join(', ')}
Preferred Skills: ${job.preferredSkills.join(', ')}
Education: ${job.educationRequirements.join(' | ')}
Experience: ${job.experienceRequirements.join(' | ')}

ANONYMIZED RESUME (${candidateId}):
${anonymizedText}

Return the complete JSON evaluation now using exact verbatim quotes copied from the resume above.`;

  const interaction = await callWithRetry(() =>
    ai.interactions.create({
      model: MODEL_NAME,
      input: prompt,
      system_instruction: SYSTEM_INSTRUCTION,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: EVALUATION_JSON_SCHEMA,
      },
      generation_config: { seed: 42, thinking_level: 'minimal' },
      store: false,
    }),
  );

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error(`Empty response received while scoring ${candidateId}.`);
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new Error(`Invalid JSON returned while scoring ${candidateId}.`);
  }

  const validated = evaluationOutputSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new Error(
      `Invalid evaluation schema for ${candidateId}: ${validated.error.issues
        .slice(0, 2)
        .map((i) => `${i.path.join('.')}: ${i.message}`)
        .join('; ')}`,
    );
  }

  const data = validated.data;
  const normalizedCategories = normalizeEvaluationCategories(data.categories);
  const computedTotal = normalizedCategories.reduce((sum, c) => sum + c.score, 0);

  // Verify every quotation verbatim against the original resume
  const verifiedEvidenceRaw = data.evidence.filter((item) =>
    verifyVerbatimQuote(item.quote, candidateRecord.resumeText),
  );

  if (verifiedEvidenceRaw.length === 0) {
    throw new Error(
      `Evidence verification failed for ${candidateId}: no exact verbatim quotes matched the resume text.`,
    );
  }

  const candidateEvaluation: CandidateEvaluation = {
    candidateId,
    displayNameSnapshot: alternateName?.trim() || candidateRecord.displayName,
    overallScore: computedTotal,
    maxScore: 100,
    categories: normalizedCategories,
    matchingSkills: data.matchingSkills,
    missingRequiredSkills: data.missingRequiredSkills,
    matchingPreferredSkills: data.matchingPreferredSkills,
    relevantExperienceSummary: data.relevantExperienceSummary,
    projectAnalysis: data.projectAnalysis,
    strengths: data.strengths,
    areasRequiringVerification: data.areasRequiringVerification,
    evidence: verifiedEvidenceRaw.map((item, idx) => ({
      id: `ev-${candidateId}-${idx + 1}`,
      category: item.category,
      skillOrCriterion: item.skillOrCriterion,
      quote: item.quote.replace(/^[“"]+|[”"]+$/g, '').trim(),
      explanation: item.explanation,
      verifiedVerbatim: true,
    })),
    overallExplanation: data.overallExplanation,
    consistencyNotes:
      verifiedEvidenceRaw.length < data.evidence.length
        ? `${data.consistencyNotes} (${data.evidence.length - verifiedEvidenceRaw.length} non-verbatim quote(s) filtered out.)`
        : data.consistencyNotes,
    evaluatedAt: new Date().toISOString(),
    runId,
    modelUsed: MODEL_NAME,
    anonymizedEvaluation: true,
  };

  // Mandatory Tool 3: save_score(id, score, evidence)
  toolCalls.push('save_score');
  const saveStart = Date.now();
  if (persistToStore) {
    const saveResult = mockScreeningTools.save_score({
      id: candidateId,
      score: computedTotal,
      evidence: verifiedEvidenceRaw,
      fullEvaluation: candidateEvaluation,
      allowOverwrite: true,
    });
    const saveLog = appendToolLog({
      runId,
      toolName: 'save_score',
      arguments: {
        id: candidateId,
        score: saveResult.overallScore,
        evidenceCount: saveResult.verifiedQuoteCount,
      },
      resultSummary: `Saved ${saveResult.overallScore}/100 for ${candidateId} with ${saveResult.verifiedQuoteCount} verified verbatim quotes.`,
      status: 'completed',
      durationMs: Date.now() - saveStart,
      isMockProvider: true,
    });
    emit?.({ type: 'tool', log: saveLog });
  } else {
    const saveLog = appendToolLog({
      runId,
      toolName: 'save_score',
      arguments: {
        id: candidateId,
        score: computedTotal,
        evidenceCount: verifiedEvidenceRaw.length,
        mode: 'fairness_audit_only',
      },
      resultSummary: `Fairness check score ${computedTotal}/100 recorded for ${candidateId} (primary record unchanged).`,
      status: 'completed',
      durationMs: Date.now() - saveStart,
      isMockProvider: true,
    });
    emit?.({ type: 'tool', log: saveLog });
  }

  return { evaluation: candidateEvaluation, toolCalls };
}

/**
 * Runs a fast bounded-concurrency screening workflow across all target resumes,
 * streaming each candidate's result over SSE the instant it finishes.
 */
export async function runScreeningWorkflow(options: {
  candidateIds?: string[];
  emit: (event: StreamEvent) => void;
  shouldAbort: () => boolean;
}): Promise<void> {
  const { emit, shouldAbort } = options;
  const startedAt = Date.now();
  const allCandidates = getAllCandidates();
  const targetIds =
    options.candidateIds && options.candidateIds.length > 0
      ? options.candidateIds.filter((id) => allCandidates.some((c) => c.id === id))
      : allCandidates.map((c) => c.id);

  const runId = `run-${crypto.randomUUID().slice(0, 8)}`;
  const store = readStore();
  store.lastRunId = runId;
  writeStore(store, false);

  const logActivity = (
    level: AgentActivityLog['level'],
    message: string,
    candidateId?: string,
  ) => {
    const log = appendActivityLog({ level, message, candidateId });
    emit({ type: 'activity', log });
  };

  const setStage = (
    stageId: AgentWorkflowStageId,
    status: AgentStepStatus,
    detail?: string,
  ) => {
    emit({ type: 'stage', stageId, status, detail, updatedAt: new Date().toISOString() });
  };

  let ai: GoogleGenAI;
  try {
    ai = createGeminiClient();
  } catch (err) {
    const msg = normalizeErrorMessage(err);
    setStage('fetch_requirements', 'failed', msg);
    logActivity('error', msg);
    emit({ type: 'run_error', message: msg });
    emit({ type: 'done', runId, completedCount: 0, failedCount: targetIds.length });
    return;
  }

  // Stage 1: Mandatory Tool 2 — get_job_requirements()
  setStage('fetch_requirements', 'running', 'Loading job criteria...');
  const job = executeGetJobRequirementsTool(runId, emit);
  setStage('fetch_requirements', 'completed', `Loaded ${job.title}.`);
  logActivity('info', `Screening ${targetIds.length} resume(s) in parallel for "${job.title}".`);

  // Mark active parallel stages as running
  setStage('read_resumes', 'running', `Reading ${targetIds.length} anonymized resume(s)...`);
  setStage('extract_qualifications', 'running', 'Extracting qualifications...');
  setStage('compare_skills', 'running', 'Comparing against job requirements...');
  setStage('calculate_scores', 'running', 'Scoring on 100-point rubric...');
  setStage('verify_evidence', 'running', 'Checking verbatim quotes...');
  setStage('fairness_checks', 'running', 'Names & locations redacted.');
  setStage('save_evaluations', 'running', 'Saving verified scores...');

  let completedCount = 0;
  let failedCount = 0;
  let nextIndex = 0;

  const worker = async () => {
    while (true) {
      if (shouldAbort()) return;
      const idx = nextIndex;
      nextIndex += 1;
      if (idx >= targetIds.length) return;

      const candidateId = targetIds[idx];
      emit({
        type: 'progress',
        completed: completedCount + failedCount,
        total: targetIds.length,
        currentCandidateId: candidateId,
      });

      try {
        const { evaluation } = await evaluateCandidateWithAgent({
          ai,
          runId,
          candidateId,
          job,
          persistToStore: true,
          emit,
        });

        completedCount += 1;
        emit({ type: 'evaluation', evaluation });
        emit({
          type: 'progress',
          completed: completedCount,
          total: targetIds.length,
          currentCandidateId: candidateId,
        });
        logActivity(
          'success',
          `Scored ${candidateId}: ${evaluation.overallScore}/100 (${evaluation.evidence.length} verified quotes).`,
          candidateId,
        );
      } catch (err) {
        failedCount += 1;
        const msg = normalizeErrorMessage(err);
        logActivity('error', `Failed ${candidateId}: ${msg}`, candidateId);
        emit({ type: 'run_error', message: msg, candidateId });
      }
    }
  };

  const workerCount = Math.min(MAX_CONCURRENCY, targetIds.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1);
  const stageOutcome: AgentStepStatus =
    completedCount === 0 && failedCount > 0 ? 'failed' : failedCount > 0 ? 'failed' : 'completed';

  setStage('read_resumes', completedCount > 0 ? 'completed' : 'failed');
  setStage('extract_qualifications', completedCount > 0 ? 'completed' : 'failed');
  setStage('compare_skills', completedCount > 0 ? 'completed' : 'failed');
  setStage('calculate_scores', completedCount > 0 ? 'completed' : 'failed');
  setStage('verify_evidence', completedCount > 0 ? 'completed' : 'failed');
  setStage('fairness_checks', completedCount > 0 ? 'completed' : 'failed');
  setStage('save_evaluations', stageOutcome, `Saved ${completedCount}/${targetIds.length} in ${elapsedSec}s.`);

  // Ensure latest logs & scores are durably flushed to disk
  writeStore(readStore(), true);

  logActivity(
    failedCount > 0 ? 'warning' : 'success',
    `Completed in ${elapsedSec}s — ${completedCount} saved, ${failedCount} failed.`,
  );

  emit({ type: 'done', runId, completedCount, failedCount });
}

/**
 * Fast Name-Invariance Fairness Test (single Gemini call + minimal thinking).
 */
export async function runFairnessNameTest(params: {
  candidateId: string;
  alternateName: string;
}): Promise<FairnessTestResult> {
  const { candidateId, alternateName } = params;
  const candidate = mockScreeningTools.read_resume(candidateId);
  if (!candidate) {
    throw new Error(`Candidate ${candidateId} not found.`);
  }

  const store = readStore();
  const originalEval = store.evaluations[candidateId];
  if (!originalEval) {
    throw new Error(
      `Candidate ${candidateId} has not been screened yet. Screen the resume first.`,
    );
  }

  const runId = `fair-${crypto.randomUUID().slice(0, 8)}`;
  const ai = createGeminiClient();
  const job = executeGetJobRequirementsTool(runId);

  const { evaluation: reRunEval, toolCalls } = await evaluateCandidateWithAgent({
    ai,
    runId,
    candidateId,
    job,
    alternateName: alternateName.trim(),
    persistToStore: false,
  });

  const scoreDifference = Math.abs(reRunEval.overallScore - originalEval.overallScore);
  const tolerance = 1;
  const passed = scoreDifference <= tolerance;

  const result: FairnessTestResult = {
    id: runId,
    candidateId,
    originalName: candidate.displayName,
    alternateName: alternateName.trim(),
    originalScore: originalEval.overallScore,
    newScore: reRunEval.overallScore,
    scoreDifference,
    tolerance,
    result: passed ? 'PASS' : 'FAIL',
    testedAt: new Date().toISOString(),
    notes: passed
      ? `Score stayed invariant within ±${tolerance} point (${originalEval.overallScore} → ${reRunEval.overallScore}, Δ=${scoreDifference}). Anonymization shielded candidate identity.`
      : `Score shifted by ${scoreDifference} points (${originalEval.overallScore} → ${reRunEval.overallScore}), exceeding ±${tolerance} point tolerance.`,
    anonymizerVerified: true,
    toolCallsExecuted: ['get_job_requirements', ...toolCalls],
    originalCategories: originalEval.categories,
    newCategories: reRunEval.categories,
  };

  saveFairnessTestResult(result);
  appendActivityLog({
    level: passed ? 'success' : 'warning',
    message: `Fairness test ${result.result} for ${candidateId} (${candidate.displayName} → ${alternateName.trim()}): ${result.originalScore} vs ${result.newScore} (Δ=${scoreDifference}).`,
    candidateId,
  });
  writeStore(readStore(), true);

  return result;
}
