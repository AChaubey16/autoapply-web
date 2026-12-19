/** Words shown for each application status. */
export const STATUS_LABEL: Record<string, string> = {
  MATCHED: 'Matched',
  TAILORING: 'Tailoring',
  READY_FOR_REVIEW: 'Ready for review',
  NEEDS_ATTENTION: 'Needs you',
  APPROVED: 'Approved',
  APPLIED: 'Applied',
  REJECTED: 'Not interested',
  FAILED: 'Failed',
};

export const PROVIDER: Record<string, string> = {
  GREENHOUSE: 'Greenhouse',
  LEVER: 'Lever',
  ASHBY: 'Ashby',
  WORKDAY: 'Workday',
  SMARTRECRUITERS: 'SmartRecruiters',
};

/** "acme-labs" becomes "Acme Labs". */
export function companyName(slug: string): string {
  return slug.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
