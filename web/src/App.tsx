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
import { AuthCallbackPage } from '@/pages/AuthCallbackPage';
import { GuestOnly, RequireAuth } from '@/components/RouteGuards';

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
              <Route path="/" element={<GuestOnly><LandingPage /></GuestOnly>} />
              <Route path="/pricing" element={<PricingPage />} />
              <Route path="/settings/billing" element={<RequireAuth><BillingSettingsPage /></RequireAuth>} />
              <Route path="/jobs" element={<JobsDirectoryPage />} />
              <Route path="/jobs/company/:companySlug" element={<JobsDirectoryPage />} />
              <Route path="/tools/ats-checker" element={<AtsCheckerPage />} />
              <Route path="/auth" element={<GuestOnly><AuthPage /></GuestOnly>} />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />
              <Route path="/onboarding" element={<RequireAuth><OnboardingPage /></RequireAuth>} />
              <Route path="/dashboard" element={<RequireAuth needsProfile><DashboardPage /></RequireAuth>} />
              <Route
                path="/applications/:id"
                element={<RequireAuth needsProfile><ApplicationReviewPage /></RequireAuth>}
              />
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
