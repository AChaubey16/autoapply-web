import type {
  ApplicationSummary,
  AtsVaultPayload,
  JobSummary,
  MasterResumeJson,
  PageResponse,
  PreferencesPayload,
  ScreeningQuestionAnswer,
  SubscriptionStatus,
} from '@shared/types/api';

export const DEMO_SUBSCRIPTION: SubscriptionStatus = {
  planType: 'FREE',
  monthlyUsed: 0,
  monthlyLimit: 1,
  remainingApplications: 1,
  renewsAt: null,
  isActive: true,
};

export const DEMO_RESUME: MasterResumeJson = {
  name: 'Aarav Mehta',
  email: 'aarav.mehta@example.dev',
  phone: '+91 98765 43210',
  summary:
    'Backend and distributed systems engineer with 5 years building Go, Java, and PostgreSQL pipelines at high-throughput SaaS companies.',
  experience: [
    {
      company: 'LinearScale',
      title: 'Senior Backend Engineer',
      startDate: '2023-03',
      endDate: 'Present',
      bullets: [
        'Designed Go ingestion workers processing 45k webhook events/min with Redis Streams and idempotent Postgres upserts.',
        'Reduced p99 query latency from 420ms to 68ms by introducing partial B-tree indexes and pgvector pre-filtering.',
        'Led migration of 14 Spring Boot microservices to containerized deployments with zero-downtime Flyway schema rollouts.',
      ],
    },
    {
      company: 'ClearLedger',
      title: 'Software Engineer',
      startDate: '2021-06',
      endDate: '2023-02',
      bullets: [
        'Built reconciliation APIs in Java 21 and PostgreSQL handling $18M in daily settlement volume.',
        'Automated PDF statement generation and S3 archival with deterministic retry queues.',
      ],
    },
  ],
  projects: [
    {
      name: 'pg-stream-router',
      description: 'Lightweight Go consumer-group library for Redis Streams with dead-letter recovery.',
      technologies: ['Go', 'Redis', 'PostgreSQL'],
      bullets: ['Used in production across 3 internal services with 99.98% delivery SLA.'],
    },
  ],
  skills: [
    'Go',
    'Java 21',
    'Spring Boot',
    'PostgreSQL',
    'pgvector',
    'Redis',
    'TypeScript',
    'React',
    'Docker',
    'Kubernetes',
  ],
  education: [
    {
      institution: 'University of Waterloo',
      degree: 'B.S. in Computer Science',
      graduationYear: '2021',
    },
  ],
};

