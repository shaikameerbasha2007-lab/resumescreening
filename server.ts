import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { TOOL_PROVIDER_INFO } from './server/data.ts';
import {
  extractResumeTextFromPdf,
  isApiKeyConfigured,
  MODEL_NAME,
  runFairnessNameTest,
  runScreeningWorkflow,
} from './server/agent.ts';
import {
  addCustomCandidate,
  getAllCandidates,
  getJobRequirements,
  isKnownCandidateId,
  mockScreeningTools,
  readStore,
  removeCandidateById,
  resetEvaluationsStore,
  resetJobRequirements,
  restoreDemoCandidates,
  saveCustomJobRequirements,
} from './server/tools.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Track active screening runs for pause/abort support
const activeRuns = new Map<string, { aborted: boolean }>();

const app = express();
app.use(express.json({ limit: '8mb' }));

app.get('/api/bootstrap', (_req, res) => {
  res.json({
    job: getJobRequirements(),
    candidates: getAllCandidates(),
    store: readStore(),
    toolProviderInfo: TOOL_PROVIDER_INFO,
    modelName: MODEL_NAME,
    apiKeyConfigured: isApiKeyConfigured(),
  });
});

app.get('/api/tools/job-requirements', (_req, res) => {
  const job = mockScreeningTools.get_job_requirements();
  res.json({
    tool: 'get_job_requirements',
    isMockProvider: true,
    data: job,
  });
});

const updateJobBodySchema = z.object({
  title: z.string().trim().min(2).max(120),
  department: z.string().trim().max(100).optional(),
  location: z.string().trim().max(100).optional(),
  employmentType: z.string().trim().max(60).optional(),
  experienceLevel: z.string().trim().max(120).optional(),
  summary: z.string().trim().min(10).max(2000),
  requiredSkills: z.array(z.string().trim().min(1)).min(1).max(30),
  preferredSkills: z.array(z.string().trim().min(1)).max(30).default([]),
  educationRequirements: z.array(z.string().trim().min(1)).max(15).default([]),
  experienceRequirements: z.array(z.string().trim().min(1)).max(15).default([]),
  responsibilities: z.array(z.string().trim().min(1)).max(20).optional(),
});

app.put('/api/job', (req, res) => {
  const parsed = updateJobBodySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      error: 'Please fill in a job title, summary, and at least one required skill.',
    });
    return;
  }
  const job = saveCustomJobRequirements(parsed.data);
  res.json({ job });
});

app.post('/api/job/reset', (_req, res) => {
  const job = resetJobRequirements();
  res.json({ job });
});

app.get('/api/tools/resume/:id', (req, res) => {
  const id = String(req.params.id || '').trim();
  if (!isKnownCandidateId(id)) {
    res.status(404).json({ error: `Unknown candidate ID: ${id}` });
    return;
  }
  const resume = mockScreeningTools.read_resume(id);
  if (!resume) {
    res.status(404).json({ error: `Resume not found for ID: ${id}` });
    return;
  }
  res.json({
    tool: 'read_resume',
    isMockProvider: true,
    data: resume,
  });
});

const addCandidateBodySchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  targetHeadline: z.string().trim().max(120).optional(),
  location: z.string().trim().max(100).optional(),
  resumeText: z.string().trim().min(30).max(60000),
});

app.post('/api/candidates', (req, res) => {
  const parsed = addCandidateBodySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      error: 'Please enter a candidate name and paste or upload at least 30 characters of resume text.',
    });
    return;
  }
  const candidate = addCustomCandidate(parsed.data);
  res.status(201).json({ candidate, candidates: getAllCandidates() });
});

const extractPdfBodySchema = z.object({
  base64Data: z.string().min(20).max(7_000_000),
  fileName: z.string().trim().max(180).optional(),
});

