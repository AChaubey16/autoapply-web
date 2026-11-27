import { useEffect } from 'react';
import type { JobSummary } from '@shared/types/api';

export function JsonLdJobPosting({ jobs }: { jobs: JobSummary[] }) {
  useEffect(() => {
    const scriptId = 'autoapply-jobposting-jsonld';
    const existing = document.getElementById(scriptId);
    if (existing) existing.remove();

    if (jobs.length === 0) return;

    const payload = jobs.slice(0, 20).map((job) => ({
      '@context': 'https://schema.org/',
      '@type': 'JobPosting',
      title: job.title,
      description: job.description || `${job.title} at ${job.companySlug}`,
      datePosted: job.postedAt || job.createdAt,
      hiringOrganization: {
        '@type': 'Organization',
        name: job.companySlug,
      },
      jobLocationType: job.remote ? 'TELECOMMUTE' : undefined,
      jobLocation: {
        '@type': 'Place',
        address: {
          '@type': 'PostalAddress',
          addressLocality: job.location,
        },
      },
      url: job.jobUrl,
    }));

    const script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    script.text = JSON.stringify(payload.length === 1 ? payload[0] : payload);
    document.head.appendChild(script);

    return () => {
      document.getElementById(scriptId)?.remove();
    };
  }, [jobs]);

  return null;
}