export const DEMO_JOBS: JobSummary[] = [
  {
    id: 'job-101',
    companySlug: 'stripe',
    atsProvider: 'GREENHOUSE',
    title: 'Staff Backend Engineer, Payments Ledger',
    location: 'San Francisco, CA',
    remote: true,
    department: 'Core Infrastructure',
    jobUrl: 'https://boards.greenhouse.io/stripe/jobs/101',
    postedAt: '2026-11-25T10:00:00Z',
    createdAt: '2026-11-26T08:00:00Z',
    description:
      'Build fault-tolerant distributed ledger services in Java and Go. Experience with PostgreSQL, idempotency keys, Redis Streams, high-throughput event processing, and zero-downtime schema migrations required. Familiarity with Kubernetes and observability tooling preferred.',
  },
  {
    id: 'job-102',
    companySlug: 'linear',
    atsProvider: 'ASHBY',
    title: 'Senior Product Engineer, Sync Engine',
    location: 'Remote (US / Canada)',
    remote: true,
    department: 'Engineering',
    jobUrl: 'https://jobs.ashbyhq.com/linear/102',
    postedAt: '2026-11-26T09:30:00Z',
    createdAt: '2026-11-26T09:30:00Z',
    description:
      'Architect local-first synchronization primitives in TypeScript and PostgreSQL. Strong grasp of React 19, IndexedDB, incremental graph replication, and sub-50ms p99 API design.',
  },
  {
    id: 'job-103',
    companySlug: 'figma',
    atsProvider: 'LEVER',
    title: 'Software Engineer, Compute & Storage',
    location: 'New York, NY',
    remote: false,
    department: 'Infrastructure',
    jobUrl: 'https://jobs.lever.co/figma/103',
    postedAt: '2026-11-24T14:00:00Z',
    createdAt: '2026-11-25T12:00:00Z',
    description:
      'Scale multi-tenant storage engines in Go and Rust. Deep knowledge of PostgreSQL partitioning, S3 object lifecycle, and distributed caching with Redis.',
  },
  {
    id: 'job-104',
    companySlug: 'vercel',
    atsProvider: 'GREENHOUSE',
    title: 'Senior Distributed Systems Engineer, Build Pipeline',
    location: 'Remote',
    remote: true,
    department: 'Platform',
    jobUrl: 'https://boards.greenhouse.io/vercel/jobs/104',
    postedAt: '2026-11-26T11:00:00Z',
    createdAt: '2026-11-26T11:00:00Z',
    description:
      'Optimize container scheduling and artifact caching across global edge regions. Go, Docker, Kubernetes, gRPC, and telemetry pipelines.',
  },
  {
    id: 'job-105',
    companySlug: 'stripe',
    atsProvider: 'GREENHOUSE',
    title: 'Backend Engineer, Billing Metering',
    location: 'Seattle, WA',
    remote: false,
    department: 'Revenue',
    jobUrl: 'https://boards.greenhouse.io/stripe/jobs/105',
    postedAt: '2026-11-23T16:00:00Z',
    createdAt: '2026-11-24T09:00:00Z',
    description:
      'Design high-volume usage metering pipelines in Java 21, Spring Boot, and PostgreSQL. Strong SQL optimization and distributed systems fundamentals.',
  },
];

export const DEMO_APPLICATIONS: ApplicationSummary[] = [
  {
    id: 'app-001',
    jobId: 'job-101',
    companySlug: 'stripe',
    jobTitle: 'Staff Backend Engineer, Payments Ledger',
    location: 'San Francisco, CA',
    remote: true,
    jobUrl: 'https://boards.greenhouse.io/stripe/jobs/101',
    similarityScore: 0.91,
    status: 'READY_FOR_REVIEW',
    resumePdfPath: '/storage/resumes/demo/app-001.pdf',
    tailoredResumeJson: JSON.stringify({
      ...DEMO_RESUME,
      summary:
        'Distributed systems engineer with 5 years architecting idempotent Java 21, Go, and PostgreSQL ledger pipelines at 45k events/min.',
      experience: [
        {
          ...DEMO_RESUME.experience[0],
          bullets: [
            'Architected Go and Redis Streams ingestion workers processing 45k events/min with idempotent PostgreSQL ledger upserts.',
            'Cut p99 ledger query latency from 420ms to 68ms via partial B-tree indexes and pgvector pre-filtering.',
            'Executed zero-downtime Flyway schema rollouts across 14 Spring Boot microservices on Kubernetes.',
          ],
        },
        DEMO_RESUME.experience[1],
      ],
    }),
    createdAt: '2026-11-27T07:20:00Z',
    updatedAt: '2026-11-27T08:05:00Z',
    atsProvider: 'GREENHOUSE',
    jobDescription: DEMO_JOBS[0]?.description,
  },
  {
    id: 'app-002',
    jobId: 'job-102',
    companySlug: 'linear',
    jobTitle: 'Senior Product Engineer, Sync Engine',
    location: 'Remote (US / Canada)',
    remote: true,
    jobUrl: 'https://jobs.ashbyhq.com/linear/102',
    similarityScore: 0.84,
    status: 'READY_FOR_REVIEW',
    resumePdfPath: '/storage/resumes/demo/app-002.pdf',
    tailoredResumeJson: JSON.stringify(DEMO_RESUME),
    createdAt: '2026-11-27T06:40:00Z',
    updatedAt: '2026-11-27T07:10:00Z',
    atsProvider: 'ASHBY',
    jobDescription: DEMO_JOBS[1]?.description,
  },
  {
    id: 'app-003',
    jobId: 'job-104',
    companySlug: 'vercel',
    jobTitle: 'Senior Distributed Systems Engineer, Build Pipeline',
    location: 'Remote',
    remote: true,
    jobUrl: 'https://boards.greenhouse.io/vercel/jobs/104',
    similarityScore: 0.88,
    status: 'NEEDS_ATTENTION',
    errorMessage: 'Needs your answer: Are you legally authorised to work in the United States?',
    resumePdfPath: '/storage/resumes/demo/app-003.pdf',
    tailoredResumeJson: JSON.stringify(DEMO_RESUME),
    createdAt: '2026-11-26T15:10:00Z',
    updatedAt: '2026-11-26T18:00:00Z',
    atsProvider: 'GREENHOUSE',
    jobDescription: DEMO_JOBS[3]?.description,
  },
  {
    id: 'app-004',
    jobId: 'job-103',
    companySlug: 'figma',
    jobTitle: 'Software Engineer, Compute & Storage',
    location: 'New York, NY',
    remote: false,
    jobUrl: 'https://jobs.lever.co/figma/103',
    similarityScore: 0.79,
    status: 'APPLIED',
    resumePdfPath: '/storage/resumes/demo/app-004.pdf',
    tailoredResumeJson: JSON.stringify(DEMO_RESUME),
    createdAt: '2026-11-25T13:00:00Z',
    updatedAt: '2026-11-25T17:30:00Z',
    atsProvider: 'LEVER',
    jobDescription: DEMO_JOBS[2]?.description,
  },
];

