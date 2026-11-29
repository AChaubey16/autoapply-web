import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/lib/auth';
import { subscribeQuotaExceeded } from '@/lib/api';
import { Shell } from '@/components/Shell';
import { UpgradeModal } from '@/components/UpgradeModal';
import { LandingPage } from '@/pages/LandingPage';
import { PricingPage } from '@/pages/PricingPage';
import { BillingSettingsPage } from '@/pages/BillingSettingsPage';
import { JobsDirectoryPage } from '@/pages/JobsDirectoryPage';
import { AtsCheckerPage } from '@/pages/AtsCheckerPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { ApplicationReviewPage } from '@/pages/ApplicationReviewPage';
import { AuthPage } from '@/pages/AuthPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  useEffect(() => {
    return subscribeQuotaExceeded(() => setUpgradeOpen(true));
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <Shell>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/pricing" element={<PricingPage />} />
              <Route path="/settings/billing" element={<BillingSettingsPage />} />
              <Route path="/jobs" element={<JobsDirectoryPage />} />
              <Route path="/jobs/company/:companySlug" element={<JobsDirectoryPage />} />
              <Route path="/tools/ats-checker" element={<AtsCheckerPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/applications/:id" element={<ApplicationReviewPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Shell>
          <UpgradeModal open={upgradeOpen} onClose={() => setUpgradeOpen(false)} />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
