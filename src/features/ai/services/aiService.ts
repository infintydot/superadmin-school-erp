import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { CREDITS_PER_QUESTION } from '../aiDisplay';
import type { PackageInput, PlanInput, RateInput } from '../schemas/aiSchemas';
import type {
  AiOverview,
  AiPackage,
  ConnectionTest,
  ModelList,
  ModelRate,
  PlatformAiSettings,
  SchoolAiAnalytics,
  SchoolAiSettings,
  UpdatePlatformAiInput,
  UpdateSchoolAiInput,
  UsageRange,
} from '../types/aiTypes';

const ai = API_ENDPOINTS.superAdmin.ai;

export const aiService = {
  getOverview: (range: UsageRange) => apiRequest<AiOverview>(ai.overview, { query: { range } }),
  getSchool: (tenantId: string, range: UsageRange) =>
    apiRequest<SchoolAiAnalytics>(ai.school(tenantId), { query: { range } }),

  updateSchool: (tenantId: string, input: UpdateSchoolAiInput) =>
    apiRequest<SchoolAiSettings>(ai.schoolSettings(tenantId), { method: 'PUT', body: input }),
  testSchool: (tenantId: string) => apiRequest<ConnectionTest>(ai.schoolTest(tenantId), { method: 'POST' }),
  savePlan: (tenantId: string, input: PlanInput) =>
    apiRequest<unknown>(ai.schoolPlan(tenantId), { method: 'PUT', body: input }),

  updatePlatform: (input: UpdatePlatformAiInput) =>
    apiRequest<PlatformAiSettings>(ai.settings, { method: 'PUT', body: input }),
  testPlatform: () => apiRequest<ConnectionTest>(ai.test, { method: 'POST' }),
  listModels: () => apiRequest<ModelList>(ai.models),
  saveRate: ({ model, ...rate }: RateInput) =>
    apiRequest<ModelRate[]>(ai.rate(model), { method: 'PUT', body: rate }),

  /** Adds a package, or changes the one with this id. */
  savePackage: ({ id, questions, ...input }: PackageInput & { id?: string }) =>
    apiRequest<AiPackage[]>(id ? ai.package(id) : ai.packages, {
      method: id ? 'PUT' : 'POST',
      body: { ...input, creditAllowance: questions * CREDITS_PER_QUESTION },
    }),
  deletePackage: (id: string) => apiRequest<AiPackage[]>(ai.package(id), { method: 'DELETE' }),
};