app.post('/api/candidates/extract-pdf', async (req, res) => {
  const parsed = extractPdfBodySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid PDF file payload (max 5 MB).' });
    return;
  }

  // Strip optional data URL prefix and validate real PDF header bytes ("%PDF-")
  const cleaned = parsed.data.base64Data.replace(/^data:application\/pdf;base64,/i, '').trim();
  const header = Buffer.from(cleaned.slice(0, 16), 'base64').toString('ascii');
  if (!header.startsWith('%PDF-')) {
    res.status(400).json({ error: 'Uploaded file does not appear to be a valid PDF document.' });
    return;
  }

  try {
    const text = await extractResumeTextFromPdf(cleaned);
    res.json({ text });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to read text from this PDF resume.';
    res.status(500).json({ error: message });
  }
});

app.delete('/api/candidates/:id', (req, res) => {
  const id = String(req.params.id || '').trim();
  if (!/^CAND-\d{3,}$/.test(id)) {
    res.status(400).json({ error: 'Invalid candidate ID.' });
    return;
  }
  const result = removeCandidateById(id);
  if (!result.removed) {
    res.status(404).json({ error: `Candidate ${id} not found.` });
    return;
  }
  res.json({ removed: true, candidates: result.remaining, store: readStore() });
});

app.post('/api/candidates/restore-demo', (_req, res) => {
  const candidates = restoreDemoCandidates();
  res.json({ candidates, store: readStore() });
});

const runScreeningBodySchema = z.object({
  candidateIds: z.array(z.string()).max(50).optional(),
  sessionId: z.string().min(1).max(64).optional(),
});

app.post('/api/agent/run', async (req, res) => {
  const parsed = runScreeningBodySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid screening request payload.' });
    return;
  }

  const candidateIds = parsed.data.candidateIds?.filter((id) => isKnownCandidateId(id));
  if (parsed.data.candidateIds && (!candidateIds || candidateIds.length === 0)) {
    res.status(400).json({ error: 'No valid candidate IDs provided.' });
    return;
  }

  const sessionId = parsed.data.sessionId || `sess-${Date.now()}`;
  const runState = { aborted: false };
  activeRuns.set(sessionId, runState);

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  let clientClosed = false;
  res.on('close', () => {
    if (!res.writableEnded) {
      clientClosed = true;
      runState.aborted = true;
    }
  });

  const emit = (event: unknown) => {
    if (clientClosed || res.writableEnded) return;
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  try {
    emit({ type: 'session', sessionId });
    await runScreeningWorkflow({
      candidateIds,
      emit,
      shouldAbort: () => clientClosed || runState.aborted,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected agent error.';
    emit({ type: 'run_error', message });
  } finally {
    activeRuns.delete(sessionId);
    if (!res.writableEnded) {
      res.end();
    }
  }
});

const pauseBodySchema = z.object({
  sessionId: z.string().min(1).max(64),
});

app.post('/api/agent/pause', (req, res) => {
  const parsed = pauseBodySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: 'Missing sessionId.' });
    return;
  }
  const run = activeRuns.get(parsed.data.sessionId);
  if (run) {
    run.aborted = true;
  }
  res.json({ ok: true, paused: Boolean(run) });
});

const fairnessBodySchema = z.object({
  candidateId: z.string().min(1).max(32),
  alternateName: z.string().trim().min(2).max(60),
});

app.post('/api/fairness/test', async (req, res) => {
  const parsed = fairnessBodySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid candidate ID and alternate name (2–60 characters).' });
    return;
  }

  if (!isKnownCandidateId(parsed.data.candidateId)) {
    res.status(404).json({ error: 'Candidate ID not found.' });
    return;
  }

  try {
    const result = await runFairnessNameTest({
      candidateId: parsed.data.candidateId,
      alternateName: parsed.data.alternateName,
    });
    res.json({ result });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Fairness test failed.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/store/reset', (_req, res) => {
  const store = resetEvaluationsStore();
  res.json({ store });
});

async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HireLens AI server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start HireLens AI server:', err);
  process.exit(1);
});
