import { useState } from 'react';
import { Check, Pencil, RotateCcw, Save, X } from 'lucide-react';
import type { JobRequirements } from '../types.ts';

interface JobDescriptionViewProps {
  job: JobRequirements;
  onSaveJob: (updated: {
    title: string;
    department: string;
    location: string;
    experienceLevel: string;
    summary: string;
    requiredSkills: string[];
    preferredSkills: string[];
    educationRequirements: string[];
    experienceRequirements: string[];
  }) => Promise<boolean>;
  onResetJob: () => Promise<void>;
}

const RUBRIC_COLORS: Record<string, string> = {
  technicalSkills: 'bg-blue-600',
  relevantExperience: 'bg-emerald-600',
  education: 'bg-slate-700 dark:bg-slate-400',
  projects: 'bg-indigo-600',
  certifications: 'bg-amber-600',
};

function splitCsv(raw: string): string[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function splitLines(raw: string): string[] {
  return raw
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function JobDescriptionView({
  job,
  onSaveJob,
  onResetJob,
}: JobDescriptionViewProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState(job.title);
  const [department, setDepartment] = useState(job.department);
  const [location, setLocation] = useState(job.location);
  const [experienceLevel, setExperienceLevel] = useState(job.experienceLevel);
  const [summary, setSummary] = useState(job.summary);
  const [requiredCsv, setRequiredCsv] = useState(job.requiredSkills.join(', '));
  const [preferredCsv, setPreferredCsv] = useState(job.preferredSkills.join(', '));
  const [educationLines, setEducationLines] = useState(job.educationRequirements.join('\n'));
  const [experienceLines, setExperienceLines] = useState(job.experienceRequirements.join('\n'));
  const [error, setError] = useState<string | null>(null);

  const totalPoints = job.scoringRubric.reduce((sum, r) => sum + r.maxPoints, 0);

  const beginEdit = () => {
    setTitle(job.title);
    setDepartment(job.department);
    setLocation(job.location);
    setExperienceLevel(job.experienceLevel);
    setSummary(job.summary);
    setRequiredCsv(job.requiredSkills.join(', '));
    setPreferredCsv(job.preferredSkills.join(', '));
    setEducationLines(job.educationRequirements.join('\n'));
    setExperienceLines(job.experienceRequirements.join('\n'));
    setError(null);
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const reqSkills = splitCsv(requiredCsv);
    if (!title.trim() || !summary.trim() || reqSkills.length === 0) {
      setError('Enter a job title, summary, and at least one required skill (comma-separated).');
      return;
    }
    setSaving(true);
    const ok = await onSaveJob({
      title: title.trim(),
      department: department.trim(),
      location: location.trim(),
      experienceLevel: experienceLevel.trim(),
      summary: summary.trim(),
      requiredSkills: reqSkills,
      preferredSkills: splitCsv(preferredCsv),
      educationRequirements: splitLines(educationLines),
      experienceRequirements: splitLines(experienceLines),
    });
    setSaving(false);
    if (ok) setEditing(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Step 1 of 3 · {job.isFictionalDemo ? 'Sample Demo Role' : 'Custom Live Role'}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
            {job.title}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            {job.department} · {job.location} · {job.experienceLevel}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {!job.isFictionalDemo && !editing && (
            <button
              type="button"
              onClick={() => void onResetJob()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111419] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore Sample Role
            </button>
          )}
          {!editing && (
            <button
              type="button"
              onClick={beginEdit}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer whitespace-nowrap"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Job Requirements
            </button>
          )}
        </div>
      </div>

      {editing ? (
        <form
          onSubmit={(e) => void handleSave(e)}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] p-6 space-y-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Job Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1014] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Experience Level
              </label>
              <input
                type="text"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1014] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Department
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1014] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1014] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Role Summary
            </label>
            <textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1014] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Required Skills (comma-separated)
              </label>
              <textarea
                value={requiredCsv}
                onChange={(e) => setRequiredCsv(e.target.value)}
                rows={3}
                placeholder="Python, SQL, React, Docker..."
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1014] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Preferred Skills (comma-separated)
              </label>
              <textarea
                value={preferredCsv}
                onChange={(e) => setPreferredCsv(e.target.value)}
                rows={3}
                placeholder="FastAPI, AWS, CI/CD..."
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1014] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Education Requirements (one per line)
              </label>
              <textarea
                value={educationLines}
                onChange={(e) => setEducationLines(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1014] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Experience Requirements (one per line)
              </label>
              <textarea
                value={experienceLines}
                onChange={(e) => setExperienceLines(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1014] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>
          </div>

          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : 'Save Job Requirements'}
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] p-6 space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                What We Are Hiring For
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                {job.summary}
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Key Responsibilities
              </h2>
              <ul className="mt-3 space-y-2">
                {job.responsibilities.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed"
                  >
                    <Check className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] p-6 space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Required Skills
              </h2>
              <p className="text-sm text-slate-700 dark:text-slate-300 mt-2 leading-relaxed">
                {job.requiredSkills.join(' · ')}
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Preferred Skills
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                {job.preferredSkills.join(' · ') || 'None specified'}
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Education
              </h2>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed list-disc pl-4">
                {job.educationRequirements.map((req) => (
                  <li key={req}>{req}</li>
                ))}
              </ul>
            </div>
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Experience
              </h2>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed list-disc pl-4">
                {job.experienceRequirements.map((req) => (
                  <li key={req}>{req}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* 100-Point Scoring Rubric */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111419] p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              How Candidates Are Scored
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Same 100-point rubric applied fairly to every resume. Personal details (name, age, gender, location) are ignored.
            </p>
          </div>
          <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {totalPoints} pts
          </span>
        </div>

        <div className="mt-4 h-2.5 w-full rounded-md overflow-hidden flex gap-0.5">
          {job.scoringRubric.map((r) => (
            <div
              key={r.key}
              className={`${RUBRIC_COLORS[r.key] ?? 'bg-slate-500'} h-full`}
              style={{ width: `${(r.maxPoints / totalPoints) * 100}%` }}
              title={`${r.label}: ${r.maxPoints} points`}
            />
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {job.scoringRubric.map((r) => (
            <div key={r.key} className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {r.maxPoints} pts
              </p>
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                {r.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
