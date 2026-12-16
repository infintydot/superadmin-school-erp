import { apiRequest, apiRequestWithMeta, type Pagination } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { TenantFeatures } from '@/shared/types/auth';
import type {
  MaintenanceNoticeInput,
  OnboardSchoolInput,
  UpdateSubscriptionInput,
  UpdateTenantStatusInput,
} from '../schemas/superAdminSchemas';
import type {
  AuditLogEntry,
  AuditLogQuery,
  DueSubscriptionItem,
  HealthReadiness,
  MaintenanceNotice,
  OnboardSchoolResult,
  Paged,
  SchoolTenantSummary,
  SuperAdminOverview,
  TenantListQuery,
} from '../types/superAdminTypes';

function extractList<T>(raw: unknown, keys: string[]): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object') {
    const rec = raw as Record<string, unknown>;
    for (const k of keys) {
      if (Array.isArray(rec[k])) return rec[k] as T[];
    }
  }
  return [];
}

function toPaged<T>(items: T[], pagination?: Pagination): Paged<T> {
  return {
    items,
    pagination: pagination ?? { page: 1, limit: items.length, total: items.length, totalPages: 1 },
  };
}

export const superAdminService = {
  async getOverview(): Promise<SuperAdminOverview> {
    const raw = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.superAdmin.overview);
    const tenantsObj = (
      raw.tenants && typeof raw.tenants === 'object' ? raw.tenants : {}
    ) as Record<string, unknown>;
    const subsObj = (
      raw.subscriptions && typeof raw.subscriptions === 'object' ? raw.subscriptions : {}
    ) as Record<string, unknown>;
    const revenueObj = (
      raw.revenue && typeof raw.revenue === 'object' ? raw.revenue : {}
    ) as Record<string, unknown>;

    const securityObj = (
      raw.security && typeof raw.security === 'object' ? raw.security : {}
    ) as Record<string, unknown>;

    return {
      totalSchools: Number(tenantsObj.total ?? raw.totalSchools ?? raw.totalTenants ?? 0),
      activeSchools: Number(tenantsObj.active ?? raw.activeSchools ?? raw.activeTenants ?? 0),
      suspendedSchools: Number(
        tenantsObj.suspended ?? raw.suspendedSchools ?? raw.suspendedTenants ?? 0,
      ),
      totalStudentsAcrossPlatform:
        raw.totalStudents !== undefined ? Number(raw.totalStudents) : undefined,
      monthlyRecurringRevenueMinor: Number(
        revenueObj.monthlyRecurringMinorUnits ??
          raw.monthlyRecurringRevenueMinor ??
          raw.mrrMinorUnits ??
          0,
      ),
      overdueCount: Number(subsObj.pastDue ?? raw.overdueCount ?? raw.pastDueCount ?? 0),
      expiringWithin7Days: Number(subsObj.expiringWithin7Days ?? 0),
      unauthorizedAttemptsLast24h: Number(securityObj.unauthorizedAttemptsLast24h ?? 0),
    };
  },

  async listTenants(query: TenantListQuery = {}): Promise<Paged<SchoolTenantSummary>> {
    const { data, meta } = await apiRequestWithMeta<SchoolTenantSummary[]>(
      API_ENDPOINTS.superAdmin.tenants,
      { query: { ...query } },
    );
    return toPaged(data, meta?.pagination);
  },

  /** Walks every page of the directory (the API returns at most 100 schools per request). */
  async listAllTenants(): Promise<SchoolTenantSummary[]> {
    const first = await superAdminService.listTenants({ page: 1, limit: 100 });
    const byId = new Map(first.items.map((t) => [t.id, t]));
    for (let page = 2; page <= first.pagination.totalPages; page += 1) {
      const next = await superAdminService.listTenants({ page, limit: 100 });
      for (const t of next.items) byId.set(t.id, t);
    }
    return [...byId.values()];
  },

  async getTenantDetail(tenantId: string): Promise<SchoolTenantSummary> {
    return apiRequest<SchoolTenantSummary>(API_ENDPOINTS.superAdmin.tenantDetail(tenantId));
  },

  async onboardTenant(payload: OnboardSchoolInput): Promise<OnboardSchoolResult> {
    const body: Record<string, unknown> = {
      name: payload.name,
      slug: payload.slug,
      planTier: payload.planTier,
      billingCycle: payload.billingCycle,
      amountMinorUnits: Math.round(payload.feeAmount * 100),
      adminName: payload.adminName,
      adminEmail: payload.adminEmail,
    };
    if (payload.adminPassword && payload.adminPassword.trim().length > 0) {
      body.adminPassword = payload.adminPassword;
    }

    const raw = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.superAdmin.tenants, {
      method: 'POST',
      body,
    });

    const tenantObj = (
      raw.tenant && typeof raw.tenant === 'object'
        ? raw.tenant
        : raw.school && typeof raw.school === 'object'
          ? raw.school
          : raw
    ) as SchoolTenantSummary;

    const credContainer = (
      raw.adminCredentials ??
      raw.initialAdmin ??
      raw.admin ??
      raw.credentials ??
      raw.adminAccount ??
      raw
    ) as Record<string, unknown>;

    const emailVal =
      (typeof credContainer.email === 'string' && credContainer.email) ||
      (typeof raw.adminEmail === 'string' && raw.adminEmail) ||
      payload.adminEmail;

    const passVal =
      (typeof credContainer.temporaryPassword === 'string' && credContainer.temporaryPassword) ||
      (typeof credContainer.initialPassword === 'string' && credContainer.initialPassword) ||
      (typeof credContainer.tempPassword === 'string' && credContainer.tempPassword) ||
      (typeof credContainer.password === 'string' && credContainer.password) ||
      (typeof credContainer.generatedPassword === 'string' && credContainer.generatedPassword) ||
      (typeof raw.temporaryPassword === 'string' && raw.temporaryPassword) ||
      (typeof raw.initialPassword === 'string' && raw.initialPassword) ||
      (payload.adminPassword?.trim() ? payload.adminPassword.trim() : undefined);

    return {
      tenant: tenantObj,
      adminCredentials: {
        email: emailVal,
        temporaryPassword: passVal,
        note: typeof credContainer.note === 'string' ? credContainer.note : undefined,
      },
    };
  },

  async updateTenantStatus(tenantId: string, payload: UpdateTenantStatusInput): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.superAdmin.tenantStatus(tenantId), {
      method: 'PATCH',
      body: payload,
    });
  },

  async deleteTenant(tenantId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.superAdmin.tenantDetail(tenantId), {
      method: 'DELETE',
    });
  },

  async updateSubscription(tenantId: string, payload: UpdateSubscriptionInput): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.superAdmin.tenantSubscription(tenantId), {
      method: 'PUT',
      body: {
        planTier: payload.planTier,
        billingCycle: payload.billingCycle,
        status: payload.status,
        amountMinorUnits: Math.round(payload.feeAmount * 100),
        currency: payload.currency,
        currentPeriodStart: new Date(payload.currentPeriodStart).toISOString(),
        currentPeriodEnd: new Date(payload.currentPeriodEnd).toISOString(),
        // The API clears the stored date when this is omitted, so always send it explicitly.
        autoSuspendAt: payload.autoSuspendAt
          ? new Date(payload.autoSuspendAt).toISOString()
          : null,
      },
    });
  },

  async getTenantFeatures(tenantId: string): Promise<TenantFeatures> {
    const raw = await apiRequest<{ features?: TenantFeatures } | TenantFeatures>(
      API_ENDPOINTS.superAdmin.tenantFeatures(tenantId),
    );
    if (
      raw &&
      typeof raw === 'object' &&
      'features' in raw &&
      raw.features &&
      typeof raw.features === 'object'
    ) {
      return raw.features;
    }
    return raw as TenantFeatures;
  },

  async updateTenantFeatures(tenantId: string, features: Record<string, boolean>): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.superAdmin.tenantFeatures(tenantId), {
      method: 'PUT',
      body: { features },
    });
  },

  async listDueSubscriptions(): Promise<DueSubscriptionItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.superAdmin.dueSubscriptions);
    return extractList<DueSubscriptionItem>(raw, ['subscriptions', 'tenants', 'items']);
  },

  async enforceOverdue(): Promise<{ suspendedCount: number; suspendedTenantIds: string[] }> {
    const raw = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.superAdmin.enforceOverdue, {
      method: 'POST',
      body: {},
    });
    const ids = Array.isArray(raw.suspendedTenantIds)
      ? raw.suspendedTenantIds.map(String)
      : [];
    const count =
      typeof raw.suspendedCount === 'number' ? raw.suspendedCount : ids.length;
    return { suspendedCount: count, suspendedTenantIds: ids };
  },

  async listAuditLogs(query: AuditLogQuery = {}): Promise<Paged<AuditLogEntry>> {
    const { data, meta: envelopeMeta } = await apiRequestWithMeta<Record<string, unknown>[]>(
      API_ENDPOINTS.superAdmin.auditLogs,
      { query: { ...query } },
    );
    const items = data.map((row) => {
      const meta = (
        row.metadata && typeof row.metadata === 'object' ? row.metadata : {}
      ) as Record<string, unknown>;
      const statusCode = typeof row.statusCode === 'number' ? row.statusCode : 200;
      const derivedSeverity: AuditLogEntry['severity'] =
        row.severity === 'critical' || row.severity === 'warning' || row.severity === 'info'
          ? row.severity
          : statusCode >= 500
            ? 'critical'
            : statusCode >= 400
              ? 'warning'
              : 'info';

      return {
        id: String(row.id ?? ''),
        action: String(row.action ?? ''),
        actorId: typeof row.actorId === 'string' ? row.actorId : null,
        actorRole: typeof row.actorRole === 'string' ? row.actorRole : null,
        actorEmail:
          (typeof row.actorEmail === 'string' && row.actorEmail) ||
          (typeof row.actorRole === 'string' ? row.actorRole : undefined),
        tenantId: typeof row.tenantId === 'string' ? row.tenantId : null,
        tenantSlug:
          (typeof row.tenantSlug === 'string' && row.tenantSlug) ||
          (typeof meta.slug === 'string' && meta.slug) ||
          (typeof row.tenantId === 'string' ? row.tenantId.slice(0, 8) : null),
        resource: typeof row.resource === 'string' ? row.resource : undefined,
        statusCode,
        ipAddress: typeof row.ipAddress === 'string' ? row.ipAddress : null,
        severity: derivedSeverity,
        createdAt: String(row.createdAt ?? new Date().toISOString()),
      };
    });
    return toPaged(items, envelopeMeta?.pagination);
  },

  async getSystemReadiness(): Promise<HealthReadiness> {
    return apiRequest<HealthReadiness>(API_ENDPOINTS.health.ready);
  },

  async listMaintenanceNotices(): Promise<MaintenanceNotice[]> {
    return apiRequest<MaintenanceNotice[]>(API_ENDPOINTS.superAdmin.maintenanceNotices);
  },

  async createMaintenanceNotice(payload: MaintenanceNoticeInput): Promise<MaintenanceNotice> {
    return apiRequest<MaintenanceNotice>(API_ENDPOINTS.superAdmin.maintenanceNotices, {
      method: 'POST',
      body: payload,
    });
  },
};
