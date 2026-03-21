import { prisma } from '@/lib/prisma';

export type PlanTier = 'free' | 'starter' | 'professional' | 'enterprise';

export interface PlanLimits {
  maxDeals: number;
  maxContacts: number;
  maxOrganizations: number;
  maxWorkspaces: number;
  maxWorkspaceMembers: number;
  maxImportRows: number;
  canAccessReports: boolean;
  canAccessApi: boolean;
  canUseCustomFields: boolean;
  canExportData: boolean;
  canInviteNewUsers: boolean;
  canBulkInviteMembers: boolean;
  canAccessAuditLog: boolean;
  auditLogRetentionDays: number;
  canUseWorkspaceApiKeys: boolean;
  maxWorkspaceApiKeys: number;
  canUseWebhooks: boolean;
  maxWebhooks: number;
  canAccessWorkspaceAnalytics: boolean;
  canAccessCrossWorkspaceReports: boolean;
  canUseNotificationIntegrations: boolean;
  canUseWorkspaceTemplates: boolean;
  canCloneWorkspaces: boolean;
  canExportFullWorkspace: boolean;
  canUseGuestAccess: boolean;
  maxGuests: number;
  canUseCustomRoles: boolean;
  canEnforce2FA: boolean;
  canUseSSO: boolean;
  canUseIPAllowlist: boolean;
  canUseWorkspaceBranding: boolean;
  canArchiveWorkspace: boolean;
  canTransferOwnership: boolean;
  canUseDataRetention: boolean;
}

