export const queryKeys = {
  authMe: ['auth', 'me'] as const,
  jobs: (params: {
    q?: string;
    remote?: boolean;
    ats?: string;
    companySlug?: string;
    page?: number;
  }) => ['jobs', params] as const,
  preferences: ['vault', 'preferences'] as const,
  atsVault: ['vault', 'ats'] as const,
  autoApply: ['auto-apply', 'settings'] as const,
  autoApplyAttempts: ['auto-apply', 'attempts'] as const,
  applications: (params: { status?: string; page?: number }) => ['applications', params] as const,
  applicationDetail: (id: string) => ['applications', 'detail', id] as const,
  subscriptionStatus: ['billing', 'status'] as const,
};
