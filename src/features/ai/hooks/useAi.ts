import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PackageInput, PlanInput, RateInput } from '../schemas/aiSchemas';
import { aiService } from '../services/aiService';
import type { UpdatePlatformAiInput, UpdateSchoolAiInput, UsageRange } from '../types/aiTypes';

/** Under 'super-admin', so signing out clears this data with the rest of the workspace. */
const aiKeys = {
  all: ['super-admin', 'ai'] as const,
  overview: (range: UsageRange) => ['super-admin', 'ai', 'overview', range] as const,
  school: (tenantId: string, range: UsageRange) => ['super-admin', 'ai', 'school', tenantId, range] as const,
  models: ['super-admin', 'ai', 'models'] as const,
};

export function useAiOverview(range: UsageRange) {
  return useQuery({
    queryKey: aiKeys.overview(range),
    queryFn: () => aiService.getOverview(range),
    placeholderData: keepPreviousData,
  });
}

export function useSchoolAi(tenantId: string, range: UsageRange) {
  return useQuery({
    queryKey: aiKeys.school(tenantId, range),
    queryFn: () => aiService.getSchool(tenantId, range),
    // Keep the old range on screen while the new one loads, but never show another school's data.
    placeholderData: (previous) => (previous?.school.tenantId === tenantId ? previous : undefined),
  });
}

export function useAiModels() {
  return useQuery({ queryKey: aiKeys.models, queryFn: () => aiService.listModels(), staleTime: 5 * 60_000 });
}

/** Any AI change can move a school's status, so every AI query is read again after one. */
function useAiMutation<TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: aiKeys.all }),
  });
}

export function useUpdateSchoolAi(tenantId: string) {
  return useAiMutation((input: UpdateSchoolAiInput) => aiService.updateSchool(tenantId, input));
}

export function useTestSchoolAi(tenantId: string) {
  return useAiMutation(() => aiService.testSchool(tenantId));
}

export function useSaveSchoolPlan(tenantId: string) {
  return useAiMutation((input: PlanInput) => aiService.savePlan(tenantId, input));
}

export function useUpdatePlatformAi() {
  return useAiMutation((input: UpdatePlatformAiInput) => aiService.updatePlatform(input));
}

export function useTestPlatformAi() {
  return useMutation({ mutationFn: () => aiService.testPlatform() });
}

export function useSavePackage() {
  return useAiMutation((input: PackageInput & { id?: string }) => aiService.savePackage(input));
}

export function useDeletePackage() {
  return useAiMutation((id: string) => aiService.deletePackage(id));
}

export function useSaveRate() {
  return useAiMutation((input: RateInput) => aiService.saveRate(input));
}
