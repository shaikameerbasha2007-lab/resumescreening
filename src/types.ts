export type ScoringCategoryKey =
  | 'technicalSkills'
  | 'relevantExperience'
  | 'education'
  | 'projects'
  | 'certifications';

export interface ScoringCriterion {
  key: ScoringCategoryKey;
  label: string;
  maxPoints: number;
  description: string;
}

export interface JobRequirements {
  id: string;
  title: string;
  department: string;
  location: string;
  employmentType: string;
  experienceLevel: string;
  summary: string;
  responsibilities: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  educationRequirements: string[];
  experienceRequirements: string[];
  certificationPreferences: string[];
  scoringRubric: ScoringCriterion[];
  isFictionalDemo: boolean;
}

export interface CandidateResume {
  id: string; // Anonymous ID e.g. CAND-001
  label: string; // e.g. Candidate A
  displayName: string; // Fictional name for UI display & fairness testing
  targetHeadline: string;
  location: string;
  resumeText: string; // Complete resume text with realistic sections & quotable bullets
  profileSummary: string;
  isFictionalDemo: boolean;
}

export interface EvidenceItem {
  id: string;
  category: ScoringCategoryKey;
  skillOrCriterion: string;
  quote: string;
  explanation: string;
  verifiedVerbatim: boolean;
}

export interface CategoryScore {
  category: ScoringCategoryKey;
  label: string;
  score: number;
  maxPoints: number;
  rationale: string;
}

export interface ProjectAnalysisItem {
  name: string;
  technologies: string[];
  relevance: 'High' | 'Medium' | 'Low';
  summary: string;
}

export interface CandidateEvaluation {
  candidateId: string;
  displayNameSnapshot: string;
  overallScore: number;
  maxScore: 100;
  categories: CategoryScore[];
  matchingSkills: string[];
  missingRequiredSkills: string[];
  matchingPreferredSkills: string[];
  relevantExperienceSummary: string;
  projectAnalysis: ProjectAnalysisItem[];
  strengths: string[];
  areasRequiringVerification: string[];
  evidence: EvidenceItem[];
  overallExplanation: string;
  consistencyNotes: string;
  evaluatedAt: string;
  runId: string;
  modelUsed: string;
  anonymizedEvaluation: boolean;
}

export type ToolName = 'get_job_requirements' | 'read_resume' | 'save_score';

export interface ToolExecutionLog {
  id: string;
  runId: string;
  toolName: ToolName;
  arguments: Record<string, unknown>;
  resultSummary: string;
  status: 'completed' | 'failed';
  durationMs: number;
  timestamp: string;
  isMockProvider: boolean;
  error?: string;
}

export type AgentStepStatus = 'pending' | 'running' | 'completed' | 'failed';

export type AgentWorkflowStageId =
  | 'fetch_requirements'
  | 'read_resumes'
  | 'extract_qualifications'
  | 'compare_skills'
  | 'calculate_scores'
  | 'verify_evidence'
  | 'fairness_checks'
  | 'save_evaluations';

export interface AgentWorkflowStage {
  id: AgentWorkflowStageId;
  title: string;
  description: string;
  status: AgentStepStatus;
  detail?: string;
  updatedAt?: string;
}

export interface AgentActivityLog {
  id: string;
  timestamp: string;
  level: 'info' | 'success' | 'warning' | 'error';
  message: string;
  candidateId?: string;
}

export interface FairnessTestResult {
  id: string;
  candidateId: string;
  originalName: string;
  alternateName: string;
  originalScore: number;
  newScore: number;
  scoreDifference: number;
  tolerance: number;
  result: 'PASS' | 'FAIL';
  testedAt: string;
  notes: string;
  anonymizerVerified: boolean;
  toolCallsExecuted: ToolName[];
  originalCategories: CategoryScore[];
  newCategories: CategoryScore[];
}

export interface PersistedStore {
  evaluations: Record<string, CandidateEvaluation>;
  toolLogs: ToolExecutionLog[];
  activityLogs: AgentActivityLog[];
  fairnessTests: FairnessTestResult[];
  customCandidates: CandidateResume[];
  hiddenCandidateIds: string[];
  customJob: JobRequirements | null;
  lastRunId: string | null;
  lastUpdatedAt: string | null;
}

export type AppPage =
  | 'dashboard'
  | 'job'
  | 'comparison'
  | 'detail'
  | 'agent'
  | 'fairness'
  | 'reports';

export interface AppBootstrapPayload {
  job: JobRequirements;
  candidates: CandidateResume[];
  store: PersistedStore;
  toolProviderInfo: {
    mode: 'mock_demonstration';
    label: string;
    description: string;
    tools: ToolName[];
  };
  modelName: string;
  apiKeyConfigured: boolean;
}
