import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, FileUp, Plus, Trash2 } from 'lucide-react';
import {
  api,
  ApiError,
  DEMO_MODE,
  isDemoSession,
  markDemoProfileComplete,
  readCachedResume,
  setCachedResume,
} from '@/lib/api';
import { DEMO_RESUME } from '@/lib/demoData';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/lib/auth';
import type {
  AtsVaultPayload,
  MasterResumeJson,
  PreferencesPayload,
} from '@shared/types/api';

const BLANK_PREFERENCES: PreferencesPayload = {
  targetRoles: [],
  locations: [],
  remoteOnly: false,
  minSalary: 0,
  noticePeriodDays: 30,
};

const BLANK_VAULT: AtsVaultPayload = {
  workAuthorization: '',
  requiresSponsorship: false,
  linkedinUrl: '',
  githubUrl: '',
  portfolioUrl: '',
  eeoGender: 'Decline to self-identify',
  eeoEthnicity: 'Decline to self-identify',
  eeoVeteranStatus: 'I am not a protected veteran',
  eeoDisabilityStatus: 'I do not want to answer',
};

function blankResume(fullName = '', email = ''): MasterResumeJson {
  return {
    name: fullName,
    email,
    phone: '',
    summary: '',
    experience: [],
    projects: [],
    skills: [],
    education: [],
  };
}

/** What the resume filled in, so the person knows what to check. */
interface AutofillReport {
  fileName: string;
  sample: boolean;
  filled: string[];
}

function describeAutofill(resume: MasterResumeJson): string[] {
  const filled: string[] = [];
  if (resume.name) filled.push('your name');
  if (resume.email) filled.push('email');
  if (resume.phone) filled.push('phone');
  if (resume.summary) filled.push('summary');
  if (resume.experience.length)
    filled.push(`${resume.experience.length} ${resume.experience.length === 1 ? 'job' : 'jobs'}`);
  if (resume.projects.length)
    filled.push(`${resume.projects.length} ${resume.projects.length === 1 ? 'project' : 'projects'}`);
  if (resume.skills.length) filled.push(`${resume.skills.length} skills`);
  if (resume.education.length) filled.push('education');
  return filled;
}

function rolesFromResume(resume: MasterResumeJson): string[] {
  return Array.from(new Set(resume.experience.map((e) => e.title.trim()).filter(Boolean))).slice(0, 3);
}

const STEPS = [
  { id: 1, title: 'Add your resume' },
  { id: 2, title: 'Review your skills' },
  { id: 3, title: 'Choose your next role' },
  { id: 4, title: 'Application details' },
] as const;