export const DEMO_PREFERENCES: PreferencesPayload = {
  targetRoles: ['Backend Engineer', 'Distributed Systems Engineer', 'Staff Software Engineer'],
  locations: ['Bengaluru', 'Hyderabad', 'Remote'],
  remoteOnly: false,
  minSalary: 1800000,
  noticePeriodDays: 30,
};

export const DEMO_VAULT: AtsVaultPayload = {
  workAuthorization: 'Authorized to work in India',
  requiresSponsorship: false,
  linkedinUrl: 'https://linkedin.com/in/aarav-mehta',
  githubUrl: 'https://github.com/aaravmehta',
  portfolioUrl: 'https://aarav.dev',
  eeoGender: 'Decline to self-identify',
  eeoEthnicity: 'Decline to self-identify',
  eeoVeteranStatus: 'I am not a protected veteran',
  eeoDisabilityStatus: 'I do not want to answer',
};

export const DEFAULT_SCREENING_ANSWERS: ScreeningQuestionAnswer[] = [
  {
    id: 'sq-1',
    question: 'Are you legally authorized to work in the United States without employer sponsorship?',
    answer: 'Yes. I am authorized to work in the United States and do not require visa sponsorship.',
    required: true,
  },
  {
    id: 'sq-2',
    question: 'Describe a high-throughput distributed system you designed and how you measured reliability.',
    answer:
      'At LinearScale, I built Go webhook ingestion workers backed by Redis Streams and idempotent PostgreSQL upserts handling 45k events/min, cutting p99 query latency from 420ms to 68ms.',
    required: true,
  },
  {
    id: 'sq-3',
    question: 'What is your earliest available start date or notice period?',
    answer: '14 days from offer acceptance.',
    required: false,
  },
];

export function paginateDemo<T>(items: T[], page = 0, size = 20): PageResponse<T> {
  const start = page * size;
  const content = items.slice(start, start + size);
  const totalPages = Math.max(1, Math.ceil(items.length / size));
  return {
    content,
    totalElements: items.length,
    totalPages,
    number: page,
    size,
    first: page === 0,
    last: page >= totalPages - 1,
  };
}
