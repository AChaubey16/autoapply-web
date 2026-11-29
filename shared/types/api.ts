export type AtsProvider = 'GREENHOUSE' | 'LEVER' | 'ASHBY' | 'WORKDAY' | string;

export type ApplicationStatus =
  | 'MATCHED'
  | 'TAILORING'
  | 'READY_FOR_REVIEW'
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