export function OnboardingPage() {
  const { user, isLoading: isAuthLoading, refreshUser } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [dragOver, setDragOver] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [autofill, setAutofill] = useState<AutofillReport | null>(null);
  const [resume, setResume] = useState<MasterResumeJson>(
    () => readCachedResume() ?? blankResume(user?.fullName, user?.email)
  );
  const [prefs, setPrefs] = useState<PreferencesPayload>(BLANK_PREFERENCES);
  const [rolesText, setRolesText] = useState('');
  const [locationsText, setLocationsText] = useState('');
  const [vault, setVault] = useState<AtsVaultPayload>(BLANK_VAULT);
  const [skillInput, setSkillInput] = useState('');

  // A returning person editing their profile starts from what they saved.
  const { data: savedPrefs } = useQuery({
    queryKey: [...queryKeys.preferences, 'saved'],
    queryFn: () => api.getSavedPreferences(),
  });
  const { data: savedVault } = useQuery({
    queryKey: [...queryKeys.atsVault, 'saved'],
    queryFn: () => api.getSavedAtsVault(),
  });
  const seeded = useRef({ prefs: false, vault: false });
  useEffect(() => {
    if (savedPrefs && !seeded.current.prefs) {
      seeded.current.prefs = true;
      setPrefs(savedPrefs);
      setRolesText(savedPrefs.targetRoles.join(', '));
      setLocationsText(savedPrefs.locations.join(', '));
    }
  }, [savedPrefs]);
  useEffect(() => {
    if (savedVault && !seeded.current.vault) {
      seeded.current.vault = true;
      setVault(savedVault);
    }
  }, [savedVault]);

  const applyParsedResume = (parsed: MasterResumeJson, fileName: string, sample: boolean) => {
    setResume(parsed);
    setCachedResume(parsed);
    setAutofill({ fileName, sample, filled: describeAutofill(parsed) });
    if (!rolesText.trim()) setRolesText(rolesFromResume(parsed).join(', '));
    setUploadStatus(null);
    setStep(2);
  };

  const uploadMutation = useMutation({
    mutationFn: (file: File) => api.uploadResume(file),
    onSuccess: (parsed, file) => {
      applyParsedResume(parsed, file.name, false);
      void queryClient.invalidateQueries({ queryKey: queryKeys.authMe });
    },
    onError: (err, file) => {
      const offline = !(err instanceof ApiError) || isDemoSession();
      if (DEMO_MODE && offline) {
        // Preview without the server: show the flow with a sample resume under the person's own name.
        applyParsedResume(
          { ...DEMO_RESUME, name: user?.fullName || DEMO_RESUME.name, email: user?.email || DEMO_RESUME.email },
          file.name,
          true
        );
        return;
      }
      setUploadStatus(null);
      setUploadError(
        err instanceof ApiError && err.status === 400
          ? 'We could not read that file. Try a PDF or DOCX exported from your editor.'
          : 'The upload did not go through. Check your connection and try again.'
      );
    },
  });

  const finishOnboarding = async () => {
    if (isDemoSession()) markDemoProfileComplete();
    await refreshUser();
    navigate('/dashboard', { replace: true });
  };

  const prefsMutation = useMutation({
    mutationFn: (payload: PreferencesPayload) => api.savePreferences(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.preferences });
      setStep(4);
    },
    onError: () => setStep(4),
  });

  const vaultMutation = useMutation({
    mutationFn: (payload: AtsVaultPayload) => api.saveAtsVault(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.atsVault });
      void finishOnboarding();
    },
    onError: () => void finishOnboarding(),
  });

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    setUploadStatus(`Reading ${file.name}. This takes a few seconds.`);
    uploadMutation.mutate(file);
  };

  const handleSavePrefs = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: PreferencesPayload = {
      ...prefs,
      targetRoles: rolesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      locations: locationsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };
    setPrefs(payload);
    prefsMutation.mutate(payload);
  };

  const handleSaveVault = (e: React.FormEvent) => {
    e.preventDefault();
    vaultMutation.mutate(vault);
  };

  if (isAuthLoading) {
    return <div className="container-page py-16 text-sm text-[var(--color-muted)]">Loading your account…</div>;
  }

  if (!user) {
    return <Navigate to="/auth?mode=signup" replace />;
  }

  return (
    <div className="onboarding container-page py-10 max-w-4xl">
      <div className="mb-8">
        <h1 className="app-title">Build your job match profile</h1>
        <p className="mt-1.5 text-sm text-[var(--color-muted)]">
          Add your experience, skills and job preferences. We use these details to find roles that fit you.
        </p>

        <ol className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-2">
          {STEPS.map((s) => {
            const active = step === s.id;
            const done = step > s.id;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setStep(s.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-[8px] border text-xs font-medium transition-colors cursor-pointer flex items-center gap-2 ${
                    active
                      ? 'bg-[var(--color-cotton)] border-[var(--color-ink)] text-[var(--color-ink)] shadow-[var(--shadow-card)]'
                      : done
                        ? 'bg-[var(--color-paper-2)] border-[var(--color-rule-2)] text-[var(--color-ink-2)]'
                        : 'bg-transparent border-[var(--color-rule)] text-[var(--color-muted)]'
                  }`}
                >
                  <span className="fig inline-flex h-5 w-5 items-center justify-center rounded-[4px] border border-current text-[11px]">
                    {done ? <Check className="h-3 w-3" strokeWidth={2} /> : s.id}
                  </span>
                  <span className="truncate">{s.title}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {step === 1 && (
        <div className="stock-card p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-[var(--color-ink)]">Start with your resume</h2>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            Upload a PDF or DOCX so we can understand your experience and skills. You can review everything before saving your profile.
          </p>

          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              handleFile(e.dataTransfer.files[0]);
            }}
            className={`mt-6 flex flex-col items-center justify-center rounded-[8px] border-2 border-dashed p-10 text-center cursor-pointer transition-colors ${
              dragOver
                ? 'border-[var(--color-focus)] bg-[var(--color-paper)]'
                : 'border-[var(--color-rule-2)] bg-[var(--color-paper)]/50 hover:border-[var(--color-muted)]'
            }`}
          >
            <FileUp className="h-8 w-8 text-[var(--color-muted)]" strokeWidth={1.5} />
            <span className="mt-3 text-sm font-medium text-[var(--color-ink)]">
              Drop PDF or DOCX here, or click to browse
            </span>
            <span className="mt-1 text-xs text-[var(--color-muted)]">
              Max 10 MB. We’ll organise your experience, projects and skills for you to review
            </span>
            <input
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="sr-only"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
          </label>

          <p className="upload-status" role="status" aria-live="polite">
            {uploadStatus}
          </p>
          {uploadError && (
            <p role="alert" className="flow-error">
              {uploadError}
            </p>
          )}

          <div className="mt-6 flex flex-wrap justify-end gap-3">
            {resume.experience.length > 0 && (
              <button type="button" onClick={() => setStep(2)} className="btn-line">
                Keep my current resume
              </button>
            )}
            {DEMO_MODE && (
              <button
                type="button"
                onClick={() =>
                  applyParsedResume(
                    { ...DEMO_RESUME, name: user?.fullName || DEMO_RESUME.name, email: user?.email || DEMO_RESUME.email },
                    'sample resume',
                    true
                  )
                }
                className="btn-line"
              >
                Try with a sample resume
              </button>
            )}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6">
          {autofill && (
            <div className="autofill-note sheet" role="status">
              <span className="coral-stamp">Filled in</span>
              <p>
                {autofill.sample
                  ? 'The server is offline, so we filled this from a sample resume with your name. '
                  : `From ${autofill.fileName} we filled ${autofill.filled.join(', ') || 'nothing we could read'}. `}
                Check each field below and fix anything we got wrong.
              </p>
            </div>
          )}
          <div className="stock-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-[var(--color-ink)]">
                Review your experience and skills
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="resume-name" className="block text-xs font-medium text-[var(--color-muted)] mb-1">
                  Full name
                </label>
                <input
                  id="resume-name"
                  className="field-input"
                  value={resume.name}
                  onChange={(e) => setResume({ ...resume, name: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="resume-email" className="block text-xs font-medium text-[var(--color-muted)] mb-1">
                  Email
                </label>
                <input
                  id="resume-email"
                  className="field-input"
                  value={resume.email}
                  onChange={(e) => setResume({ ...resume, email: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="resume-phone" className="block text-xs font-medium text-[var(--color-muted)] mb-1">
                  Phone
                </label>
                <input
                  id="resume-phone"
                  className="field-input"
                  value={resume.phone}
                  onChange={(e) => setResume({ ...resume, phone: e.target.value })}
                />
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="resume-summary" className="block text-xs font-medium text-[var(--color-muted)] mb-1">
                Summary
              </label>
              <textarea
                id="resume-summary"
                rows={3}
                className="field-input resize-y"
                value={resume.summary}
                onChange={(e) => setResume({ ...resume, summary: e.target.value })}
              />
            </div>
          </div>

          <div className="stock-card p-6">
            <h3 className="text-base font-semibold text-[var(--color-ink)] mb-4">
              Work experience ({resume.experience.length})
            </h3>
            <div className="space-y-4">
              {resume.experience.map((exp, idx) => (
                <div
                  key={`${exp.company}-${idx}`}
                  className="p-4 rounded-[6px] border border-[var(--color-rule)] bg-[var(--color-paper)]/50 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <input
                      aria-label="Company"
                      className="field-input"
                      value={exp.company}
                      onChange={(e) => {
                        const next = [...resume.experience];
                        next[idx] = { ...exp, company: e.target.value };
                        setResume({ ...resume, experience: next });
                      }}
                    />
                    <input
                      aria-label="Title"
                      className="field-input sm:col-span-2"
                      value={exp.title}
                      onChange={(e) => {
                        const next = [...resume.experience];
                        next[idx] = { ...exp, title: e.target.value };
                        setResume({ ...resume, experience: next });
                      }}
                    />
                    <div className="flex gap-2">
                      <input
                        aria-label="Start date"
                        className="field-input fig text-xs"
                        value={exp.startDate}
                        onChange={(e) => {
                          const next = [...resume.experience];
                          next[idx] = { ...exp, startDate: e.target.value };
                          setResume({ ...resume, experience: next });
                        }}
                      />
                      <input
                        aria-label="End date"
                        className="field-input fig text-xs"
                        value={exp.endDate}
                        onChange={(e) => {
                          const next = [...resume.experience];
                          next[idx] = { ...exp, endDate: e.target.value };
                          setResume({ ...resume, experience: next });
                        }}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    {exp.bullets.map((bullet, bIdx) => (
                      <div key={bIdx} className="flex gap-2">
                        <input
                          aria-label={`Bullet ${bIdx + 1}`}
                          className="field-input text-xs"
                          value={bullet}
                          onChange={(e) => {
                            const nextExp = [...resume.experience];
                            const nextBullets = [...exp.bullets];
                            nextBullets[bIdx] = e.target.value;
                            nextExp[idx] = { ...exp, bullets: nextBullets };
                            setResume({ ...resume, experience: nextExp });
                          }}
                        />
                        <button
                          type="button"
                          aria-label="Remove bullet"
                          onClick={() => {
                            const nextExp = [...resume.experience];
                            nextExp[idx] = {
                              ...exp,
                              bullets: exp.bullets.filter((_, i) => i !== bIdx),
                            };
                            setResume({ ...resume, experience: nextExp });
                          }}
                          className="btn-line px-2.5 min-h-9"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="stock-card p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-base font-semibold text-[var(--color-ink)] mb-3">Skills</h3>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {resume.skills.map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() =>
                      setResume({
                        ...resume,
                        skills: resume.skills.filter((s) => s !== skill),
                      })
                    }
                    className="fig px-2 py-1 text-xs rounded-[4px] border border-[var(--color-rule-2)] bg-[var(--color-paper)] hover:border-[var(--color-error)] cursor-pointer"
                    title="Click to remove"
                  >
                    {skill} ×
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  placeholder="Add skill"
                  className="field-input"
                />
                <button
                  type="button"
                  onClick={() => {
                    const trimmed = skillInput.trim();
                    if (!trimmed || resume.skills.includes(trimmed)) return;
                    setResume({ ...resume, skills: [...resume.skills, trimmed] });
                    setSkillInput('');
                  }}
                  className="btn-line"
                >
                  <Plus className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-base font-semibold text-[var(--color-ink)] mb-3">
                Projects &amp; Education
              </h3>
              <div className="space-y-2 text-xs text-[var(--color-ink-2)]">
                {resume.projects.map((p, i) => (
                  <div key={i} className="p-2.5 rounded-[6px] border border-[var(--color-rule)]">
                    <div className="font-medium text-[var(--color-ink)]">{p.name}</div>
                    <div className="text-[var(--color-muted)]">{p.description}</div>
                  </div>
                ))}
                {resume.education.map((ed, i) => (
                  <div key={i} className="p-2.5 rounded-[6px] border border-[var(--color-rule)]">
                    <div className="font-medium text-[var(--color-ink)]">{ed.institution}</div>
                    <div className="text-[var(--color-muted)]">
                      {ed.degree}, <span className="fig">{ed.graduationYear}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-between">
            <button type="button" onClick={() => setStep(1)} className="btn-line">
              Back
            </button>
            <button
              type="button"
              onClick={() => {
                setCachedResume(resume);
                setStep(3);
              }}
              className="btn-ink"
            >
              Continue to preferences
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <form onSubmit={handleSavePrefs} className="stock-card p-6 sm:p-8 space-y-5">
          <h2 className="text-xl font-semibold text-[var(--color-ink)]">What kind of role are you looking for?</h2>
          <p className="-mt-3 text-sm text-[var(--color-muted)]">Your target roles, location and salary range help us prioritise the most relevant jobs.</p>

          <div>
            <label htmlFor="pref-roles" className="block text-xs font-medium text-[var(--color-ink-2)] mb-1">
              Target roles (comma-separated)
            </label>
            <input
              id="pref-roles"
              className="field-input"
              value={rolesText}
              onChange={(e) => setRolesText(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="pref-locs" className="block text-xs font-medium text-[var(--color-ink-2)] mb-1">
              Preferred locations (comma-separated)
            </label>
            <input
              id="pref-locs"
              className="field-input"
              value={locationsText}
              onChange={(e) => setLocationsText(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pref-salary" className="block text-xs font-medium text-[var(--color-ink-2)] mb-1">
                Minimum annual salary / CTC (₹ INR)
              </label>
              <input
                id="pref-salary"
                type="number"
                min={0}
                className="field-input fig"
                value={prefs.minSalary}
                onChange={(e) =>
                  setPrefs({ ...prefs, minSalary: Number(e.target.value) || 0 })
                }
              />
            </div>
            <div>
              <label htmlFor="pref-notice" className="block text-xs font-medium text-[var(--color-ink-2)] mb-1">
                Notice period (days)
              </label>
              <input
                id="pref-notice"
                type="number"
                min={0}
                className="field-input fig"
                value={prefs.noticePeriodDays}
                onChange={(e) =>
                  setPrefs({ ...prefs, noticePeriodDays: Number(e.target.value) || 0 })
                }
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 text-sm text-[var(--color-ink)] cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.remoteOnly}
              onChange={(e) => setPrefs({ ...prefs, remoteOnly: e.target.checked })}
              className="h-4 w-4 accent-[var(--color-board)]"
            />
            <span>Remote roles only</span>
          </label>

          <div className="flex justify-between pt-2">
            <button type="button" onClick={() => setStep(2)} className="btn-line">
              Back
            </button>
            <button type="submit" disabled={prefsMutation.isPending} className="btn-ink">
              {prefsMutation.isPending ? 'Saving...' : 'Save & continue'}
            </button>
          </div>
        </form>
      )}

      {step === 4 && (
        <form onSubmit={handleSaveVault} className="stock-card p-6 sm:p-8 space-y-5">
          <h2 className="text-xl font-semibold text-[var(--color-ink)]">Application details</h2>
          <p className="text-sm text-[var(--color-muted)]">
            Add profile links and common application answers once. Auto-fill can reuse them when you review a job application.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="vault-auth" className="block text-xs font-medium text-[var(--color-ink-2)] mb-1">
                Work authorization
              </label>
              <input
                id="vault-auth"
                className="field-input"
                value={vault.workAuthorization}
                onChange={(e) => setVault({ ...vault, workAuthorization: e.target.value })}
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2.5 text-sm text-[var(--color-ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={vault.requiresSponsorship}
                  onChange={(e) =>
                    setVault({ ...vault, requiresSponsorship: e.target.checked })
                  }
                  className="h-4 w-4 accent-[var(--color-board)]"
                />
                <span>Requires visa sponsorship</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="vault-li" className="block text-xs font-medium text-[var(--color-ink-2)] mb-1">
                LinkedIn URL
              </label>
              <input
                id="vault-li"
                type="url"
                className="field-input"
                value={vault.linkedinUrl}
                onChange={(e) => setVault({ ...vault, linkedinUrl: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="vault-gh" className="block text-xs font-medium text-[var(--color-ink-2)] mb-1">
                GitHub URL
              </label>
              <input
                id="vault-gh"
                type="url"
                className="field-input"
                value={vault.githubUrl}
                onChange={(e) => setVault({ ...vault, githubUrl: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="vault-web" className="block text-xs font-medium text-[var(--color-ink-2)] mb-1">
                Portfolio URL
              </label>
              <input
                id="vault-web"
                type="url"
                className="field-input"
                value={vault.portfolioUrl}
                onChange={(e) => setVault({ ...vault, portfolioUrl: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--color-rule)]">
            <div>
              <label htmlFor="eeo-gender" className="block text-xs font-medium text-[var(--color-ink-2)] mb-1">
                EEO Gender (voluntary)
              </label>
              <select
                id="eeo-gender"
                className="field-input"
                value={vault.eeoGender}
                onChange={(e) => setVault({ ...vault, eeoGender: e.target.value })}
              >
                <option value="Decline to self-identify">Decline to self-identify</option>
                <option value="Man">Man</option>
                <option value="Woman">Woman</option>
                <option value="Non-binary">Non-binary</option>
              </select>
            </div>
            <div>
              <label htmlFor="eeo-eth" className="block text-xs font-medium text-[var(--color-ink-2)] mb-1">
                EEO Ethnicity (voluntary)
              </label>
              <select
                id="eeo-eth"
                className="field-input"
                value={vault.eeoEthnicity}
                onChange={(e) => setVault({ ...vault, eeoEthnicity: e.target.value })}
              >
                <option value="Decline to self-identify">Decline to self-identify</option>
                <option value="Asian">Asian</option>
                <option value="Black or African American">Black or African American</option>
                <option value="Hispanic or Latino">Hispanic or Latino</option>
                <option value="White">White</option>
                <option value="Two or more races">Two or more races</option>
              </select>
            </div>
            <div>
              <label htmlFor="eeo-vet" className="block text-xs font-medium text-[var(--color-ink-2)] mb-1">
                Veteran status (voluntary)
              </label>
              <select
                id="eeo-vet"
                className="field-input"
                value={vault.eeoVeteranStatus}
                onChange={(e) => setVault({ ...vault, eeoVeteranStatus: e.target.value })}
              >
                <option value="I am not a protected veteran">I am not a protected veteran</option>
                <option value="I identify as one or more of the classifications of a protected veteran">
                  Protected veteran
                </option>
                <option value="I do not wish to answer">Decline to self-identify</option>
              </select>
            </div>
            <div>
              <label htmlFor="eeo-dis" className="block text-xs font-medium text-[var(--color-ink-2)] mb-1">
                Disability status (voluntary)
              </label>
              <select
                id="eeo-dis"
                className="field-input"
                value={vault.eeoDisabilityStatus}
                onChange={(e) => setVault({ ...vault, eeoDisabilityStatus: e.target.value })}
              >
                <option value="I do not want to answer">I do not want to answer</option>
                <option value="No, I do not have a disability">No, I do not have a disability</option>
                <option value="Yes, I have a disability">Yes, I have a disability</option>
              </select>
            </div>
          </div>

          <div className="flex justify-between pt-2">
            <button type="button" onClick={() => setStep(3)} className="btn-line">
              Back
            </button>
            <button type="submit" disabled={vaultMutation.isPending} className="btn-ink">
              {vaultMutation.isPending ? 'Saving...' : 'Finish & open dashboard'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
