import type {
  ApplicationStatus,
  ApplicationSummary,
  AtsVaultPayload,
  AuthResponse,
  AutofillPayload,
  CheckoutResponse,
  JobSummary,
  MasterResumeJson,
  PageResponse,
  PlanType,
  PreferencesPayload,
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

const JWT_STORAGE_KEY = 'autoapply_jwt';
const RESUME_CACHE_KEY = 'autoapply_master_resume';

export function getStoredToken(): string | null {
  return localStorage.getItem(JWT_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(JWT_STORAGE_KEY, token);
    window.postMessage({ type: 'AUTOAPPLY_AUTH_SYNC', token }, '*');
  } else {
    localStorage.removeItem(JWT_STORAGE_KEY);
    window.postMessage({ type: 'AUTOAPPLY_AUTH_SYNC', token: null }, '*');
  }
}

export function getCachedResume(): MasterResumeJson {
  try {
    const raw = localStorage.getItem(RESUME_CACHE_KEY);
    if (raw) return JSON.parse(raw) as MasterResumeJson;
  } catch {
    // ignore malformed local cache
  }
  return DEMO_RESUME;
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
    throw new ApiError(text || `Request failed (${res.status})`, res.status);
  }

  return (await res.json()) as T;
}

export const api = {
  async signup(payload: {
    email: string;
    password: string;
    fullName: string;
  }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async me(): Promise<UserProfile> {
    return request<UserProfile>('/auth/me', {}, true);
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

  async savePreferences(payload: PreferencesPayload): Promise<PreferencesPayload> {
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
    qs.set('page', String(params.page ?? 0));
    qs.set('size', String(params.size ?? 20));

    const path = params.companySlug
      ? `/jobs/company/${encodeURIComponent(params.companySlug)}?${qs.toString()}`
      : `/jobs?${qs.toString()}`;

    try {
      const data = await request<PageResponse<JobSummary>>(path);
      if (params.ats) {
        const filtered = data.content.filter(
          (j) => j.atsProvider.toUpperCase() === params.ats?.toUpperCase()
        );
        return { ...data, content: filtered, totalElements: filtered.length };
      }
      return data;
    } catch {
      const filtered = DEMO_JOBS.filter((j) => {
        if (params.companySlug && j.companySlug !== params.companySlug) return false;
        if (params.remote !== undefined && j.remote !== params.remote) return false;
        if (params.ats && j.atsProvider.toUpperCase() !== params.ats.toUpperCase()) return false;
        if (params.q) {
          const needle = params.q.toLowerCase();
          return (
            j.title.toLowerCase().includes(needle) ||
            j.companySlug.toLowerCase().includes(needle) ||
            j.location.toLowerCase().includes(needle)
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
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    qs.set('page', String(params.page ?? 0));
    qs.set('size', String(params.size ?? 50));

    try {
      return await request<PageResponse<ApplicationSummary>>(
        `/applications?${qs.toString()}`,
        {},
        true
      );
    } catch {
      const filtered =
        params.status && params.status !== 'ALL'
          ? DEMO_APPLICATIONS.filter((a) => a.status === params.status)
          : DEMO_APPLICATIONS;
      return { ...paginateDemo(filtered, params.page ?? 0, params.size ?? 50), isDemo: true };
    }
  },

  async getApplicationDetail(id: string): Promise<ApplicationSummary | null> {
    try {
      const page = await request<PageResponse<ApplicationSummary>>(
        '/applications?page=0&size=100',
        {},
        true
      );
      return page.content.find((a) => a.id === id) ?? null;
    } catch {
      return DEMO_APPLICATIONS.find((a) => a.id === id) ?? DEMO_APPLICATIONS[0] ?? null;
    }
  },

  async updateApplicationStatus(
    id: string,
    status: Extract<ApplicationStatus, 'APPROVED' | 'APPLIED' | 'REJECTED'>
  ): Promise<ApplicationSummary> {
    try {
      return await request<ApplicationSummary>(
        `/applications/${encodeURIComponent(id)}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        },
        true
      );
    } catch {
      const existing = DEMO_APPLICATIONS.find((a) => a.id === id) ?? DEMO_APPLICATIONS[0]!;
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
    } catch {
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

  async getBillingStatus(): Promise<SubscriptionStatus> {
    try {
      return await request<SubscriptionStatus>('/billing/status', {}, true);
    } catch {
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
          body: JSON.stringify({ planType }),
        },
        true
      );
    } catch {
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
