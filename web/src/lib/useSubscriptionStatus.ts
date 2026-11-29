import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { PlanType, SubscriptionStatus } from '@shared/types/api';
import { api } from './api';
import { queryKeys } from './queryKeys';

export function useSubscriptionStatus() {
  const queryClient = useQueryClient();

  const query = useQuery<SubscriptionStatus>({
    queryKey: queryKeys.subscriptionStatus,
    queryFn: () => api.getBillingStatus(),
    staleTime: 30_000,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.subscriptionStatus });

  const isFreeExhausted =
    query.data?.planType === 'FREE' && (query.data.remainingApplications ?? 0) <= 0;

  const setDemoPlan = (planType: PlanType) => {
    const next: SubscriptionStatus =
      planType === 'FREE'
        ? {
            planType: 'FREE',
            monthlyUsed: 1,
            monthlyLimit: 1,
            remainingApplications: 0,
            renewsAt: null,
            isActive: true,
          }
        : planType === 'YEARLY'
          ? {
              planType: 'YEARLY',
              monthlyUsed: 1,
              monthlyLimit: null,
              remainingApplications: null,
              renewsAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
              isActive: true,
            }
          : {
              planType: 'LIFETIME',
              monthlyUsed: 1,
              monthlyLimit: null,
              remainingApplications: null,
              renewsAt: null,
              isActive: true,
            };
    localStorage.setItem('autoapply_demo_plan', JSON.stringify(next));
    queryClient.setQueryData(queryKeys.subscriptionStatus, next);
  };

  return {
    ...query,
    invalidate,
    isFreeExhausted,
    setDemoPlan,
  };
}
