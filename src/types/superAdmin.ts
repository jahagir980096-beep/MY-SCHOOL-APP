export type PlatformRole = 'super_admin' | 'admin' | 'parent' | 'student';

export type AdminAccountStatus = 'pending' | 'active' | 'suspended' | 'blocked';

export interface AdminPermissions {
  manageUsers: boolean;
  manageBooks: boolean;
  manageClasses: boolean;
  manageIslamic: boolean;
  manageComputer: boolean;
  manageDigitalTeacher: boolean;
  viewAuditLogs: boolean;
  manageSecurity: boolean;
  manageSettings: boolean;
}

export const DEFAULT_NORMAL_ADMIN_PERMISSIONS: AdminPermissions = {
  manageUsers: true,
  manageBooks: true,
  manageClasses: true,
  manageIslamic: false,
  manageComputer: false,
  manageDigitalTeacher: false,
  viewAuditLogs: true,
  manageSecurity: false,
  manageSettings: false,
};

export const FULL_SUPER_ADMIN_PERMISSIONS: AdminPermissions = {
  manageUsers: true,
  manageBooks: true,
  manageClasses: true,
  manageIslamic: true,
  manageComputer: true,
  manageDigitalTeacher: true,
  viewAuditLogs: true,
  manageSecurity: true,
  manageSettings: true,
};

export interface AdminLoginHistoryEntry {
  timestamp: number;
  ip?: string;
  userAgent?: string;
  portal: 'super_admin' | 'admin';
  outcome: 'success' | 'denied' | 'blocked';
}

export interface AdminAccountRecord {
  id: string;
  uid?: string;
  email: string;
  name: string;
  role: 'super_admin' | 'admin';
  status: AdminAccountStatus;
  permissions: AdminPermissions;
  createdAt: number;
  updatedAt: number;
  createdBy: string;
  lastLoginAt?: number;
  loginCount: number;
  loginHistory: AdminLoginHistoryEntry[];
  notes?: string;
}

export type PlatformAuditEventType =
  | 'super_admin_login_success'
  | 'admin_login_success'
  | 'user_login_success'
  | 'login_failed'
  | 'login_rate_limited'
  | 'unauthorized_access_attempt'
  | 'admin_created'
  | 'admin_approved'
  | 'admin_updated'
  | 'admin_permissions_updated'
  | 'admin_suspended'
  | 'admin_blocked'
  | 'admin_deleted'
  | 'account_blocked'
  | 'account_unblocked'
  | 'platform_settings_updated'
  | 'password_policy_violation'
  | 'security_lockout_triggered'
  | 'privilege_escalation_blocked';

export interface PlatformAuditLogEntry {
  id: string;
  timestamp: number;
  eventType: PlatformAuditEventType;
  actorUid?: string;
  actorEmail: string;
  actorName?: string;
  actorRole: PlatformRole | 'anonymous';
  targetId?: string;
  targetEmail?: string;
  action: string;
  outcome: 'success' | 'blocked' | 'failed';
  details: string;
  ip?: string;
}

export interface BlockedAccountRecord {
  id: string;
  email: string;
  uid?: string;
  displayName?: string;
  reason: string;
  blockedBy: string;
  blockedAt: number;
  active: boolean;
}

export interface LoginActivityRecord {
  id: string;
  timestamp: number;
  email: string;
  uid?: string;
  name?: string;
  role: PlatformRole | 'anonymous';
  portal: 'super_admin' | 'admin' | 'parent' | 'student';
  outcome: 'success' | 'failed' | 'blocked';
  reason?: string;
  ip?: string;
}

export interface OnlineSessionInfo {
  sessionKey: string;
  uid?: string;
  email: string;
  name: string;
  role: PlatformRole;
  activeView?: string;
  lastSeenAt: number;
}

export interface PlatformSecurityAndModuleSettings {
  allowStudentRegistration: boolean;
  allowParentRegistration: boolean;
  requireEmailVerification: boolean;
  maxFailedLoginAttempts: number;
  lockoutDurationMinutes: number;
  minPasswordLength: number;
  requireStrongPasswordSymbol: boolean;
  modules: {
    classes1To10: boolean;
    booksAndMaterials: boolean;
    quranAndIslamic: boolean;
    computerClasses: boolean;
    digitalTeacher: boolean;
  };
  maintenanceMode: boolean;
  updatedAt: number;
  updatedBy: string;
}

export interface VerifiedAdminSessionResponse {
  ok: boolean;
  role: 'super_admin' | 'admin' | 'parent' | 'student';
  isSuperAdmin: boolean;
  isAdmin: boolean;
  uid: string;
  email: string;
  name: string;
  emailVerified: boolean;
  permissions: AdminPermissions | null;
  superAdminCount: number;
  verifiedAt: number;
  error?: string;
}

export interface SuperAdminOverviewPayload {
  ownerEmail: string;
  superAdminCount: number;
  stats: {
    totalAdmins: number;
    activeAdmins: number;
    pendingAdmins: number;
    suspendedAdmins: number;
    blockedAdmins: number;
    totalLoginActivity: number;
    successfulLogins24h: number;
    failedLoginAttempts: number;
    unauthorizedAttempts: number;
    blockedAccountsCount: number;
    onlineUsersCount: number;
  };
  onlineUsers: OnlineSessionInfo[];
  admins: AdminAccountRecord[];
  blockedAccounts: BlockedAccountRecord[];
  recentLogins: LoginActivityRecord[];
  auditLogs: PlatformAuditLogEntry[];
  settings: PlatformSecurityAndModuleSettings;
  contentCatalog: {
    classesRange: string;
    totalClasses: number;
    islamicModules: string[];
    computerCoursesCount: number;
    digitalTeacherEnabled: boolean;
  };
}
