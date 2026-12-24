export type AtsProvider = 'GREENHOUSE' | 'LEVER' | 'ASHBY' | 'WORKDAY' | string;

export type ApplicationStatus =
  | 'MATCHED'
  | 'TAILORING'
  | 'READY_FOR_REVIEW'
  | 'NEEDS_ATTENTION'
  | 'APPROVED'
  | 'APPLIED'
  | 'REJECTED'
  | 'FAILED';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  hasMasterResume: boolean;
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
}

export interface ExperienceItem {
  company: string;
  title: string;
  startDate: string;
  endDate: string;
  bullets: string[];
}

export interface ProjectItem {
  name: string;
  description: string;
  technologies: string[];
  bullets: string[];
}

export interface EducationItem {
  institution: string;
  degree: string;
  graduationYear: string;
}

export interface MasterResumeJson {
  name: string;
  email: string;
  phone: string;
  summary: string;
  experience: ExperienceItem[];
  projects: ProjectItem[];
  skills: string[];
  education: EducationItem[];
}

export interface PreferencesPayload {
  targetRoles: string[];
  locations: string[];
  remoteOnly: boolean;
  minSalary: number;
  noticePeriodDays: number;
}

export interface AtsVaultPayload {
  workAuthorization: string;
  requiresSponsorship: boolean;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  eeoGender: string;
  eeoEthnicity: string;
  eeoVeteranStatus: string;
  eeoDisabilityStatus: string;
}

export interface JobSummary {
  id: string;
  companySlug: string;
  atsProvider: AtsProvider;
  title: string;
  location: string;
  remote: boolean;
  department: string | null;
  jobUrl: string;
  postedAt: string | null;
  createdAt: string;
  description?: string;
}

export interface ApplicationSummary {
  id: string;
  jobId: string;
  companySlug: string;
  jobTitle: string;
  location: string;
  remote: boolean;
  jobUrl: string;
  similarityScore: number;
  status: ApplicationStatus;
  resumePdfPath: string | null;
  tailoredResumeJson: string | null;
  /** Why auto-apply stopped, for NEEDS_ATTENTION. */
  errorMessage?: string | null;
  /** JSON list of ScreeningQuestionAnswer the user saved for this job. */
  screeningAnswers?: string | null;
  createdAt: string;
  updatedAt: string;
  jobDescription?: string;
  atsProvider?: AtsProvider;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}

export interface ScreeningQuestionAnswer {
  id: string;
  question: string;
  answer: string;
  required: boolean;
}

export interface AutofillPayload {
  applicationId: string;
  jobUrl: string;
  atsProvider: AtsProvider;
  jobTitle?: string;
  companySlug?: string;
  resume: MasterResumeJson;
  vault: AtsVaultPayload;
  pdfBase64?: string;
  pdfFilename: string;
  screeningAnswers: ScreeningQuestionAnswer[];
}

export type PlanType = 'FREE' | 'YEARLY' | 'LIFETIME';

export interface SubscriptionStatus {
  planType: PlanType;
  monthlyUsed: number;
  monthlyLimit: number | null;
  remainingApplications: number | null;
  renewsAt: string | null;
  isActive: boolean;
}

export interface CheckoutResponse {
  checkoutUrl: string | null;
  provider: 'RAZORPAY' | 'DODO' | 'DEMO';
  planType: Exclude<PlanType, 'FREE'>;
  activated: boolean;
}


/** Auto-apply: the extension submits ready applications for users who turn it on. */
export type AttemptOutcome = 'SUBMITTED' | 'NEEDS_ATTENTION' | 'FAILED';

export interface AutoApplySettings {
  enabled: boolean;
  minScore: number;
  dailyLimit: number;
  maxDailyLimit: number;
  appliedToday: number;
  remainingToday: number;
  needsAttention: number;
  supportedProviders: string[];
}

export interface AutoApplyQueueItem {
  applicationId: string;
  jobTitle: string;
  companySlug: string;
  atsProvider: AtsProvider;
  jobUrl: string;
  similarityScore: number;
}

export interface AutoApplyQueue {
  enabled: boolean;
  remainingToday: number;
  items: AutoApplyQueueItem[];
}

export interface AutoApplyResult {
  outcome: AttemptOutcome;
  reason?: string;
  filledFields: number;
  details?: Record<string, unknown>;
}

export interface AutoApplyAttempt {
  id: string;
  applicationId: string;
  outcome: AttemptOutcome;
  reason: string | null;
  filledFields: number;
  createdAt: string;
}
