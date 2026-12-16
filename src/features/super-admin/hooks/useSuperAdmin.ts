import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { superAdminService } from '../services/superAdminService';
import type {
  MaintenanceNoticeInput,
  OnboardSchoolInput,
  UpdateSubscriptionInput,
  UpdateTenantStatusInput,
} from '../schemas/superAdminSchemas';
import type { AuditLogQuery, TenantListQuery } from '../types/superAdminTypes';

export const superAdminKeys = {
  all: ['super-admin'] as const,
  overview: ['super-admin', 'overview'] as const,
  tenants: ['super-admin', 'tenants'] as const,
  tenantDetail: (id: string) => ['super-admin', 'tenant', id] as const,
  tenantFeatures: (id: string) => ['super-admin', 'tenant-features', id] as const,
  dueSubscriptions: ['super-admin', 'due-subscriptions'] as const,
  auditLogs: ['super-admin', 'audit-logs'] as const,
  readiness: ['super-admin', 'health-ready'] as const,
  notices: ['super-admin', 'maintenance-notices'] as const,
};

/** Every owner action changes lists, details or counts and writes an audit event. */
function refreshWorkspace(qc: QueryClient): void {
  void qc.invalidateQueries({ queryKey: superAdminKeys.all });
}

export function useSuperAdminOverview() {
  return useQuery({
    queryKey: superAdminKeys.overview,
    queryFn: () => superAdminService.getOverview(),
  });
}

export function useTenantsList(query: TenantListQuery = {}) {
  return useQuery({
    queryKey: [...superAdminKeys.tenants, query],
    queryFn: () => superAdminService.listTenants(query),
    placeholderData: keepPreviousData,
  });
}

export function useAllTenants() {
  return useQuery({
    queryKey: [...superAdminKeys.tenants, 'all'],
    queryFn: () => superAdminService.listAllTenants(),
  });
}

export function useTenantDetail(tenantId: string | null) {
  return useQuery({
    queryKey: superAdminKeys.tenantDetail(tenantId ?? 'none'),
    queryFn: () => superAdminService.getTenantDetail(tenantId!),
    enabled: Boolean(tenantId),
  });
}

export function useTenantFeaturesQuery(tenantId: string | null) {
  return useQuery({
    queryKey: superAdminKeys.tenantFeatures(tenantId ?? 'none'),
    queryFn: () => superAdminService.getTenantFeatures(tenantId!),
    enabled: Boolean(tenantId),
  });
}

export function useOnboardTenant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: OnboardSchoolInput) => superAdminService.onboardTenant(payload),
    onSuccess: () => refreshWorkspace(qc),
  });
}

export function useUpdateTenantStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ tenantId, payload }: { tenantId: string; payload: UpdateTenantStatusInput }) =>
      superAdminService.updateTenantStatus(tenantId, payload),
    onSuccess: () => refreshWorkspace(qc),
  });
}

export function useDeleteTenant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (tenantId: string) => superAdminService.deleteTenant(tenantId),
    onSuccess: () => refreshWorkspace(qc),
  });
}

export function useUpdateSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ tenantId, payload }: { tenantId: string; payload: UpdateSubscriptionInput }) =>
      superAdminService.updateSubscription(tenantId, payload),
    onSuccess: () => refreshWorkspace(qc),
  });
}

export function useUpdateTenantFeatures() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ tenantId, features }: { tenantId: string; features: Record<string, boolean> }) =>
      superAdminService.updateTenantFeatures(tenantId, features),
    onSuccess: () => refreshWorkspace(qc),
  });
}

export function useDueSubscriptions() {
  return useQuery({
    queryKey: superAdminKeys.dueSubscriptions,
    queryFn: () => superAdminService.listDueSubscriptions(),
  });
}

export function useEnforceOverdue() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => superAdminService.enforceOverdue(),
    onSuccess: () => refreshWorkspace(qc),
  });
}

export function useAuditLogs(query: AuditLogQuery = {}) {
  return useQuery({
    queryKey: [...superAdminKeys.auditLogs, query],
    queryFn: () => superAdminService.listAuditLogs(query),
    placeholderData: keepPreviousData,
  });
}

export function useSystemReadiness() {
  return useQuery({
    queryKey: superAdminKeys.readiness,
    queryFn: () => superAdminService.getSystemReadiness(),
    refetchInterval: 30_000,
  });
}

export function useMaintenanceNotices() {
  return useQuery({
    queryKey: superAdminKeys.notices,
    queryFn: () => superAdminService.listMaintenanceNotices(),
  });
}

export function useCreateMaintenanceNotice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: MaintenanceNoticeInput) => superAdminService.createMaintenanceNotice(payload),
    onSuccess: () => refreshWorkspace(qc),
  });
}
