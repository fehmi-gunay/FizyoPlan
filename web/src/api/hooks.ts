import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import type { PlanType, ReferralState } from '../types/api';
import { generatePlan, qk } from './endpoints';

// Shared "create plan" flow (end of survey, home page, my plans):
//   referral → /yonlendirme (state: ReferralState) · created → /planlar/:id (approval screen)
// Errors (422 no suitable exercise, 502/504 suggestion error) stay in mutation.error; the caller shows them.
export function useGeneratePlan() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (type: PlanType) => generatePlan(type),
    onSuccess: (result) => {
      if (result.outcome === 'referral') {
        const state: ReferralState = { riskLevel: result.riskLevel, reasons: result.reasons };
        navigate('/yonlendirme', { state });
        return;
      }
      queryClient.invalidateQueries({ queryKey: qk.plans });
      navigate(`/planlar/${result.plan.id}`);
    },
  });
}
