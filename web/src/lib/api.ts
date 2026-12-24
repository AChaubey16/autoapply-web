import type {
  ApplicationStatus,
  ApplicationSummary,
  AtsVaultPayload,
  AuthResponse,
  AutofillPayload,
  AutoApplyAttempt,
  AutoApplySettings,
  CheckoutResponse,
  JobSummary,
  MasterResumeJson,
  PageResponse,
  PlanType,
  PreferencesPayload,
  ScreeningQuestionAnswer,
  SubscriptionStatus,
  UserProfile,
} from '@shared/types/api';
import {
  DEFAULT_SCREENING_ANSWERS,
  DEMO_APPLICATIONS,
  DEMO_JOBS,
  DEMO_PREFERENCES,
  DEMO_RESUME,
  DEMO_SUBSCRIPTION,
  DEMO_VAULT,
  paginateDemo,
} from './demoData';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

/** Origin of core-api, where the Google / LinkedIn handshake starts. */
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/v\d+\/?$/, '');

/**
 * Demo mode lets the whole flow run in a browser with no backend (local dev,
 * previews). It only takes over when the API cannot be reached at all; a real
 * 401 or 409 from a running backend is always shown to the user.
 */
export const DEMO_MODE =
  import.meta.env.DEV || import.meta.env.VITE_DEMO_MODE === 'true';
const DEMO_TOKEN = 'demo-session';
const DEMO_USER_KEY = 'autoapply_demo_user';

export type SocialProvider = 'google' | 'linkedin';

export function oauthStartUrl(provider: SocialProvider): string {
  return `${API_ORIGIN}/oauth2/authorization/${provider}`;
}

export function isDemoSession(): boolean {
  return getStoredToken() === DEMO_TOKEN;
}

function isNetworkError(err: unknown): boolean {
  return err instanceof TypeError;
}

/**
 * Sample data may stand in for a failed call only for the demo account, or in
 * a dev build when the server cannot be reached at all. A real user never sees
 * sample jobs, and a real 401, 402 or 500 is never dressed up as success.
 */
function canUseDemo(err: unknown): boolean {
  return isDemoSession() || (DEMO_MODE && isNetworkError(err));
}

/** Demo only: status changes the user made, so approve and reject stick. */
const DEMO_ANSWERS_KEY = 'autoapply_demo_answers';
const DEMO_STATUS_KEY = 'autoapply_demo_app_status';
function readDemoStatuses(): Record<string, ApplicationStatus> {
  try {
    const raw = localStorage.getItem(DEMO_STATUS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, ApplicationStatus>) : {};
  } catch {
    return {};
  }
}
function demoApplications(): ApplicationSummary[] {
  const changed = readDemoStatuses();
  return DEMO_APPLICATIONS.map((a) => (changed[a.id] ? { ...a, status: changed[a.id]! } : a));
}

function readDemoUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(DEMO_USER_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

function startDemoSession(email: string, fullName: string): AuthResponse {
  const existing = readDemoUser();
  const user: UserProfile =
    existing && existing.email === email.toLowerCase()
      ? existing
      : {
          id: 'demo-user',
          email: email.toLowerCase(),
          fullName: fullName || email.split('@')[0] || 'You',
          hasMasterResume: false,
        };
  localStorage.setItem(DEMO_USER_KEY, JSON.stringify(user));
  return { token: DEMO_TOKEN, user };
}

/** Demo only: remember that this browser's profile is complete. */
export function markDemoProfileComplete(): void {
  const user = readDemoUser();
  if (user) localStorage.setItem(DEMO_USER_KEY, JSON.stringify({ ...user, hasMasterResume: true }));
}

const JWT_STORAGE_KEY = 'autoapply_jwt';
const RESUME_CACHE_KEY = 'autoapply_master_resume';

export function getStoredToken(): string | null {
  return localStorage.getItem(JWT_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) localStorage.setItem(JWT_STORAGE_KEY, token);
  else localStorage.removeItem(JWT_STORAGE_KEY);
}

export function getCachedResume(): MasterResumeJson {
  return readCachedResume() ?? DEMO_RESUME;
}

/** The resume saved in this browser, or null when there is none yet. */
export function readCachedResume(): MasterResumeJson | null {
  try {
    const raw = localStorage.getItem(RESUME_CACHE_KEY);
    if (raw) return JSON.parse(raw) as MasterResumeJson;
  } catch {
    // ignore malformed local cache
  }
  return null;
}

export function clearCachedResume(): void {
  localStorage.removeItem(RESUME_CACHE_KEY);
  localStorage.removeItem(PREFS_CACHE_KEY);
}

const PREFS_CACHE_KEY = 'autoapply_preferences';

function readCachedPreferences(): PreferencesPayload | null {
  try {
    const raw = localStorage.getItem(PREFS_CACHE_KEY);
    return raw ? (JSON.parse(raw) as PreferencesPayload) : null;
  } catch {
    return null;
  }
}

export function setCachedResume(resume: MasterResumeJson): void {
  localStorage.setItem(RESUME_CACHE_KEY, JSON.stringify(resume));
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type SessionListener = () => void;
const sessionListeners = new Set<SessionListener>();

/** Runs when the server says the signed-in session is no longer valid. */
export function subscribeSessionEnded(listener: SessionListener): () => void {
  sessionListeners.add(listener);
  return () => {
    sessionListeners.delete(listener);
  };
}

/** The server's own sentence for the user, from its JSON error body. */
function serverMessage(text: string): string | null {
  try {
    const message = (JSON.parse(text) as { message?: unknown }).message;
    return typeof message === 'string' && message.trim() ? message : null;
  } catch {
    return null;
  }
}

type QuotaListener = () => void;
const quotaListeners = new Set<QuotaListener>();

export function subscribeQuotaExceeded(listener: QuotaListener): () => void {
  quotaListeners.add(listener);
  return () => {
    quotaListeners.delete(listener);
  };
}

export function triggerQuotaExceeded(): void {
  quotaListeners.forEach((listener) => listener());
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  requireAuth = false
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const token = getStoredToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  } else if (requireAuth) {
    throw new ApiError('Authentication required', 401);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 402) {
    triggerQuotaExceeded();
    throw new ApiError('QUOTA_EXCEEDED', 402);
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    if (text.includes('QUOTA_EXCEEDED')) {
      triggerQuotaExceeded();
    }
    // A wrong password is also a 401, but nobody was signed in yet.
    if (res.status === 401 && token && !path.startsWith('/auth/login')) {
      sessionListeners.forEach((listener) => listener());
    }
    throw new ApiError(serverMessage(text) ?? `Something went wrong (${res.status}). Try again in a minute.`, res.status);
  }

  return (await res.json()) as T;
}

/**
 * What to tell the user when an action failed. Null for a used-up free plan,
 * which already opens the upgrade dialog.
 */
export function actionErrorMessage(err: unknown): string | null {
  if (err instanceof ApiError && err.status === 402) return null;
  if (err instanceof ApiError && err.status === 401) return 'Your session has ended. Sign in again, then retry.';
  if (err instanceof ApiError && err.status === 409) return err.message;
  if (isNetworkError(err)) return 'We could not reach AutoApply. Check your connection and try again.';
  return 'That did not go through. Try again in a minute.';
}

/**
 * The backend calls a sent application SUBMITTED; the web app calls it APPLIED.
 * Translate at the edge so the rest of the app has one name.
 */
function fromServerStatus(app: ApplicationSummary & { tailoredResumeUrl?: string | null }): ApplicationSummary {
  return {
    ...app,
    status: (app.status as string) === 'SUBMITTED' ? 'APPLIED' : app.status,
    resumePdfPath: app.tailoredResumeUrl ?? null,
  };
}
function toServerStatus(status: string): string {
  return status === 'APPLIED' ? 'SUBMITTED' : status;
}

const DEMO_AUTO_APPLY_KEY = 'autoapply_demo_auto_apply';
const DEMO_AUTO_APPLY: AutoApplySettings = {
  enabled: false, minScore: 0.8, dailyLimit: 10, maxDailyLimit: 25,
  appliedToday: 0, remainingToday: 10, needsAttention: 0,
  supportedProviders: ['GREENHOUSE', 'LEVER', 'ASHBY'],
};
function readDemoAutoApply(): AutoApplySettings {
  try {
    const raw = localStorage.getItem(DEMO_AUTO_APPLY_KEY);
    return raw ? { ...DEMO_AUTO_APPLY, ...(JSON.parse(raw) as Partial<AutoApplySettings>) } : DEMO_AUTO_APPLY;
  } catch {
    return DEMO_AUTO_APPLY;
  }
}

export const api = {
  async signup(payload: {
    email: string;
    password: string;
    fullName: string;
  }): Promise<AuthResponse> {
    try {
      return await request<AuthResponse>('/auth/signup', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch (err) {
      if (DEMO_MODE && isNetworkError(err)) return startDemoSession(payload.email, payload.fullName);
      throw err;
    }
  },

  async login(payload: { email: string; password: string }): Promise<AuthResponse> {
    try {
      return await request<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch (err) {
      if (DEMO_MODE && isNetworkError(err)) return startDemoSession(payload.email, '');
      throw err;
    }
  },

  async me(): Promise<UserProfile> {
    if (isDemoSession()) {
      const demoUser = readDemoUser();
      if (demoUser) return demoUser;
      throw new ApiError('Demo session expired', 401);
    }
    return request<UserProfile>('/auth/me', {}, true);
  },

  /** Social sign-in buttons the backend has client ids for. */
  async authProviders(): Promise<{ providers: SocialProvider[]; reachable: boolean }> {
    try {
      const res = await request<{ providers: SocialProvider[] }>('/auth/providers');
      return { providers: res.providers, reachable: true };
    } catch {
      return { providers: [], reachable: false };
    }
  },

  /** The signed-in user's parsed resume: the server copy first, then this browser's. */
  async getMyResume(): Promise<MasterResumeJson | null> {
    if (isDemoSession()) return readCachedResume();
    try {
      const resume = await request<MasterResumeJson>('/resumes/me', {}, true);
      setCachedResume(resume);
      return resume;
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      return readCachedResume();
    }
  },

  async uploadResume(file: File): Promise<MasterResumeJson> {
    const formData = new FormData();
    formData.append('file', file);
    const parsed = await request<MasterResumeJson>(
      '/resumes/upload',
      { method: 'POST', body: formData },
      true
    );
    setCachedResume(parsed);
    return parsed;
  },

  async getPreferences(): Promise<PreferencesPayload> {
    try {
      return await request<PreferencesPayload>('/vault/preferences', {}, true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return DEMO_PREFERENCES;
      throw err;
    }
  },

  /** Preferences this user saved, or null when they have none yet (never sample data). */
  async getSavedPreferences(): Promise<PreferencesPayload | null> {
    if (isDemoSession()) return readCachedPreferences();
    try {
      return await request<PreferencesPayload>('/vault/preferences', {}, true);
    } catch {
      return readCachedPreferences();
    }
  },

  /** Application details this user saved, or null when they have none yet. */
  async getSavedAtsVault(): Promise<AtsVaultPayload | null> {
    if (isDemoSession()) return null;
    try {
      return await request<AtsVaultPayload>('/vault/ats', {}, true);
    } catch {
      return null;
    }
  },

  async savePreferences(payload: PreferencesPayload): Promise<PreferencesPayload> {
    localStorage.setItem(PREFS_CACHE_KEY, JSON.stringify(payload));
    return request<PreferencesPayload>(
      '/vault/preferences',
      { method: 'PUT', body: JSON.stringify(payload) },
      true
    );
  },

  async getAtsVault(): Promise<AtsVaultPayload> {
    try {
      return await request<AtsVaultPayload>('/vault/ats', {}, true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return DEMO_VAULT;
      throw err;
    }
  },

  async saveAtsVault(payload: AtsVaultPayload): Promise<AtsVaultPayload> {
    return request<AtsVaultPayload>(
      '/vault/ats',
      { method: 'PUT', body: JSON.stringify(payload) },
      true
    );
  },

  async listJobs(params: {
    q?: string;
    remote?: boolean;
    ats?: string;
    companySlug?: string;
    page?: number;
    size?: number;
  }): Promise<PageResponse<JobSummary> & { isDemo?: boolean }> {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.remote !== undefined) qs.set('remote', String(params.remote));
    if (params.ats) qs.set('ats', params.ats);
    qs.set('page', String(params.page ?? 0));
    qs.set('size', String(params.size ?? 20));

    const path = params.companySlug
      ? `/jobs/company/${encodeURIComponent(params.companySlug)}?${qs.toString()}`
      : `/jobs?${qs.toString()}`;

    try {
      return await request<PageResponse<JobSummary>>(path);
    } catch (err) {
      if (!canUseDemo(err)) throw err;
      const filtered = DEMO_JOBS.filter((j) => {
        if (params.companySlug && j.companySlug !== params.companySlug) return false;
        if (params.remote !== undefined && j.remote !== params.remote) return false;
        if (params.ats && j.atsProvider.toUpperCase() !== params.ats.toUpperCase()) return false;
        if (params.q) {
          // Same rule as the server: "finance, Mumbai" means finance jobs in Mumbai.
          const comma = params.q.indexOf(',');
          const needle = (comma < 0 ? params.q : params.q.slice(0, comma)).trim().toLowerCase();
          const place = comma < 0 ? '' : params.q.slice(comma + 1).trim().toLowerCase();
          return (
            j.location.toLowerCase().includes(place) &&
            [j.title, j.companySlug, j.department ?? '', j.location].some((t) => t.toLowerCase().includes(needle))
          );
        }
        return true;
      });
      return { ...paginateDemo(filtered, params.page ?? 0, params.size ?? 20), isDemo: true };
    }
  },

  async listApplications(params: {
    status?: string;
    page?: number;
    size?: number;
  }): Promise<PageResponse<ApplicationSummary> & { isDemo?: boolean }> {
    const qs = new URLSearchParams();
    if (params.status && params.status !== 'ALL') qs.set('status', toServerStatus(params.status));
    qs.set('page', String(params.page ?? 0));
    qs.set('size', String(params.size ?? 50));

    try {
      const page = await request<PageResponse<ApplicationSummary>>(
        `/applications?${qs.toString()}`,
        {},
        true
      );
      return { ...page, content: page.content.map(fromServerStatus) };
    } catch (err) {
      if (!canUseDemo(err)) throw err;
      const filtered =
        params.status && params.status !== 'ALL'
          ? demoApplications().filter((a) => a.status === params.status)
          : demoApplications();
      return { ...paginateDemo(filtered, params.page ?? 0, params.size ?? 50), isDemo: true };
    }
  },

  /** Every application, for the tracker: the server sends at most 100 at a time. */
  async listAllApplications(): Promise<{ content: ApplicationSummary[]; isDemo?: boolean }> {
    const content: ApplicationSummary[] = [];
    // shortcut: stops at 2,000 so the tracker stays usable; page the table itself past that.
    for (let page = 0; page < 20; page++) {
      const res = await api.listApplications({ status: 'ALL', page, size: 100 });
      content.push(...res.content);
      if (res.last || res.isDemo) return { content, isDemo: res.isDemo };
    }
    return { content };
  },

  async getApplicationDetail(id: string): Promise<ApplicationSummary | null> {
    try {
      return fromServerStatus(
        await request<ApplicationSummary>(`/applications/${encodeURIComponent(id)}`, {}, true)
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      if (!canUseDemo(err)) throw err;
      const demo = demoApplications().find((a) => a.id === id);
      if (!demo) return null;
      const saved = localStorage.getItem(`${DEMO_ANSWERS_KEY}:${id}`);
      return { ...demo, screeningAnswers: saved ?? JSON.stringify(DEFAULT_SCREENING_ANSWERS) };
    }
  },

  /** Saves the answers the extension types into this job's form. */
  async saveScreeningAnswers(id: string, answers: ScreeningQuestionAnswer[]): Promise<void> {
    try {
      await request<ApplicationSummary>(
        `/applications/${encodeURIComponent(id)}/screening-answers`,
        { method: 'PUT', body: JSON.stringify({ answers }) },
        true
      );
    } catch (err) {
      if (!canUseDemo(err)) throw err;
      localStorage.setItem(`${DEMO_ANSWERS_KEY}:${id}`, JSON.stringify(answers));
    }
  },

  async updateApplicationStatus(
    id: string,
    status: Extract<ApplicationStatus, 'APPROVED' | 'APPLIED' | 'REJECTED'>
  ): Promise<ApplicationSummary> {
    try {
      const updated = await request<ApplicationSummary>(
        `/applications/${encodeURIComponent(id)}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: toServerStatus(status) }),
        },
        true
      );
      return fromServerStatus(updated);
    } catch (err) {
      const existing = canUseDemo(err) ? demoApplications().find((a) => a.id === id) : undefined;
      if (!existing) throw err;
      localStorage.setItem(DEMO_STATUS_KEY, JSON.stringify({ ...readDemoStatuses(), [id]: status }));
      return { ...existing, status, updatedAt: new Date().toISOString() };
    }
  },

  async getAutofillPayload(id: string): Promise<AutofillPayload> {
    try {
      return await request<AutofillPayload>(
        `/applications/${encodeURIComponent(id)}/autofill-payload`,
        {},
        true
      );
    } catch (err) {
      if (!canUseDemo(err)) throw err;
      const app = await api.getApplicationDetail(id);
      const resume = app?.tailoredResumeJson
        ? (JSON.parse(app.tailoredResumeJson) as MasterResumeJson)
        : getCachedResume();
      return {
        applicationId: id,
        jobUrl: app?.jobUrl ?? '',
        atsProvider: app?.atsProvider ?? 'GREENHOUSE',
        resume,
        vault: DEMO_VAULT,
        pdfFilename: `${resume.name.toLowerCase().replace(/\s+/g, '-')}-resume.pdf`,
        screeningAnswers: DEFAULT_SCREENING_ANSWERS,
      };
    }
  },

  async getAutoApplySettings(): Promise<AutoApplySettings> {
    if (isDemoSession()) return readDemoAutoApply();
    return request<AutoApplySettings>('/auto-apply/settings', {}, true);
  },

  async saveAutoApplySettings(next: Pick<AutoApplySettings, 'enabled' | 'minScore' | 'dailyLimit'>): Promise<AutoApplySettings> {
    if (isDemoSession()) {
      const saved = { ...readDemoAutoApply(), ...next };
      saved.remainingToday = Math.max(0, saved.dailyLimit - saved.appliedToday);
      localStorage.setItem(DEMO_AUTO_APPLY_KEY, JSON.stringify(saved));
      return saved;
    }
    return request<AutoApplySettings>('/auto-apply/settings', { method: 'PUT', body: JSON.stringify(next) }, true);
  },

  async listAutoApplyAttempts(limit = 10): Promise<AutoApplyAttempt[]> {
    if (isDemoSession()) return [];
    return request<AutoApplyAttempt[]>(`/auto-apply/attempts?limit=${limit}`, {}, true);
  },

  async getBillingStatus(): Promise<SubscriptionStatus> {
    try {
      return await request<SubscriptionStatus>('/billing/status', {}, true);
    } catch (err) {
      if (!canUseDemo(err)) throw err;
      try {
        const raw = localStorage.getItem('autoapply_demo_plan');
        if (raw) return JSON.parse(raw) as SubscriptionStatus;
      } catch {
        // ignore malformed local cache
      }
      return DEMO_SUBSCRIPTION;
    }
  },

  async createCheckout(
    planType: Exclude<PlanType, 'FREE'>
  ): Promise<CheckoutResponse> {
    try {
      return await request<CheckoutResponse>(
        '/billing/checkout',
        {
          method: 'POST',
          body: JSON.stringify({ planType, gateway: 'RAZORPAY' }),
        },
        true
      );
    } catch (err) {
      // Never hand out a paid plan because checkout failed: only the demo account
      // (or a dev build with no server) pretends to activate one.
      if (!canUseDemo(err)) throw err;
      const next: SubscriptionStatus =
        planType === 'YEARLY'
          ? {
              planType: 'YEARLY',
              monthlyUsed: 0,
              monthlyLimit: null,
              remainingApplications: null,
              renewsAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
              isActive: true,
            }
          : {
              planType: 'LIFETIME',
              monthlyUsed: 0,
              monthlyLimit: null,
              remainingApplications: null,
              renewsAt: null,
              isActive: true,
            };
      localStorage.setItem('autoapply_demo_plan', JSON.stringify(next));
      return {
        checkoutUrl: null,
        provider: 'DEMO',
        planType,
        activated: true,
      };
    }
  },
};
