export const API_ENDPOINTS = {
  health: {
    live: '/health/live',
    ready: '/health/ready',
  },
  auth: {
    signInEmail: '/api/auth/sign-in/email',
    signOut: '/api/auth/sign-out',
    updateUser: '/api/auth/update-user',
    changePassword: '/api/auth/change-password',
    getSession: '/api/auth/get-session',
    listSessions: '/api/auth/list-sessions',
    revokeSession: '/api/auth/revoke-session',
    revokeOtherSessions: '/api/auth/revoke-other-sessions',
    me: '/api/v1/auth/me',
  },
  superAdmin: {
    overview: '/api/v1/super-admin/overview',
    tenants: '/api/v1/super-admin/tenants',
    tenantDetail: (tenantId: string) => `/api/v1/super-admin/tenants/${tenantId}`,
    tenantStatus: (tenantId: string) => `/api/v1/super-admin/tenants/${tenantId}/status`,
    tenantSubscription: (tenantId: string) => `/api/v1/super-admin/tenants/${tenantId}/subscription`,
    tenantFeatures: (tenantId: string) => `/api/v1/super-admin/tenants/${tenantId}/features`,
    dueSubscriptions: '/api/v1/super-admin/subscriptions/due',
    enforceOverdue: '/api/v1/super-admin/subscriptions/enforce-overdue',
    auditLogs: '/api/v1/super-admin/audit-logs',
    maintenanceNotices: '/api/v1/super-admin/maintenance-notices',
  },
} as const;
