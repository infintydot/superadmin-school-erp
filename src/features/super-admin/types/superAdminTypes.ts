import type { Pagination } from '@/api/client';
import type { TenantFeatures, TenantStatus } from '@/shared/types/auth';

export interface Paged<T> {
  items: T[];
  pagination: Pagination;
}

export interface TenantListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: TenantStatus | '';
  planTier?: 'basic' | 'standard' | 'premium' | '';
}

export interface AuditLogQuery {
  page?: number;
  limit?: number;
  action?: string;
  minStatusCode?: number;
}

export interface SuperAdminOverview {
  totalSchools: number;
  activeSchools: number;
  suspendedSchools: number;
  totalStudentsAcrossPlatform?: number;
  monthlyRecurringRevenueMinor: number;
  overdueCount: number;
  expiringWithin7Days: number;
  unauthorizedAttemptsLast24h: number;
}

export interface TenantSubscriptionSummary {
  planTier: 'basic' | 'standard' | 'premium';
  billingCycle: 'monthly' | 'yearly';
  status: string;
  amountMinorUnits: number;
  currency: string;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  autoSuspendAt?: string | null;
}

export interface SchoolTenantSummary {
  id: string;
  name: string;
  slug: string;
  status: TenantStatus;
  planTier?: 'basic' | 'standard' | 'premium';
  schemaName?: string;
  createdAt?: string;
  subscription?: TenantSubscriptionSummary | null;
  features?: TenantFeatures;
}

export interface DueSubscriptionItem {
  id: string;
  tenantId: string;
  planTier: 'basic' | 'standard' | 'premium';
  billingCycle: 'monthly' | 'yearly';
  status: string;
  amountMinorUnits: number;
  currency: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  autoSuspendAt?: string | null;
  updatedAt?: string;
}

export interface OnboardSchoolResult {
  tenant: SchoolTenantSummary;
  adminCredentials?: {
    email: string;
    temporaryPassword?: string;
    note?: string;
  };
}

export interface AuditLogEntry {
  id: string;
  action: string;
  actorId?: string | null;
  actorEmail?: string;
  actorRole?: string | null;
  tenantId?: string | null;
  tenantSlug?: string | null;
  resource?: string;
  statusCode?: number;
  ipAddress?: string | null;
  severity?: 'info' | 'warning' | 'critical';
  createdAt: string;
}

export interface HealthReadiness {
  status: string;
  database?: {
    ok: boolean;
    latencyMs?: number;
  };
  timestamp?: string;
}

export interface MaintenanceNotice {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'maintenance' | 'critical';
  createdAt: string;
}
