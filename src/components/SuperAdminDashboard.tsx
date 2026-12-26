import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Ban,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Cpu,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import {
  appendCloudSecurityAuditLog,
  createManagedUserIdAccountByAdmin,
  deleteCloudAdminRecord,
  fetchAllCloudAdminsForAdmin,
  fetchAllCloudUsersForAdmin,
  formatAccountIdentifier,
  getFirebaseIdToken,
  isUserIdAuthEmail,
  isValidUserIdFormat,
  normalizeUserId,
  saveCloudPlatformSettings,
  syncAdminRecordToFirestore,
  syncBlockedAccountToFirestore,
  userIdToAuthEmail,
  type CloudAccountType,
  type CloudUserDirectoryEntry,
} from '../firebase';
import {
  DEFAULT_NORMAL_ADMIN_PERMISSIONS,
  type AdminAccountRecord,
  type AdminAccountStatus,
  type AdminPermissions,
  type PlatformSecurityAndModuleSettings,
  type SuperAdminOverviewPayload,
} from '../types/superAdmin';

type DashboardTab = 'overview' | 'admins' | 'users' | 'content' | 'security' | 'settings';

const PERMISSION_META: Array<{ key: keyof AdminPermissions; label: string; desc: string }> = [
  { key: 'manageUsers', label: 'Users & Students', desc: 'View registered Parents & Students' },
  { key: 'manageClasses', label: 'Classes 1 to 10', desc: 'Control Nepal CDC class modules' },
  { key: 'manageBooks', label: 'Books & Materials', desc: 'Manage textbooks & study library' },
  { key: 'manageIslamic', label: 'Quran & Islamic', desc: 'Quran, Amma Para, Alif Ba & Duas' },
  { key: 'manageComputer', label: 'Computer Classes', desc: 'Manage Computer & Coding curriculum' },
  { key: 'manageDigitalTeacher', label: 'Digital Teacher', desc: 'Control AI Digital Teacher access' },
  { key: 'viewAuditLogs', label: 'Security Audit Logs', desc: 'Inspect login & change history' },
  { key: 'manageSecurity', label: 'Block / Security', desc: 'Block or unblock user accounts' },
  { key: 'manageSettings', label: 'App Settings', desc: 'Update registration & policy settings' },
];