export const PLAN_LIMITS: Record<PlanTier, PlanLimits> = {
  free: {
    maxDeals: 20,
    maxContacts: 50,
    maxOrganizations: 20,
    maxWorkspaces: 1,
    maxWorkspaceMembers: 1,
    maxImportRows: 50,
    canAccessReports: false,
    canAccessApi: false,
    canUseCustomFields: false,
    canExportData: false,
    canInviteNewUsers: false,
    canBulkInviteMembers: false,
    canAccessAuditLog: false,
    auditLogRetentionDays: 0,
    canUseWorkspaceApiKeys: false,
    maxWorkspaceApiKeys: 0,
    canUseWebhooks: false,
    maxWebhooks: 0,
    canAccessWorkspaceAnalytics: false,
    canAccessCrossWorkspaceReports: false,
    canUseNotificationIntegrations: false,
    canUseWorkspaceTemplates: false,
    canCloneWorkspaces: false,
    canExportFullWorkspace: false,
    canUseGuestAccess: false,
    maxGuests: 0,
    canUseCustomRoles: false,
    canEnforce2FA: false,
    canUseSSO: false,
    canUseIPAllowlist: false,
    canUseWorkspaceBranding: false,
    canArchiveWorkspace: false,
    canTransferOwnership: false,
    canUseDataRetention: false,
  },
  starter: {
    maxDeals: 50,
    maxContacts: 100,
    maxOrganizations: 50,
    maxWorkspaces: 2,
    maxWorkspaceMembers: 5,
    maxImportRows: 200,
    canAccessReports: true,
    canAccessApi: false,
    canUseCustomFields: false,
    canExportData: true,
    canInviteNewUsers: true,
    canBulkInviteMembers: false,
    canAccessAuditLog: false,
    auditLogRetentionDays: 0,
    canUseWorkspaceApiKeys: false,
    maxWorkspaceApiKeys: 0,
    canUseWebhooks: false,
    maxWebhooks: 0,
    canAccessWorkspaceAnalytics: false,
    canAccessCrossWorkspaceReports: false,
    canUseNotificationIntegrations: false,
    canUseWorkspaceTemplates: true,
    canCloneWorkspaces: false,
    canExportFullWorkspace: false,
    canUseGuestAccess: false,
    maxGuests: 0,
    canUseCustomRoles: false,
    canEnforce2FA: false,
    canUseSSO: false,
    canUseIPAllowlist: false,
    canUseWorkspaceBranding: true,
    canArchiveWorkspace: true,
    canTransferOwnership: true,
    canUseDataRetention: false,
  },
  professional: {
    maxDeals: Infinity,
    maxContacts: Infinity,
    maxOrganizations: Infinity,
    maxWorkspaces: 5,
    maxWorkspaceMembers: 25,
    maxImportRows: 5000,
    canAccessReports: true,
    canAccessApi: true,
    canUseCustomFields: true,
    canExportData: true,
    canInviteNewUsers: true,
    canBulkInviteMembers: true,
    canAccessAuditLog: true,
    auditLogRetentionDays: 90,
    canUseWorkspaceApiKeys: true,
    maxWorkspaceApiKeys: 2,
    canUseWebhooks: true,
    maxWebhooks: 3,
    canAccessWorkspaceAnalytics: true,
    canAccessCrossWorkspaceReports: false,
    canUseNotificationIntegrations: true,
    canUseWorkspaceTemplates: true,
    canCloneWorkspaces: true,
    canExportFullWorkspace: true,
    canUseGuestAccess: true,
    maxGuests: 5,
    canUseCustomRoles: false,
    canEnforce2FA: false,
    canUseSSO: false,
    canUseIPAllowlist: false,
    canUseWorkspaceBranding: true,
    canArchiveWorkspace: true,
    canTransferOwnership: true,
    canUseDataRetention: false,
  },
  enterprise: {
    maxDeals: Infinity,
    maxContacts: Infinity,
    maxOrganizations: Infinity,
    maxWorkspaces: Infinity,
    maxWorkspaceMembers: Infinity,
    maxImportRows: Infinity,
    canAccessReports: true,
    canAccessApi: true,
    canUseCustomFields: true,
    canExportData: true,
    canInviteNewUsers: true,
    canBulkInviteMembers: true,
    canAccessAuditLog: true,
    auditLogRetentionDays: 365,
    canUseWorkspaceApiKeys: true,
    maxWorkspaceApiKeys: Infinity,
    canUseWebhooks: true,
    maxWebhooks: Infinity,
    canAccessWorkspaceAnalytics: true,
    canAccessCrossWorkspaceReports: true,
    canUseNotificationIntegrations: true,
    canUseWorkspaceTemplates: true,
    canCloneWorkspaces: true,
    canExportFullWorkspace: true,
    canUseGuestAccess: true,
    maxGuests: Infinity,
    canUseCustomRoles: true,
    canEnforce2FA: true,
    canUseSSO: true,
    canUseIPAllowlist: true,
    canUseWorkspaceBranding: true,
    canArchiveWorkspace: true,
    canTransferOwnership: true,
    canUseDataRetention: true,
  },
};

export async function getUserPlan(userId: string): Promise<PlanTier> {
  try {
    const subscription = await prisma.subscription.findFirst({
      where: { userId, status: 'active' },
      orderBy: { createdAt: 'desc' },
    });
    if (!subscription) return 'free';
    const plan = subscription.plan as PlanTier;
    return PLAN_LIMITS[plan] ? plan : 'free';
  } catch {
    return 'free';
  }
}

export async function getUserLimits(userId: string): Promise<PlanLimits> {
  const plan = await getUserPlan(userId);
  return PLAN_LIMITS[plan];
}

export async function checkPlanLimit(
  userId: string,
  resource: 'deals' | 'contacts' | 'organizations' | 'workspaces',
  currentCount: number
): Promise<{ allowed: boolean; limit: number; plan: PlanTier }> {
  const plan = await getUserPlan(userId);
  const limits = PLAN_LIMITS[plan];

  const limitMap: Record<string, number> = {
    deals: limits.maxDeals,
    contacts: limits.maxContacts,
    organizations: limits.maxOrganizations,
    workspaces: limits.maxWorkspaces,
  };

  const limit = limitMap[resource];
  return { allowed: currentCount < limit, limit, plan };
}