function formatDateTime(ts?: number): string {
  if (!ts || !Number.isFinite(ts)) return 'Never';
  try {
    return new Date(ts).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export const SuperAdminDashboard: React.FC = () => {
  const {
    adminRole,
    adminPermissions,
    adminVerifiedEmail,
    adminVerifiedName,
    logoutAdminPortal,
    setActiveView,
    books,
    classrooms,
    studentProfiles,
    showToast,
    refreshPlatformSettings,
  } = useSchool();

  const isSuperAdmin = adminRole === 'super_admin';
  const can = useCallback(
    (perm: keyof AdminPermissions) => isSuperAdmin || Boolean(adminPermissions?.[perm]),
    [isSuperAdmin, adminPermissions]
  );

  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [overview, setOverview] = useState<SuperAdminOverviewPayload | null>(null);
  const [cloudUsers, setCloudUsers] = useState<CloudUserDirectoryEntry[]>([]);
  const [cloudUsersError, setCloudUsersError] = useState<string | null>(null);
  const [cloudUsersLoading, setCloudUsersLoading] = useState(false);
  const [cloudTotals, setCloudTotals] = useState<{ totalParents: number; totalStudents: number }>({
    totalParents: 0,
    totalStudents: 0,
  });

  // Manual User ID Account Creator State (no Gmail required)
  const [newUserFullName, setNewUserFullName] = useState('');
  const [newUserLoginId, setNewUserLoginId] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [showNewUserPass, setShowNewUserPass] = useState(false);
  const [newUserAccountType, setNewUserAccountType] = useState<CloudAccountType>('student');
  const [newUserGrade, setNewUserGrade] = useState<number>(1);
  const [userCreating, setUserCreating] = useState(false);
  const [userCreateError, setUserCreateError] = useState<string | null>(null);
  const [lastCreatedUser, setLastCreatedUser] = useState<{
    displayName: string;
    userId: string;
    accountType: CloudAccountType;
    grade: number;
    profileSaved: boolean;
  } | null>(null);

  // Create Admin Form State (Super Admin only)
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminStatus, setNewAdminStatus] = useState<AdminAccountStatus>('active');
  const [newAdminPerms, setNewAdminPerms] = useState<AdminPermissions>({
    ...DEFAULT_NORMAL_ADMIN_PERMISSIONS,
  });
  const [adminSaving, setAdminSaving] = useState(false);

  // Selected Admin for Permission / Login History Modal
  const [editingAdmin, setEditingAdmin] = useState<AdminAccountRecord | null>(null);
  const [editingPerms, setEditingPerms] = useState<AdminPermissions>({
    ...DEFAULT_NORMAL_ADMIN_PERMISSIONS,
  });
  const [historyAdmin, setHistoryAdmin] = useState<AdminAccountRecord | null>(null);

  // Security & User Search Filters
  const [userSearch, setUserSearch] = useState('');
  const [auditFilter, setAuditFilter] = useState<'all' | 'logins' | 'admin' | 'alerts'>('all');
  const [auditSearch, setAuditSearch] = useState('');
  const [blockEmailInput, setBlockEmailInput] = useState('');
  const [blockReasonInput, setBlockReasonInput] = useState('');
  const [blockSubmitting, setBlockSubmitting] = useState(false);

  // Settings Draft
  const [settingsDraft, setSettingsDraft] = useState<PlatformSecurityAndModuleSettings | null>(null);
  const [settingsSaving, setSettingsSaving] = useState(false);

  const loadCloudUsersDirectory = useCallback(async () => {
    if (!can('manageUsers')) return;
    setCloudUsersLoading(true);
    setCloudUsersError(null);
    try {
      const dir = await fetchAllCloudUsersForAdmin();
      setCloudUsers(dir.users);
      setCloudTotals({
        totalParents: dir.totalParents,
        totalStudents: dir.totalStudents,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setCloudUsersError(
        msg.toLowerCase().includes('permission')
          ? 'Firestore permission denied while reading Users directory. Make sure you are signed in with the verified Super Admin Gmail and latest Firestore rules are deployed.'
          : `Could not load cloud users directory: ${msg.slice(0, 180)}`
      );
    } finally {
      setCloudUsersLoading(false);
    }
  }, [can]);

  const loadAllLiveData = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      setErrorMsg(null);

      try {
        const token = await getFirebaseIdToken(false);
        if (!token) {
          setErrorMsg('Session expired. Please sign in again.');
          return;
        }

        const [overviewResult] = await Promise.allSettled([
          (async () => {
            const res = await fetch('/api/super-admin/overview', {
              method: 'GET',
              headers: { Authorization: `Bearer ${token}` },
            });
            const data = (await res.json().catch(() => ({}))) as {
              ok?: boolean;
              overview?: SuperAdminOverviewPayload;
              error?: string;
            };
            if (!res.ok || !data.ok || !data.overview) {
              throw new Error(data.error || 'Unable to load dashboard data from server.');
            }
            return data.overview;
          })(),
          loadCloudUsersDirectory(),
        ]);

        if (overviewResult.status === 'fulfilled') {
          let nextOverview = overviewResult.value;
          // Merge Normal Admin records stored in Firestore so admins always appear on Cloudflare static hosting too
          if (isSuperAdmin) {
            try {
              const cloudAdmins = await fetchAllCloudAdminsForAdmin();
              if (cloudAdmins.length > 0) {
                const byEmail = new Map<string, AdminAccountRecord>();
                for (const adm of nextOverview.admins) {
                  byEmail.set(adm.email.toLowerCase(), adm);
                }
                for (const ca of cloudAdmins) {
                  const key = ca.email.toLowerCase();
                  if (!byEmail.has(key)) {
                    byEmail.set(key, {
                      id: ca.id,
                      uid: ca.uid,
                      email: ca.email,
                      name: ca.name,
                      role: 'admin',
                      status: ca.status,
                      permissions: ca.permissions,
                      createdAt: ca.createdAt,
                      updatedAt: ca.updatedAt,
                      createdBy: ca.createdBy,
                      lastLoginAt: ca.lastLoginAt,
                      loginCount: ca.loginCount,
                      loginHistory: [],
                    });
                  }
                }
                const mergedAdmins = Array.from(byEmail.values());
                nextOverview = {
                  ...nextOverview,
                  admins: mergedAdmins,
                  stats: {
                    ...nextOverview.stats,
                    totalAdmins: mergedAdmins.length,
                    activeAdmins: mergedAdmins.filter((a) => a.status === 'active').length,
                    pendingAdmins: mergedAdmins.filter((a) => a.status === 'pending').length,
                    suspendedAdmins: mergedAdmins.filter((a) => a.status === 'suspended').length,
                    blockedAdmins: mergedAdmins.filter((a) => a.status === 'blocked').length,
                  },
                };
              }
            } catch {
              // keep server overview admins if Firestore admins read is unavailable
            }
          }
          setOverview(nextOverview);
          setSettingsDraft(nextOverview.settings);
        } else {
          setErrorMsg(
            overviewResult.reason instanceof Error
              ? overviewResult.reason.message
              : 'Network error while loading live dashboard telemetry.'
          );
        }
      } catch {
        setErrorMsg('Network error while loading live dashboard telemetry.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isSuperAdmin, loadCloudUsersDirectory]
  );

  useEffect(() => {
    void loadAllLiveData(false);
  }, [loadAllLiveData]);

  // --- Manual User ID Account Creation (No Gmail Required) ---
  const handleCreateUserIdAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!can('manageUsers') || userCreating) return;
    setUserCreateError(null);
    setLastCreatedUser(null);

    const cleanName = newUserFullName.trim();
    const cleanId = normalizeUserId(newUserLoginId);
    if (cleanName.length < 2) {
      setUserCreateError('Please enter full name (at least 2 characters).');
      return;
    }
    if (!isValidUserIdFormat(cleanId)) {
      setUserCreateError('User ID must be 3–40 characters using lowercase letters (a-z), numbers (0-9), ., _, or -.');
      return;
    }
    if (!newUserPassword || newUserPassword.length < 6) {
      setUserCreateError('Password must be at least 6 characters.');
      return;
    }

    setUserCreating(true);
    try {
      const outcome = await createManagedUserIdAccountByAdmin({
        fullName: cleanName,
        userId: cleanId,
        password: newUserPassword,
        accountType: newUserAccountType,
        activeGrade: newUserGrade,
      });

      await appendCloudSecurityAuditLog({
        actorRole: isSuperAdmin ? 'super_admin' : 'admin',
        eventType: 'admin_created_user_id',
        action: `Created User ID account @${outcome.userId} (${newUserAccountType})`,
        outcome: 'success',
        targetEmail: outcome.email,
        details: outcome.profileSaved
          ? `Created by admin with Firestore profile synced (Class ${newUserGrade}).`
          : `Auth account created; Firestore profile sync warning: ${(outcome.profileError || '').slice(0, 120)}`,
      }).catch(() => {});

      const newEntry: CloudUserDirectoryEntry = {
        uid: outcome.user.uid,
        email: outcome.email,
        displayName: outcome.displayName,
        studentName: outcome.displayName,
        activeGrade: newUserGrade,
        accountType: newUserAccountType,
        stars: 0,
        streakDays: 0,
        childrenCount: 0,
        children: [],
      };
      setCloudUsers((prev) => [newEntry, ...prev.filter((u) => u.uid !== newEntry.uid)]);
      setLastCreatedUser({
        displayName: outcome.displayName,
        userId: outcome.userId,
        accountType: newUserAccountType,
        grade: newUserGrade,
        profileSaved: outcome.profileSaved,
      });

      setNewUserFullName('');
      setNewUserLoginId('');
      setNewUserPassword('');
      if (!outcome.profileSaved) {
        setUserCreateError(
          `Login account @${outcome.userId} was created, but its directory profile failed to save (${outcome.profileError || 'Firestore error'}). The user can still log in once to auto-sync it.`
        );
      } else {
        showToast(`User ID @${outcome.userId} created and ready for login!`);
      }
      await loadCloudUsersDirectory();
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      const msg = err instanceof Error ? err.message : String(err);
      if (code === 'auth/email-already-in-use') {
        setUserCreateError(
          `User ID "@${cleanId}" already exists in Firebase Auth. Choose a different ID, or if it isn't listed below, have the user sign in once to auto-sync their profile.`
        );
      } else if (code === 'auth/weak-password') {
        setUserCreateError('Password must be at least 6 characters.');
      } else if (code === 'auth/operation-not-allowed') {
        setUserCreateError('Email/Password provider is disabled in Firebase Authentication Console.');
      } else if (code === 'auth/network-request-failed') {
        setUserCreateError('Network error. Please check internet connection and try again.');
      } else {
        setUserCreateError(`Could not create User ID account (${code || msg.slice(0, 120)}).`);
      }
    } finally {
      setUserCreating(false);
    }
  };

  // --- Super Admin Actions ---
  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    setAdminSaving(true);
    try {
      const token = await getFirebaseIdToken(true);
      if (!token) throw new Error('Authentication expired.');
      const cleanEmail = newAdminEmail.trim().toLowerCase();
      const cleanName = newAdminName.trim();
      const res = await fetch('/api/super-admin/admins', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: cleanEmail,
          name: cleanName,
          status: newAdminStatus,
          permissions: newAdminPerms,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        admin?: AdminAccountRecord;
        error?: string;
      };

      let targetAdmin: AdminAccountRecord | null = data.ok && data.admin ? data.admin : null;

      // On static Cloudflare Workers hosting (501), persist directly to Firestore (strictly Super Admin only rule)
      if (!targetAdmin && res.status === 501) {
        const localId = `adm_${cleanEmail.replace(/[^a-z0-9]/g, '_').slice(0, 48)}`;
        const nowTs = Date.now();
        await syncAdminRecordToFirestore({
          id: localId,
          email: cleanEmail,
          name: cleanName,
          status: newAdminStatus,
          permissions: newAdminPerms,
          createdBy: adminVerifiedEmail || 'owner',
          loginCount: 0,
        });
        targetAdmin = {
          id: localId,
          email: cleanEmail,
          name: cleanName,
          role: 'admin',
          status: newAdminStatus,
          permissions: { ...newAdminPerms },
          createdAt: nowTs,
          updatedAt: nowTs,
          createdBy: adminVerifiedEmail || 'owner',
          loginCount: 0,
          loginHistory: [],
        };
      } else if (!targetAdmin) {
        showToast(data.error || 'Unable to create Admin.');
        return;
      } else {
        await syncAdminRecordToFirestore({
          id: targetAdmin.id,
          uid: targetAdmin.uid,
          email: targetAdmin.email,
          name: targetAdmin.name,
          status: targetAdmin.status,
          permissions: targetAdmin.permissions,
          createdBy: targetAdmin.createdBy,
          loginCount: targetAdmin.loginCount,
        }).catch(() => {});
      }

      await appendCloudSecurityAuditLog({
        actorRole: 'super_admin',
        eventType: 'admin_created',
        action: `Created Admin ${targetAdmin.email} (${targetAdmin.status})`,
        outcome: 'success',
        targetEmail: targetAdmin.email,
        details: `Approved/created by App Owner with role=admin.`,
      }).catch(() => {});

      setNewAdminEmail('');
      setNewAdminName('');
      setNewAdminStatus('active');
      setNewAdminPerms({ ...DEFAULT_NORMAL_ADMIN_PERMISSIONS });
      showToast(`Admin ${targetAdmin.email} saved securely.`);
      await loadAllLiveData(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to create Admin.');
    } finally {
      setAdminSaving(false);
    }
  };

  const handleUpdateAdminStatus = async (admin: AdminAccountRecord, status: AdminAccountStatus) => {
    if (!isSuperAdmin || admin.role === 'super_admin') return;
    try {
      const token = await getFirebaseIdToken(true);
      if (!token) return;
      const res = await fetch(`/api/super-admin/admins/${encodeURIComponent(admin.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        admin?: AdminAccountRecord;
        error?: string;
      };
      if (res.status === 501) {
        await syncAdminRecordToFirestore({
          id: admin.id,
          uid: admin.uid,
          email: admin.email,
          name: admin.name,
          status,
          permissions: admin.permissions,
          createdBy: admin.createdBy,
          loginCount: admin.loginCount,
        });
      } else if (!res.ok || !data.ok || !data.admin) {
        showToast(data.error || 'Unable to update Admin status.');
        return;
      } else {
        await syncAdminRecordToFirestore({
          id: data.admin.id,
          uid: data.admin.uid,
          email: data.admin.email,
          name: data.admin.name,
          status: data.admin.status,
          permissions: data.admin.permissions,
          createdBy: data.admin.createdBy,
          loginCount: data.admin.loginCount,
        }).catch(() => {});
      }

      showToast(`Admin status updated to ${status}.`);
      await loadAllLiveData(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update Admin status.');
    }
  };

  const handleSaveAdminPermissions = async () => {
    if (!isSuperAdmin || !editingAdmin || editingAdmin.role === 'super_admin') return;
    setAdminSaving(true);
    try {
      const token = await getFirebaseIdToken(true);
      if (!token) return;
      const res = await fetch(`/api/super-admin/admins/${encodeURIComponent(editingAdmin.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ permissions: editingPerms }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        admin?: AdminAccountRecord;
        error?: string;
      };
      if (res.status === 501) {
        await syncAdminRecordToFirestore({
          id: editingAdmin.id,
          uid: editingAdmin.uid,
          email: editingAdmin.email,
          name: editingAdmin.name,
          status: editingAdmin.status,
          permissions: editingPerms,
          createdBy: editingAdmin.createdBy,
          loginCount: editingAdmin.loginCount,
        });
      } else if (!res.ok || !data.ok || !data.admin) {
        showToast(data.error || 'Unable to save permissions.');
        return;
      } else {
        await syncAdminRecordToFirestore({
          id: data.admin.id,
          uid: data.admin.uid,
          email: data.admin.email,
          name: data.admin.name,
          status: data.admin.status,
          permissions: data.admin.permissions,
          createdBy: data.admin.createdBy,
          loginCount: data.admin.loginCount,
        }).catch(() => {});
      }

      const savedName = data.admin?.name || editingAdmin.name;
      setEditingAdmin(null);
      showToast(`Permissions saved for ${savedName}.`);
      await loadAllLiveData(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save permissions.');
    } finally {
      setAdminSaving(false);
    }
  };

  const handleDeleteAdmin = async (admin: AdminAccountRecord) => {
    if (!isSuperAdmin || admin.role === 'super_admin') return;
    try {
      const token = await getFirebaseIdToken(true);
      if (!token) return;
      const res = await fetch(`/api/super-admin/admins/${encodeURIComponent(admin.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.status === 501) {
        await deleteCloudAdminRecord(admin.uid || admin.id);
      } else if (!res.ok || !data.ok) {
        showToast(data.error || 'Unable to delete Admin.');
        return;
      } else {
        await deleteCloudAdminRecord(admin.uid || admin.id).catch(() => {});
      }

      showToast(`Admin ${admin.email} removed.`);
      await loadAllLiveData(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete Admin.');
    }
  };

  const handleBlockAccount = async (email: string, reason: string, uid?: string, displayName?: string) => {
    if (!can('manageSecurity')) return;
    setBlockSubmitting(true);
    try {
      const token = await getFirebaseIdToken(true);
      if (!token) return;
      const res = await fetch('/api/super-admin/blocked-accounts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          uid,
          displayName,
          reason: reason.trim() || 'Blocked by administrator',
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        record?: { id: string; uid?: string; email: string; reason: string; blockedBy: string; active: boolean };
        error?: string;
      };
      if (!res.ok || !data.ok || !data.record) {
        showToast(data.error || 'Unable to block account.');
        return;
      }

      await syncBlockedAccountToFirestore(data.record).catch(() => {});
      setBlockEmailInput('');
      setBlockReasonInput('');
      showToast(`Account ${data.record.email} blocked.`);
      await loadAllLiveData(true);
    } finally {
      setBlockSubmitting(false);
    }
  };

  const handleUnblockAccount = async (blockId: string, email: string, uid?: string) => {
    if (!can('manageSecurity')) return;
    const token = await getFirebaseIdToken(true);
    if (!token) return;
    const res = await fetch(`/api/super-admin/blocked-accounts/${encodeURIComponent(blockId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      showToast(data.error || 'Unable to unblock account.');
      return;
    }
    await syncBlockedAccountToFirestore({
      id: blockId,
      uid,
      email,
      reason: 'Unblocked',
      blockedBy: adminVerifiedEmail || 'owner',
      active: false,
    }).catch(() => {});
    showToast(`Account ${email} restored.`);
    await loadAllLiveData(true);
  };

  const handleSaveSettings = async (nextSettings: PlatformSecurityAndModuleSettings) => {
    if (!can('manageSettings')) return;
    setSettingsSaving(true);
    try {
      const token = await getFirebaseIdToken(true);
      if (!token) return;
      const res = await fetch('/api/super-admin/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(nextSettings),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        settings?: PlatformSecurityAndModuleSettings;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.settings) {
        showToast(data.error || 'Unable to save platform settings.');
        return;
      }

      await saveCloudPlatformSettings({
        allowStudentRegistration: data.settings.allowStudentRegistration,
        allowParentRegistration: data.settings.allowParentRegistration,
        requireEmailVerification: data.settings.requireEmailVerification,
        maxFailedLoginAttempts: data.settings.maxFailedLoginAttempts,
        lockoutDurationMinutes: data.settings.lockoutDurationMinutes,
        minPasswordLength: data.settings.minPasswordLength,
        requireStrongPasswordSymbol: data.settings.requireStrongPasswordSymbol,
        maintenanceMode: data.settings.maintenanceMode,
        updatedBy: data.settings.updatedBy,
      }).catch(() => {});

      setSettingsDraft(data.settings);
      await refreshPlatformSettings();
      showToast('Platform security & module settings saved.');
      await loadAllLiveData(true);
    } finally {
      setSettingsSaving(false);
    }
  };

  // Filtered Users & Audit Logs (100% real records)
  const filteredCloudUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return cloudUsers;
    return cloudUsers.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        formatAccountIdentifier(u.email).toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        u.studentName.toLowerCase().includes(q) ||
        u.children.some((c) => c.name.toLowerCase().includes(q) || c.loginId.toLowerCase().includes(q))
    );
  }, [cloudUsers, userSearch]);

  const filteredAuditLogs = useMemo(() => {
    const logs = overview?.auditLogs || [];
    const q = auditSearch.trim().toLowerCase();
    return logs.filter((entry) => {
      if (auditFilter === 'logins' && !entry.eventType.includes('login')) return false;
      if (auditFilter === 'admin' && !entry.eventType.includes('admin') && !entry.eventType.includes('settings'))
        return false;
      if (
        auditFilter === 'alerts' &&
        entry.outcome === 'success' &&
        !entry.eventType.includes('blocked') &&
        !entry.eventType.includes('unauthorized') &&
        !entry.eventType.includes('escalation')
      ) {
        return false;
      }
      if (!q) return true;
      return (
        entry.actorEmail.toLowerCase().includes(q) ||
        entry.action.toLowerCase().includes(q) ||
        entry.details.toLowerCase().includes(q) ||
        (entry.targetEmail || '').toLowerCase().includes(q)
      );
    });
  }, [overview?.auditLogs, auditFilter, auditSearch]);

  // Real counts combining Cloud Firestore directory + local active workspace records
  const totalParentsReal = Math.max(cloudTotals.totalParents, cloudUsers.length > 0 ? cloudTotals.totalParents : 0);
  const totalStudentsReal = Math.max(cloudTotals.totalStudents, studentProfiles.length);
  const realBooksCount = books.filter((b) => b.status !== 'archived' && !b.id.startsWith('book_starter_')).length;

  const navTabs: Array<{ id: DashboardTab; label: string; icon: React.ComponentType<{ className?: string }>; visible: boolean }> = [
    { id: 'overview', label: 'Overview', icon: Activity, visible: true },
    { id: 'admins', label: 'Admin Management', icon: UserCog, visible: isSuperAdmin },
    { id: 'users', label: 'Students & Parents', icon: Users, visible: can('manageUsers') },
    {
      id: 'content',
      label: 'Academic Modules',
      icon: Layers,
      visible:
        can('manageClasses') ||
        can('manageBooks') ||
        can('manageIslamic') ||
        can('manageComputer') ||
        can('manageDigitalTeacher'),
    },
    { id: 'security', label: 'Security & Audit', icon: ShieldAlert, visible: can('viewAuditLogs') || can('manageSecurity') },
    { id: 'settings', label: 'App Settings', icon: Settings, visible: can('manageSettings') },
  ];

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 pb-8">
      {/* Executive Header Strip */}
      <section className="mss-glass-card rounded-3xl border border-[#BDC9C6]/70 p-5 sm:p-6 dark:border-[#3E4947]/80">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold uppercase tracking-wider text-[#005F56] dark:text-[#7DD6C9]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" />
                {isSuperAdmin ? 'SUPER ADMIN · APP OWNER MASTER CONTROL' : 'AUTHORIZED ADMIN PORTAL'}
              </span>
              <span aria-hidden="true" className="text-[#BDC9C6] dark:text-[#3E4947]">
                |
              </span>
              <span className="font-mono-num text-[#45645F] dark:text-[#889390]">
                Super Admins: {overview?.superAdminCount ?? 1}
              </span>
            </div>
            <h1 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-[#171D1C] sm:text-3xl dark:text-white">
              MY SMART SCHOOL — {isSuperAdmin ? 'Master Command Dashboard' : 'Admin Workspace'}
            </h1>
            <p className="mt-1 text-xs text-[#45645F] dark:text-[#889390]">
              Verified Session: <span className="font-semibold text-[#171D1C] dark:text-[#DFE3E1]">{adminVerifiedName || 'Owner'}</span>{' '}
              (<span className="font-mono-num">{adminVerifiedEmail}</span>)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={refreshing}
              onClick={() => void loadAllLiveData(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#BDC9C6] bg-white px-3.5 py-2 text-xs font-semibold text-[#171D1C] transition hover:bg-[#EBEFED] disabled:opacity-60 dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-[#DFE3E1] dark:hover:bg-[#262B2A]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh Live Data</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('dashboard')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#BDC9C6] bg-white px-3.5 py-2 text-xs font-semibold text-[#171D1C] transition hover:bg-[#EBEFED] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-[#DFE3E1] dark:hover:bg-[#262B2A]"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              <span>School View</span>
            </button>
            <button
              type="button"
              onClick={() => void logoutAdminPortal()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#844229] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#6E3621] dark:bg-[#FFB59C] dark:text-[#561F09]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out Portal</span>
            </button>
          </div>
        </div>

        {/* Clean Tab Bar */}
        <div className="mt-5 flex flex-wrap gap-1.5 border-t border-[#BDC9C6]/55 pt-4 dark:border-[#3E4947]">
          {navTabs
            .filter((t) => t.visible)
            .map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                    active
                      ? 'bg-[#005F56] text-white shadow-xs dark:bg-[#7DD6C9] dark:text-[#003732]'
                      : 'text-[#3E4947] hover:bg-[#EBEFED] hover:text-[#171D1C] dark:text-[#BDC9C6] dark:hover:bg-[#262B2A]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
        </div>
      </section>

      {errorMsg && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-xs font-semibold text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading && !overview ? (
        <div className="mss-glass-card flex min-h-[260px] items-center justify-center rounded-3xl border border-[#BDC9C6]/70 dark:border-[#3E4947]">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-[#005F56] dark:text-[#7DD6C9]">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>Loading verified platform telemetry...</span>
          </div>
        </div>
      ) : (
        <>
          {/* ================================================================= */}
          {/* TAB 1: LIVE OVERVIEW & METRICS (100% Real Data — Zero Fake Stats) */}
          {/* ================================================================= */}
          {activeTab === 'overview' && overview && (
            <div className="space-y-6">
              {/* Primary KPI Strip */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
                {[
                  { label: 'Total Students', value: totalStudentsReal, sub: 'Registered' },
                  { label: 'Total Parents', value: totalParentsReal, sub: 'Cloud Families' },
                  {
                    label: 'Total Admins',
                    value: overview.stats.totalAdmins,
                    sub: `${overview.stats.activeAdmins} Active`,
                  },
                  { label: 'Online Users', value: overview.stats.onlineUsersCount, sub: 'Active Now' },
                  {
                    label: 'Login Activity',
                    value: overview.stats.totalLoginActivity,
                    sub: `${overview.stats.successfulLogins24h} in 24h`,
                  },
                  {
                    label: 'Failed Logins',
                    value: overview.stats.failedLoginAttempts,
                    sub: `${overview.stats.unauthorizedAttempts} Blocked`,
                  },
                  { label: 'Blocked Accounts', value: overview.stats.blockedAccountsCount, sub: 'Enforced' },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="mss-glass-card rounded-2xl border border-[#BDC9C6]/70 p-4 dark:border-[#3E4947]"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#45645F] dark:text-[#889390]">
                      {kpi.label}
                    </p>
                    <p className="mt-2 font-display font-mono-num text-2xl font-extrabold text-[#171D1C] dark:text-white">
                      {kpi.value}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-[#6E7977] dark:text-[#889390]">
                      {kpi.sub}
                    </p>
                  </div>
                ))}
              </div>

              {/* Two-Column Operational Split */}
              <div className="grid gap-6 lg:grid-cols-12">
                {/* Online Active Sessions + Recent Login Activity */}
                <div className="mss-glass-card rounded-3xl border border-[#BDC9C6]/70 p-5 lg:col-span-7 dark:border-[#3E4947]">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-bold text-[#171D1C] dark:text-white">
                      Recent Login Activity
                    </h2>
                    <span className="font-mono-num text-xs font-semibold text-[#45645F] dark:text-[#889390]">
                      {overview.recentLogins.length} recorded
                    </span>
                  </div>

                  {overview.recentLogins.length === 0 ? (
                    <p className="mt-4 text-xs text-[#6E7977] dark:text-[#889390]">
                      No login events recorded yet. Real authentication events appear here immediately.
                    </p>
                  ) : (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#BDC9C6]/60 text-[11px] uppercase tracking-wider text-[#45645F] dark:border-[#3E4947] dark:text-[#889390]">
                            <th className="py-2 pr-3">Account</th>
                            <th className="py-2 pr-3">Portal</th>
                            <th className="py-2 pr-3">Outcome</th>
                            <th className="py-2 text-right">Time</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#BDC9C6]/40 dark:divide-[#3E4947]/60">
                          {overview.recentLogins.slice(0, 12).map((item) => (
                            <tr key={item.id}>
                              <td className="py-2.5 pr-3">
                                <p className="font-semibold text-[#171D1C] dark:text-[#DFE3E1]">
                                  {item.email}
                                </p>
                                {item.reason && (
                                  <p className="text-[11px] text-[#6E7977] dark:text-[#889390]">
                                    {item.reason}
                                  </p>
                                )}
                              </td>
                              <td className="py-2.5 pr-3 font-medium capitalize text-[#3E4947] dark:text-[#BDC9C6]">
                                {item.portal.replace('_', ' ')}
                              </td>
                              <td className="py-2.5 pr-3">
                                <span
                                  className={`font-bold uppercase tracking-wide ${
                                    item.outcome === 'success'
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : 'text-rose-700 dark:text-rose-400'
                                  }`}
                                >
                                  {item.outcome}
                                </span>
                              </td>
                              <td className="py-2.5 text-right font-mono-num text-[11px] text-[#6E7977] dark:text-[#889390]">
                                {formatDateTime(item.timestamp)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Right Column: Live Online Users & 5-Pillar Security Posture */}
                <div className="space-y-6 lg:col-span-5">
                  <div className="mss-glass-card rounded-3xl border border-[#BDC9C6]/70 p-5 dark:border-[#3E4947]">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-base font-bold text-[#171D1C] dark:text-white">
                        Online Users (5-min Window)
                      </h2>
                      <span className="font-mono-num text-xs font-bold text-[#005F56] dark:text-[#7DD6C9]">
                        {overview.onlineUsers.length} online
                      </span>
                    </div>
                    {overview.onlineUsers.length === 0 ? (
                      <p className="mt-3 text-xs text-[#6E7977] dark:text-[#889390]">
                        No active sessions detected in the last 5 minutes.
                      </p>
                    ) : (
                      <ul className="mt-3 divide-y divide-[#BDC9C6]/45 text-xs dark:divide-[#3E4947]">
                        {overview.onlineUsers.map((u) => (
                          <li key={u.sessionKey} className="flex items-center justify-between gap-3 py-2.5">
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[#171D1C] dark:text-white">{u.name}</p>
                              <p className="truncate font-mono-num text-[11px] text-[#6E7977] dark:text-[#889390]">
                                {u.email}
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="font-bold uppercase text-[#005F56] dark:text-[#7DD6C9]">
                                {u.role.replace('_', ' ')}
                              </p>
                              <p className="font-mono-num text-[10px] text-[#6E7977] dark:text-[#889390]">
                                {u.activeView || 'active'}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="mss-glass-card rounded-3xl border border-[#BDC9C6]/70 p-5 dark:border-[#3E4947]">
                    <h2 className="font-display text-base font-bold text-[#171D1C] dark:text-white">
                      5-Pillar Security Architecture
                    </h2>
                    <ul className="mt-3 space-y-2.5 text-xs text-[#3E4947] dark:text-[#BDC9C6]">
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#005F56] dark:text-[#7DD6C9]" />
                        <span>
                          <strong>Login Attempt Protection:</strong> Max {overview.settings.maxFailedLoginAttempts}{' '}
                          attempts · {overview.settings.lockoutDurationMinutes} min lockout
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#005F56] dark:text-[#7DD6C9]" />
                        <span>
                          <strong>Strong Password Policy:</strong> Min {overview.settings.minPasswordLength} chars ·
                          scrypt/PBKDF2 hashing & recovery
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#005F56] dark:text-[#7DD6C9]" />
                        <span>
                          <strong>Server-Side Validation:</strong> Cryptographic session verification on every
                          admin endpoint
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#005F56] dark:text-[#7DD6C9]" />
                        <span>
                          <strong>Sanitized Error Responses:</strong> Database & internal stack traces stripped
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#005F56] dark:text-[#7DD6C9]" />
                        <span>
                          <strong>Access Security Rules:</strong> Protected 3-tier RBAC & append-only audit logs
                        </span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 2: ADMIN MANAGEMENT (STRICTLY SUPER ADMIN ONLY)               */}
          {/* ================================================================= */}
          {activeTab === 'admins' && isSuperAdmin && overview && (
            <div className="space-y-6">
              {/* Summary Metrics */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: 'Total Admins', value: overview.stats.totalAdmins },
                  { label: 'Active Admins', value: overview.stats.activeAdmins },
                  { label: 'Pending / Suspended', value: overview.stats.pendingAdmins + overview.stats.suspendedAdmins },
                  { label: 'Blocked Admins', value: overview.stats.blockedAdmins },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="mss-glass-card rounded-2xl border border-[#BDC9C6]/70 p-4 dark:border-[#3E4947]"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#45645F] dark:text-[#889390]">
                      {m.label}
                    </p>
                    <p className="mt-1.5 font-display font-mono-num text-2xl font-extrabold text-[#171D1C] dark:text-white">
                      {m.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Add / Approve New Normal Admin Form */}
              <form
                onSubmit={(e) => void handleCreateAdmin(e)}
                className="mss-glass-card rounded-3xl border border-[#BDC9C6]/70 p-5 sm:p-6 dark:border-[#3E4947]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#171D1C] dark:text-white">
                      Approve / Create Normal Admin Account
                    </h2>
                    <p className="mt-0.5 text-xs text-[#45645F] dark:text-[#889390]">
                      Normal Admins can only operate within the permissions you grant below. They can never modify the
                      Super Admin or upgrade their own role.
                    </p>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-[#005F56] dark:text-[#7DD6C9]">
                    Default Super Admin Count: {overview.superAdminCount} (Locked)
                  </span>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#3E4947] dark:text-[#BDC9C6]">
                      Admin Verified Gmail
                    </label>
                    <input
                      type="email"
                      required
                      value={newAdminEmail}
                      onChange={(e) => setNewAdminEmail(e.target.value)}
                      placeholder="admin@gmail.com"
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-[#BDC9C6] bg-white px-3 py-2 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3E4947] dark:text-[#BDC9C6]">
                      Admin Full Name
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      value={newAdminName}
                      onChange={(e) => setNewAdminName(e.target.value)}
                      placeholder="e.g., Sita Sharma"
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-[#BDC9C6] bg-white px-3 py-2 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3E4947] dark:text-[#BDC9C6]">
                      Initial Status
                    </label>
                    <select
                      value={newAdminStatus}
                      onChange={(e) => setNewAdminStatus(e.target.value as AdminAccountStatus)}
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-[#BDC9C6] bg-white px-3 py-2 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
                    >
                      <option value="active">Active (Approved)</option>
                      <option value="pending">Pending Approval</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </div>
                </div>

                {/* Permission Checkboxes */}
                <div className="mt-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#45645F] dark:text-[#889390]">
                    Assigned Permissions
                  </p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {PERMISSION_META.map((p) => (
                      <label
                        key={p.key}
                        className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#BDC9C6]/65 bg-white/70 p-2.5 text-xs transition hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]/80"
                      >
                        <input
                          type="checkbox"
                          checked={newAdminPerms[p.key]}
                          onChange={(e) =>
                            setNewAdminPerms((prev) => ({ ...prev, [p.key]: e.target.checked }))
                          }
                          className="mt-0.5 h-4 w-4 accent-[#005F56]"
                        />
                        <span>
                          <span className="block font-bold text-[#171D1C] dark:text-white">{p.label}</span>
                          <span className="text-[11px] text-[#6E7977] dark:text-[#889390]">{p.desc}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={adminSaving}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#005F56] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#004A43] disabled:opacity-60 dark:bg-[#7DD6C9] dark:text-[#003732]"
                  >
                    {adminSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    <span>Approve & Create Admin</span>
                  </button>
                </div>
              </form>

              {/* Admin Directory Table */}
              <div className="mss-glass-card rounded-3xl border border-[#BDC9C6]/70 p-5 sm:p-6 dark:border-[#3E4947]">
                <h2 className="font-display text-base font-bold text-[#171D1C] dark:text-white">
                  All Admin Accounts ({overview.admins.length})
                </h2>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#BDC9C6]/60 text-[11px] uppercase tracking-wider text-[#45645F] dark:border-[#3E4947] dark:text-[#889390]">
                        <th className="py-2.5 pr-3">Admin Name & Gmail</th>
                        <th className="py-2.5 pr-3">Role</th>
                        <th className="py-2.5 pr-3">Status</th>
                        <th className="py-2.5 pr-3">Created</th>
                        <th className="py-2.5 pr-3">Last Login</th>
                        <th className="py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#BDC9C6]/45 dark:divide-[#3E4947]">
                      {overview.admins.map((adm) => {
                        const isOwnerRow = adm.role === 'super_admin';
                        return (
                          <tr key={adm.id}>
                            <td className="py-3 pr-3">
                              <p className="font-bold text-[#171D1C] dark:text-white">{adm.name}</p>
                              <p className="font-mono-num text-[11px] text-[#45645F] dark:text-[#889390]">
                                {adm.email}
                              </p>
                            </td>
                            <td className="py-3 pr-3">
                              <span
                                className={`font-bold uppercase tracking-wide ${
                                  isOwnerRow
                                    ? 'text-[#005F56] dark:text-[#7DD6C9]'
                                    : 'text-[#3E4947] dark:text-[#BDC9C6]'
                                }`}
                              >
                                {isOwnerRow ? 'Super Admin (Owner)' : 'Normal Admin'}
                              </span>
                            </td>
                            <td className="py-3 pr-3">
                              <span
                                className={`font-bold uppercase ${
                                  adm.status === 'active'
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : adm.status === 'pending'
                                      ? 'text-amber-700 dark:text-amber-400'
                                      : 'text-rose-700 dark:text-rose-400'
                                }`}
                              >
                                {adm.status}
                              </span>
                            </td>
                            <td className="py-3 pr-3 font-mono-num text-[11px] text-[#6E7977] dark:text-[#889390]">
                              {formatDateTime(adm.createdAt)}
                            </td>
                            <td className="py-3 pr-3 font-mono-num text-[11px] text-[#6E7977] dark:text-[#889390]">
                              {formatDateTime(adm.lastLoginAt)} ({adm.loginCount})
                            </td>
                            <td className="py-3 text-right">
                              <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setHistoryAdmin(adm)}
                                  className="rounded-lg border border-[#BDC9C6] px-2.5 py-1 text-[11px] font-semibold text-[#171D1C] hover:bg-[#EBEFED] dark:border-[#3E4947] dark:text-[#DFE3E1] dark:hover:bg-[#262B2A]"
                                >
                                  History
                                </button>
                                {!isOwnerRow ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingAdmin(adm);
                                        setEditingPerms({ ...adm.permissions });
                                      }}
                                      className="rounded-lg border border-[#005F56]/40 px-2.5 py-1 text-[11px] font-semibold text-[#005F56] hover:bg-[#005F56]/10 dark:border-[#7DD6C9]/40 dark:text-[#7DD6C9]"
                                    >
                                      Permissions
                                    </button>
                                    {adm.status !== 'active' ? (
                                      <button
                                        type="button"
                                        onClick={() => void handleUpdateAdminStatus(adm, 'active')}
                                        className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                                      >
                                        Approve
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => void handleUpdateAdminStatus(adm, 'suspended')}
                                        className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
                                      >
                                        Suspend
                                      </button>
                                    )}
                                    {adm.status !== 'blocked' && (
                                      <button
                                        type="button"
                                        onClick={() => void handleUpdateAdminStatus(adm, 'blocked')}
                                        className="rounded-lg bg-rose-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-800"
                                      >
                                        Block
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => void handleDeleteAdmin(adm)}
                                      className="inline-flex items-center rounded-lg border border-rose-300 p-1.5 text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/40"
                                      title="Delete Admin"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#005F56] dark:text-[#7DD6C9]">
                                    <Lock className="h-3 w-3" /> Protected Owner
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 3: REAL REGISTERED PARENTS & STUDENTS                         */}
          {/* ================================================================= */}
          {activeTab === 'users' && can('manageUsers') && (
            <div className="space-y-6">
              {/* Manual Non-Gmail User ID Account Creator */}
              <form
                onSubmit={(e) => void handleCreateUserIdAccount(e)}
                className="mss-glass-card rounded-3xl border border-[#BDC9C6]/70 p-5 sm:p-6 dark:border-[#3E4947]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#171D1C] dark:text-white">
                      <UserPlus className="h-4.5 w-4.5 text-[#005F56] dark:text-[#7DD6C9]" />
                      <span>Create User ID Account (No Gmail Required)</span>
                    </h2>
                    <p className="mt-0.5 text-xs text-[#45645F] dark:text-[#889390]">
                      Creates a real loginable User ID & password directly in Firebase Auth & Firestore. The user can
                      log in unlimited times from PC, Mobile, Web, APK, or EXE.
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <div>
                    <label className="block text-xs font-semibold text-[#3E4947] dark:text-[#BDC9C6]">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      value={newUserFullName}
                      onChange={(e) => {
                        setNewUserFullName(e.target.value);
                        setUserCreateError(null);
                      }}
                      placeholder="e.g., Rahul Yadav"
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-[#BDC9C6] bg-white px-3 py-2 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3E4947] dark:text-[#BDC9C6]">
                      User ID (a-z, 0-9, . _ -)
                    </label>
                    <input
                      type="text"
                      required
                      autoCapitalize="none"
                      autoCorrect="off"
                      value={newUserLoginId}
                      onChange={(e) => {
                        setNewUserLoginId(e.target.value.toLowerCase().replace(/^@+/, '').replace(/\s+/g, ''));
                        setUserCreateError(null);
                      }}
                      placeholder="e.g., rahul01"
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-[#BDC9C6] bg-white px-3 py-2 text-sm font-mono-num outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3E4947] dark:text-[#BDC9C6]">
                      Password (min 6)
                    </label>
                    <div className="relative mt-1">
                      <input
                        type={showNewUserPass ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={newUserPassword}
                        onChange={(e) => {
                          setNewUserPassword(e.target.value);
                          setUserCreateError(null);
                        }}
                        placeholder="Min 6 characters"
                        className="min-h-[42px] w-full rounded-xl border border-[#BDC9C6] bg-white py-2 pl-3 pr-9 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
                      />
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => setShowNewUserPass((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6E7977]"
                      >
                        {showNewUserPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3E4947] dark:text-[#BDC9C6]">
                      Account Type
                    </label>
                    <select
                      value={newUserAccountType}
                      onChange={(e) => setNewUserAccountType(e.target.value as CloudAccountType)}
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-[#BDC9C6] bg-white px-3 py-2 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
                    >
                      <option value="student">Student</option>
                      <option value="parent">Parent</option>
                      <option value="general">General / Personal</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3E4947] dark:text-[#BDC9C6]">
                      Class / Grade
                    </label>
                    <select
                      value={newUserGrade}
                      onChange={(e) => setNewUserGrade(Number(e.target.value))}
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-[#BDC9C6] bg-white px-3 py-2 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((g) => (
                        <option key={g} value={g}>
                          Class {g}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {userCreateError && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{userCreateError}</span>
                  </div>
                )}

                {lastCreatedUser && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>
                        Created <strong>{lastCreatedUser.displayName}</strong> · User ID:{' '}
                        <strong className="font-mono-num">@{lastCreatedUser.userId}</strong> ({lastCreatedUser.accountType}, Class {lastCreatedUser.grade}).
                        Share the User ID & password with the user to sign in under &quot;User ID Login&quot;.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(lastCreatedUser.userId);
                        showToast(`Copied User ID: ${lastCreatedUser.userId}`);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-400 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 dark:bg-[#1C201F] dark:text-emerald-300"
                    >
                      <Copy className="h-3 w-3" /> Copy ID
                    </button>
                  </div>
                )}

                <div className="mt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={userCreating}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#005F56] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#004A43] disabled:opacity-60 dark:bg-[#7DD6C9] dark:text-[#003732]"
                  >
                    {userCreating ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
                    <span>Create User ID Account</span>
                  </button>
                </div>
              </form>

              <div className="mss-glass-card rounded-3xl border border-[#BDC9C6]/70 p-5 sm:p-6 dark:border-[#3E4947]">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#171D1C] dark:text-white">
                      Registered Cloud Families & Students ({cloudUsers.length})
                    </h2>
                    <p className="mt-0.5 text-xs text-[#45645F] dark:text-[#889390]">
                      Live directory from Firestore. User ID & Gmail accounts remain strictly isolated from each other.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative w-full sm:w-64">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7977]" />
                      <input
                        type="text"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="Search name, User ID, Gmail, Child ID..."
                        className="min-h-[40px] w-full rounded-xl border border-[#BDC9C6] bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={cloudUsersLoading}
                      onClick={() => void loadCloudUsersDirectory()}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#BDC9C6] bg-white px-3 py-2 text-xs font-semibold text-[#171D1C] hover:bg-[#EBEFED] disabled:opacity-60 dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-[#DFE3E1]"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${cloudUsersLoading ? 'animate-spin' : ''}`} />
                      <span>Refresh</span>
                    </button>
                  </div>
                </div>

                {cloudUsersError && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{cloudUsersError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void loadCloudUsersDirectory()}
                      className="rounded-lg border border-amber-400 px-2.5 py-1 text-[11px] font-bold hover:bg-amber-100 dark:hover:bg-amber-900/50"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {cloudUsersLoading && cloudUsers.length === 0 ? (
                  <div className="mt-5 flex items-center gap-2 text-xs font-medium text-[#45645F] dark:text-[#889390]">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Loading registered User ID & Gmail accounts from Firestore...</span>
                  </div>
                ) : filteredCloudUsers.length === 0 ? (
                  <p className="mt-5 text-xs text-[#6E7977] dark:text-[#889390]">
                    No cloud-synced parent/student profiles matched yet. Create a User ID above or have users sign up
                    with User ID / Gmail and they will appear here automatically.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[720px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#BDC9C6]/60 text-[11px] uppercase tracking-wider text-[#45645F] dark:border-[#3E4947] dark:text-[#889390]">
                          <th className="py-2.5 pr-3">Account / ID</th>
                          <th className="py-2.5 pr-3">Type · Method</th>
                          <th className="py-2.5 pr-3">Children / Students</th>
                          <th className="py-2.5 pr-3">Grade · Stars</th>
                          {can('manageSecurity') && <th className="py-2.5 text-right">Actions</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#BDC9C6]/45 dark:divide-[#3E4947]">
                        {filteredCloudUsers.map((u) => {
                          const isUserIdAcc = isUserIdAuthEmail(u.email);
                          const displayIdentifier = formatAccountIdentifier(u.email);
                          const isOwnerEmail = u.email.toLowerCase() === (overview?.ownerEmail || '').toLowerCase();
                          const isBlocked = overview?.blockedAccounts.some(
                            (b) => b.active && b.email.toLowerCase() === u.email.toLowerCase()
                          );
                          return (
                            <tr key={u.uid}>
                              <td className="py-3 pr-3">
                                <p className="font-bold text-[#171D1C] dark:text-white">{u.displayName}</p>
                                <div className="flex items-center gap-1.5">
                                  <p className="font-mono-num text-[11px] text-[#45645F] dark:text-[#889390]">
                                    {isUserIdAcc ? `@${displayIdentifier}` : displayIdentifier}
                                  </p>
                                  <button
                                    type="button"
                                    title="Copy ID"
                                    onClick={() => {
                                      void navigator.clipboard?.writeText(displayIdentifier);
                                      showToast(`Copied: ${displayIdentifier}`);
                                    }}
                                    className="text-[#6E7977] hover:text-[#005F56] dark:hover:text-[#7DD6C9]"
                                  >
                                    <Copy className="h-3 w-3" />
                                  </button>
                                </div>
                              </td>
                              <td className="py-3 pr-3">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-semibold capitalize text-[#3E4947] dark:text-[#BDC9C6]">
                                    {u.accountType === 'general' ? 'General' : u.accountType}
                                  </span>
                                  <span
                                    className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                      isUserIdAcc
                                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                                        : 'bg-[#005F56]/10 text-[#005F56] dark:bg-[#005F56]/30 dark:text-[#7DD6C9]'
                                    }`}
                                  >
                                    {isUserIdAcc ? 'User ID' : 'Gmail'}
                                  </span>
                                </div>
                              </td>
                              <td className="py-3 pr-3">
                                {u.children.length > 0 ? (
                                  <div className="space-y-0.5">
                                    {u.children.map((c) => (
                                      <p key={c.id} className="text-[11px] text-[#171D1C] dark:text-[#DFE3E1]">
                                        {c.name} · Class {c.gradeNumber} ({c.loginId})
                                      </p>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="text-[11px] text-[#6E7977] dark:text-[#889390]">
                                    {u.studentName || 'Primary Student'}
                                  </span>
                                )}
                              </td>
                              <td className="py-3 pr-3 font-mono-num text-[11px] text-[#3E4947] dark:text-[#BDC9C6]">
                                Class {u.activeGrade} · {u.stars} stars
                              </td>
                              {can('manageSecurity') && (
                                <td className="py-3 text-right">
                                  {isOwnerEmail ? (
                                    <span className="text-[11px] font-bold text-[#005F56] dark:text-[#7DD6C9]">
                                      Owner
                                    </span>
                                  ) : isBlocked ? (
                                    <span className="text-[11px] font-bold text-rose-700 dark:text-rose-400">
                                      Blocked
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleBlockAccount(
                                          u.email,
                                          'Blocked from Super Admin Users Directory',
                                          u.uid,
                                          u.displayName
                                        )
                                      }
                                      className="inline-flex items-center gap-1 rounded-lg border border-rose-300 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300"
                                    >
                                      <Ban className="h-3 w-3" /> Block
                                    </button>
                                  )}
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 4: ACADEMIC & CONTENT CONTROL                                 */}
          {/* ================================================================= */}
          {activeTab === 'content' && overview && settingsDraft && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  key: 'classes1To10' as const,
                  title: 'Classes 1 to 10 (Nepal CDC)',
                  desc: `${classrooms.length} local classrooms configured · Full Grades 1–10 support`,
                  icon: GraduationCap,
                  allowed: can('manageClasses'),
                  quickAction: () => setActiveView('parent'),
                  quickLabel: 'Manage Classrooms',
                },
                {
                  key: 'booksAndMaterials' as const,
                  title: 'Books & Study Materials',
                  desc: `${realBooksCount} PDF textbooks loaded · Download Center & Smart Reader`,
                  icon: BookOpen,
                  allowed: can('manageBooks'),
                  quickAction: () => setActiveView('library'),
                  quickLabel: 'Open Book Library',
                },
                {
                  key: 'quranAndIslamic' as const,
                  title: 'Quran, Amma Para, Alif Ba & Duas',
                  desc: 'Nepali & Urdu Quran, Juz 30 Amma Para, Noorani Qaida, Sahih Al-Bukhari & Duas',
                  icon: Sparkles,
                  allowed: can('manageIslamic'),
                  quickAction: () => setActiveView('quran-nepali'),
                  quickLabel: 'Open Quran & Islamic',
                },
                {
                  key: 'computerClasses' as const,
                  title: 'Computer Classes (Grades 1–10)',
                  desc: 'Interactive Typing, Coding Lab, Hardware & Digital Literacy lessons',
                  icon: Cpu,
                  allowed: can('manageComputer'),
                  quickAction: () => setActiveView('computer'),
                  quickLabel: 'Open Computer Lab',
                },
                {
                  key: 'digitalTeacher' as const,
                  title: 'Digital AI Teacher',
                  desc: 'Textbook-grounded AI tutoring, voice read-aloud, Q&A and homework guidance',
                  icon: UserCheck,
                  allowed: can('manageDigitalTeacher'),
                  quickAction: () => setActiveView('ai-teacher'),
                  quickLabel: 'Open Digital Teacher',
                },
              ]
                .filter((mod) => mod.allowed)
                .map((mod) => {
                  const Icon = mod.icon;
                  const enabled = settingsDraft.modules[mod.key];
                  return (
                    <div
                      key={mod.key}
                      className="mss-glass-card flex flex-col justify-between rounded-3xl border border-[#BDC9C6]/70 p-5 dark:border-[#3E4947]"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#005F56]/10 text-[#005F56] dark:bg-[#7DD6C9]/15 dark:text-[#7DD6C9]">
                            <Icon className="h-5 w-5" />
                          </div>
                          <span
                            className={`text-[11px] font-bold uppercase tracking-wider ${
                              enabled
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-700 dark:text-rose-400'
                            }`}
                          >
                            {enabled ? 'Active' : 'Disabled'}
                          </span>
                        </div>
                        <h3 className="mt-3 font-display text-base font-bold text-[#171D1C] dark:text-white">
                          {mod.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#45645F] dark:text-[#889390]">
                          {mod.desc}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#BDC9C6]/50 pt-3.5 dark:border-[#3E4947]">
                        <button
                          type="button"
                          onClick={mod.quickAction}
                          className="text-xs font-bold text-[#005F56] hover:underline dark:text-[#7DD6C9]"
                        >
                          {mod.quickLabel} →
                        </button>
                        {can('manageSettings') && (
                          <button
                            type="button"
                            disabled={settingsSaving}
                            onClick={() => {
                              const updated: PlatformSecurityAndModuleSettings = {
                                ...settingsDraft,
                                modules: { ...settingsDraft.modules, [mod.key]: !enabled },
                              };
                              void handleSaveSettings(updated);
                            }}
                            className="rounded-lg border border-[#BDC9C6] px-2.5 py-1 text-[11px] font-semibold text-[#171D1C] hover:bg-[#EBEFED] dark:border-[#3E4947] dark:text-[#DFE3E1] dark:hover:bg-[#262B2A]"
                          >
                            {enabled ? 'Disable' : 'Enable'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 5: SECURITY MONITORING, BLOCKED ACCOUNTS & AUDIT LOGS         */}
          {/* ================================================================= */}
          {activeTab === 'security' && overview && (
            <div className="space-y-6">
              {/* Blocked Accounts Manager */}
              {can('manageSecurity') && (
                <div className="mss-glass-card rounded-3xl border border-[#BDC9C6]/70 p-5 sm:p-6 dark:border-[#3E4947]">
                  <h2 className="font-display text-base font-bold text-[#171D1C] dark:text-white">
                    Blocked Accounts ({overview.blockedAccounts.length})
                  </h2>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const raw = blockEmailInput.trim().toLowerCase();
                      if (!raw) return;
                      let targetEmail = raw;
                      if (!raw.includes('@')) {
                        try {
                          targetEmail = userIdToAuthEmail(raw);
                        } catch {
                          showToast('Enter a valid Gmail address or User ID (3–40 chars).');
                          return;
                        }
                      }
                      void handleBlockAccount(targetEmail, blockReasonInput);
                    }}
                    className="mt-3 grid gap-2.5 sm:grid-cols-12"
                  >
                    <input
                      type="text"
                      required
                      value={blockEmailInput}
                      onChange={(e) => setBlockEmailInput(e.target.value)}
                      placeholder="User ID or Gmail to block (e.g., rahul01 or user@gmail.com)"
                      className="min-h-[40px] rounded-xl border border-[#BDC9C6] bg-white px-3 py-2 text-xs outline-none focus:border-[#005F56] sm:col-span-5 dark:border-[#3E4947] dark:bg-[#1C201F]"
                    />
                    <input
                      type="text"
                      value={blockReasonInput}
                      onChange={(e) => setBlockReasonInput(e.target.value)}
                      placeholder="Reason (e.g., Unauthorized access attempts)"
                      className="min-h-[40px] rounded-xl border border-[#BDC9C6] bg-white px-3 py-2 text-xs outline-none focus:border-[#005F56] sm:col-span-5 dark:border-[#3E4947] dark:bg-[#1C201F]"
                    />
                    <button
                      type="submit"
                      disabled={blockSubmitting}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-rose-700 px-3 py-2 text-xs font-bold text-white hover:bg-rose-800 disabled:opacity-60 sm:col-span-2"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      <span>Block</span>
                    </button>
                  </form>

                  {overview.blockedAccounts.length > 0 && (
                    <div className="mt-4 divide-y divide-[#BDC9C6]/45 text-xs dark:divide-[#3E4947]">
                      {overview.blockedAccounts.map((b) => (
                        <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                          <div>
                            <p className="font-mono-num font-bold text-[#171D1C] dark:text-white">{b.email}</p>
                            <p className="text-[11px] text-[#6E7977] dark:text-[#889390]">
                              {b.reason} · Blocked by {b.blockedBy} on {formatDateTime(b.blockedAt)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleUnblockAccount(b.id, b.email, b.uid)}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/60 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
                          >
                            <Unlock className="h-3 w-3" /> Unblock
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Immutable Security Audit Log */}
              {can('viewAuditLogs') && (
                <div className="mss-glass-card rounded-3xl border border-[#BDC9C6]/70 p-5 sm:p-6 dark:border-[#3E4947]">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="font-display text-base font-bold text-[#171D1C] dark:text-white">
                        Immutable Security Audit Log
                      </h2>
                      <p className="mt-0.5 text-xs text-[#45645F] dark:text-[#889390]">
                        Tracks every login, Gmail account, admin change, account block/deletion, and unauthorized attempt.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {(['all', 'logins', 'admin', 'alerts'] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setAuditFilter(f)}
                          className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold capitalize transition ${
                            auditFilter === f
                              ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                              : 'border border-[#BDC9C6] text-[#3E4947] dark:border-[#3E4947] dark:text-[#BDC9C6]'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                      <input
                        type="text"
                        value={auditSearch}
                        onChange={(e) => setAuditSearch(e.target.value)}
                        placeholder="Filter Gmail / action..."
                        className="min-h-[34px] rounded-lg border border-[#BDC9C6] bg-white px-2.5 py-1 text-xs outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
                      />
                    </div>
                  </div>

                  {filteredAuditLogs.length === 0 ? (
                    <p className="mt-4 text-xs text-[#6E7977] dark:text-[#889390]">
                      No audit events match this filter.
                    </p>
                  ) : (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full min-w-[780px] text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#BDC9C6]/60 text-[11px] uppercase tracking-wider text-[#45645F] dark:border-[#3E4947] dark:text-[#889390]">
                            <th className="py-2 pr-3">Timestamp</th>
                            <th className="py-2 pr-3">Actor Gmail & Role</th>
                            <th className="py-2 pr-3">Action & Details</th>
                            <th className="py-2 pr-3">Outcome</th>
                            <th className="py-2 text-right">IP</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#BDC9C6]/40 dark:divide-[#3E4947]/60">
                          {filteredAuditLogs.map((log) => (
                            <tr key={log.id}>
                              <td className="py-2.5 pr-3 font-mono-num text-[11px] whitespace-nowrap text-[#6E7977] dark:text-[#889390]">
                                {formatDateTime(log.timestamp)}
                              </td>
                              <td className="py-2.5 pr-3">
                                <p className="font-mono-num font-semibold text-[#171D1C] dark:text-white">
                                  {log.actorEmail}
                                </p>
                                <p className="text-[10px] font-bold uppercase text-[#45645F] dark:text-[#889390]">
                                  {log.actorRole.replace('_', ' ')}
                                </p>
                              </td>
                              <td className="py-2.5 pr-3">
                                <p className="font-semibold text-[#171D1C] dark:text-[#DFE3E1]">{log.action}</p>
                                <p className="text-[11px] text-[#6E7977] dark:text-[#889390]">{log.details}</p>
                              </td>
                              <td className="py-2.5 pr-3">
                                <span
                                  className={`font-bold uppercase ${
                                    log.outcome === 'success'
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : 'text-rose-700 dark:text-rose-400'
                                  }`}
                                >
                                  {log.outcome}
                                </span>
                              </td>
                              <td className="py-2.5 text-right font-mono-num text-[11px] text-[#6E7977] dark:text-[#889390]">
                                {log.ip || '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 6: PLATFORM & SECURITY SETTINGS                               */}
          {/* ================================================================= */}
          {activeTab === 'settings' && can('manageSettings') && settingsDraft && (
            <div className="mss-glass-card rounded-3xl border border-[#BDC9C6]/70 p-5 sm:p-6 dark:border-[#3E4947]">
              <h2 className="font-display text-base font-bold text-[#171D1C] dark:text-white">
                Platform Security & Registration Controls
              </h2>
              <p className="mt-1 text-xs text-[#45645F] dark:text-[#889390]">
                Changes are enforced securely and synced automatically across authorized sessions.
              </p>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="space-y-3 rounded-2xl border border-[#BDC9C6]/65 p-4 dark:border-[#3E4947]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#005F56] dark:text-[#7DD6C9]">
                    Registration & Access
                  </h3>
                  {[
                    { key: 'allowStudentRegistration' as const, label: 'Allow New Student Registrations' },
                    { key: 'allowParentRegistration' as const, label: 'Allow New Parent Registrations' },
                    { key: 'requireEmailVerification' as const, label: 'Require Verified Google Email' },
                    { key: 'requireStrongPasswordSymbol' as const, label: 'Require Symbol in Strong Passwords' },
                    { key: 'maintenanceMode' as const, label: 'Maintenance Mode (Owner Access Only)' },
                  ].map((toggle) => (
                    <label key={toggle.key} className="flex cursor-pointer items-center justify-between gap-3 text-xs">
                      <span className="font-medium text-[#171D1C] dark:text-[#DFE3E1]">{toggle.label}</span>
                      <input
                        type="checkbox"
                        checked={settingsDraft[toggle.key]}
                        onChange={(e) =>
                          setSettingsDraft((prev) =>
                            prev ? { ...prev, [toggle.key]: e.target.checked } : prev
                          )
                        }
                        className="h-4 w-4 accent-[#005F56]"
                      />
                    </label>
                  ))}
                </div>

                <div className="space-y-3 rounded-2xl border border-[#BDC9C6]/65 p-4 dark:border-[#3E4947]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#005F56] dark:text-[#7DD6C9]">
                    Brute-Force & Password Policy
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#45645F] dark:text-[#889390]">
                        Max Failed Attempts
                      </label>
                      <input
                        type="number"
                        min={3}
                        max={10}
                        value={settingsDraft.maxFailedLoginAttempts}
                        onChange={(e) =>
                          setSettingsDraft((prev) =>
                            prev ? { ...prev, maxFailedLoginAttempts: Number(e.target.value) || 5 } : prev
                          )
                        }
                        className="mt-1 min-h-[38px] w-full rounded-xl border border-[#BDC9C6] bg-white px-3 py-1.5 font-mono-num text-sm dark:border-[#3E4947] dark:bg-[#1C201F]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#45645F] dark:text-[#889390]">
                        Lockout (Minutes)
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={120}
                        value={settingsDraft.lockoutDurationMinutes}
                        onChange={(e) =>
                          setSettingsDraft((prev) =>
                            prev ? { ...prev, lockoutDurationMinutes: Number(e.target.value) || 15 } : prev
                          )
                        }
                        className="mt-1 min-h-[38px] w-full rounded-xl border border-[#BDC9C6] bg-white px-3 py-1.5 font-mono-num text-sm dark:border-[#3E4947] dark:bg-[#1C201F]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#45645F] dark:text-[#889390]">
                        Min Password Length
                      </label>
                      <input
                        type="number"
                        min={8}
                        max={20}
                        value={settingsDraft.minPasswordLength}
                        onChange={(e) =>
                          setSettingsDraft((prev) =>
                            prev ? { ...prev, minPasswordLength: Number(e.target.value) || 8 } : prev
                          )
                        }
                        className="mt-1 min-h-[38px] w-full rounded-xl border border-[#BDC9C6] bg-white px-3 py-1.5 font-mono-num text-sm dark:border-[#3E4947] dark:bg-[#1C201F]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#BDC9C6]/50 pt-4 dark:border-[#3E4947]">
                <span className="font-mono-num text-[11px] text-[#6E7977] dark:text-[#889390]">
                  Last updated by {settingsDraft.updatedBy} · {formatDateTime(settingsDraft.updatedAt)}
                </span>
                <button
                  type="button"
                  disabled={settingsSaving}
                  onClick={() => void handleSaveSettings(settingsDraft)}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#005F56] px-5 py-2 text-xs font-bold text-white hover:bg-[#004A43] disabled:opacity-60 dark:bg-[#7DD6C9] dark:text-[#003732]"
                >
                  {settingsSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                  <span>Save Settings</span>
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Permission Editor Modal (Super Admin Only) */}
      {editingAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="mss-glass-card w-full max-w-xl rounded-3xl border border-[#BDC9C6] bg-white p-6 shadow-2xl dark:border-[#3E4947] dark:bg-[#181C1B]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#171D1C] dark:text-white">
                  Edit Admin Permissions
                </h3>
                <p className="font-mono-num text-xs text-[#45645F] dark:text-[#889390]">
                  {editingAdmin.name} · {editingAdmin.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingAdmin(null)}
                className="rounded-lg p-1.5 text-[#6E7977] hover:bg-[#EBEFED] dark:hover:bg-[#262B2A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {PERMISSION_META.map((p) => (
                <label
                  key={p.key}
                  className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#BDC9C6]/70 p-2.5 text-xs dark:border-[#3E4947]"
                >
                  <input
                    type="checkbox"
                    checked={editingPerms[p.key]}
                    onChange={(e) =>
                      setEditingPerms((prev) => ({ ...prev, [p.key]: e.target.checked }))
                    }
                    className="mt-0.5 h-4 w-4 accent-[#005F56]"
                  />
                  <span>
                    <span className="block font-bold text-[#171D1C] dark:text-white">{p.label}</span>
                    <span className="text-[11px] text-[#6E7977] dark:text-[#889390]">{p.desc}</span>
                  </span>
                </label>
              ))}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingAdmin(null)}
                className="rounded-xl border border-[#BDC9C6] px-4 py-2 text-xs font-semibold text-[#171D1C] dark:border-[#3E4947] dark:text-[#DFE3E1]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={adminSaving}
                onClick={() => void handleSaveAdminPermissions()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#005F56] px-4 py-2 text-xs font-bold text-white hover:bg-[#004A43] disabled:opacity-60 dark:bg-[#7DD6C9] dark:text-[#003732]"
              >
                {adminSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />}
                <span>Save Permissions</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Login History Modal */}
      {historyAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="mss-glass-card w-full max-w-lg rounded-3xl border border-[#BDC9C6] bg-white p-6 shadow-2xl dark:border-[#3E4947] dark:bg-[#181C1B]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#171D1C] dark:text-white">
                  Admin Login History
                </h3>
                <p className="font-mono-num text-xs text-[#45645F] dark:text-[#889390]">
                  {historyAdmin.name} · {historyAdmin.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryAdmin(null)}
                className="rounded-lg p-1.5 text-[#6E7977] hover:bg-[#EBEFED] dark:hover:bg-[#262B2A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 max-h-72 overflow-y-auto divide-y divide-[#BDC9C6]/45 text-xs dark:divide-[#3E4947]">
              {(historyAdmin.loginHistory || []).length === 0 ? (
                <p className="py-4 text-[#6E7977] dark:text-[#889390]">No login history recorded yet.</p>
              ) : (
                historyAdmin.loginHistory.map((h, i) => (
                  <div key={`${h.timestamp}_${i}`} className="flex items-center justify-between gap-3 py-2.5">
                    <div>
                      <p className="font-semibold capitalize text-[#171D1C] dark:text-white">
                        {h.portal.replace('_', ' ')} Portal · {h.outcome}
                      </p>
                      <p className="font-mono-num text-[11px] text-[#6E7977] dark:text-[#889390]">
                        IP: {h.ip || '—'}
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1 font-mono-num text-[11px] text-[#6E7977] dark:text-[#889390]">
                      <Clock className="h-3 w-3" />
                      {formatDateTime(h.timestamp)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
