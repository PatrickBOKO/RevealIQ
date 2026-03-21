/**
 * Security Validation Schemas
 * Enterprise-grade input validation using Zod
 */

import { z } from 'zod';

// ==================== Common Schemas ====================

export const emailSchema = z.string()
  .email('Invalid email address')
  .max(255, 'Email must not exceed 255 characters')
  .transform(val => val.toLowerCase().trim());

export const passwordSchema = z.string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must not exceed 128 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const simplePasswordSchema = z.string()
  .min(6, 'Password must be at least 6 characters')
  .max(128, 'Password must not exceed 128 characters');

export const idSchema = z.string()
  .min(1, 'ID is required')
  .max(128, 'Invalid ID format');

export const nameSchema = z.string()
  .min(1, 'Name is required')
  .max(100, 'Name must not exceed 100 characters')
  .trim();

export const phoneSchema = z.string()
  .max(20, 'Phone number must not exceed 20 characters')
  .regex(/^[\d\s\-+()]*$/, 'Invalid phone number format')
  .optional()
  .nullable();

export const urlSchema = z.string()
  .url('Invalid URL format')
  .max(2048, 'URL must not exceed 2048 characters')
  .optional()
  .nullable();

export const textSchema = z.string()
  .max(5000, 'Text must not exceed 5000 characters')
  .trim()
  .optional()
  .nullable();

export const dateSchema = z.union([
  z.string().datetime({ message: 'Invalid date format' }),
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'Invalid date format' }),
  z.date(),
]).optional().nullable();

export const positiveNumberSchema = z.number()
  .positive('Must be a positive number')
  .or(z.string().transform(val => parseFloat(val)));

export const percentageSchema = z.number()
  .min(0, 'Percentage must be at least 0')
  .max(100, 'Percentage must not exceed 100')
  .or(z.string().transform(val => parseInt(val)));

// ==================== Auth Schemas ====================

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

export const signupSchema = z.object({
  email: emailSchema,
  password: simplePasswordSchema,
  name: nameSchema,
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Token is required'),
  password: simplePasswordSchema,
});

// ==================== User Schemas ====================

export const createUserSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: simplePasswordSchema,
  role: z.enum(['user', 'admin', 'superAdmin']).default('user'),
});

export const updateUserSchema = z.object({
  name: nameSchema.optional(),
  role: z.enum(['user', 'admin', 'superAdmin']).optional(),
  password: simplePasswordSchema.optional(),
});

// ==================== Contact Schemas ====================

export const createContactSchema = z.object({
  name: nameSchema,
  email: emailSchema.optional().nullable(),
  phone: phoneSchema,
  whatsapp: phoneSchema,
  position: z.string().max(100).trim().optional().nullable(),
  notes: textSchema,
  organizationId: z.string().optional().nullable(),
  workspaceId: z.string().optional().nullable(),
});

export const updateContactSchema = createContactSchema.partial();

// ==================== Organization Schemas ====================

export const createOrganizationSchema = z.object({
  companyName: nameSchema,
  industry: z.string().max(100).trim().optional().nullable(),
  website: urlSchema,
  size: z.string().max(50).optional().nullable(),
  address: z.string().max(500).trim().optional().nullable(),
  notes: textSchema,
  workspaceId: z.string().optional().nullable(),
});

export const updateOrganizationSchema = createOrganizationSchema.partial();

// ==================== Deal Schemas ====================

export const dealStageSchema = z.enum([
  'Lead',
  'Qualified',
  'Demo',
  'Proposal',
  'Closed Won',
  'Closed Lost',
]);

export const dealStatusSchema = z.enum(['Open', 'Won', 'Lost']);

export const dealPrioritySchema = z.enum(['Low', 'Medium', 'High']);

export const createDealSchema = z.object({
  name: nameSchema,
  organizationId: z.string().optional().nullable(),
  contactId: z.string().optional().nullable(),
  workspaceId: z.string().optional().nullable(),
  stage: dealStageSchema.default('Lead'),
  status: dealStatusSchema.default('Open'),
  value: z.union([
    z.number().min(0),
    z.string().transform(val => Math.max(0, parseFloat(val) || 0)),
  ]).default(0),
  probability: percentageSchema.default(10),
  expectedClose: dateSchema,
  source: z.string().max(100).trim().optional().nullable(),
  priority: dealPrioritySchema.default('Medium'),
  notes: textSchema,
});

export const updateDealSchema = createDealSchema.partial().extend({
  lossReason: z.string().max(500).trim().optional().nullable(),
  lastContactDate: dateSchema,
});

// ==================== Follow-up Schemas ====================

export const followUpStatusSchema = z.enum(['pending', 'completed', 'cancelled']);
export const followUpPrioritySchema = z.enum(['low', 'medium', 'high']);

export const createFollowUpSchema = z.object({
  dealId: z.string().min(1, 'Deal ID is required'),
  title: z.string().min(1).max(200).trim(),
  description: textSchema,
  dueDate: z.string().min(1, 'Due date is required'),
  dueTime: z.string().max(10).optional().nullable(),
  priority: followUpPrioritySchema.default('medium'),
});

export const updateFollowUpSchema = z.object({
  title: z.string().min(1).max(200).trim().optional(),
  description: textSchema,
  dueDate: z.string().optional(),
  dueTime: z.string().max(10).optional().nullable(),
  priority: followUpPrioritySchema.optional(),
  status: followUpStatusSchema.optional(),
});

export const completeFollowUpSchema = z.object({
  notes: z.string().max(2000).trim().optional(),
});

// ==================== Discount Schemas ====================

export const discountTypeSchema = z.enum(['percentage', 'fixed']);

const discountBaseSchema = z.object({
  code: z.string()
    .min(3, 'Code must be at least 3 characters')
    .max(50, 'Code must not exceed 50 characters')
    .regex(/^[A-Z0-9_-]+$/i, 'Code can only contain letters, numbers, hyphens, and underscores')
    .transform(val => val.toUpperCase()),
  type: discountTypeSchema.default('percentage'),
  value: z.number()
    .positive('Value must be positive')
    .max(1000000, 'Value is too large')
    .or(z.string().transform(val => parseFloat(val))),
  description: z.string().max(500).trim().optional().nullable(),
  maxUses: z.number().int().positive().optional().nullable()
    .or(z.string().transform(val => val ? parseInt(val) : null)),
  validUntil: dateSchema,
  active: z.boolean().default(true),
  minPlanLevel: z.string().optional().nullable(),
});

export const createDiscountSchema = discountBaseSchema.refine((data) => {
  if (data.type === 'percentage' && typeof data.value === 'number' && data.value > 100) {
    return false;
  }
  return true;
}, { message: 'Percentage discount cannot exceed 100%', path: ['value'] });

export const updateDiscountSchema = discountBaseSchema.partial();

export const validateDiscountSchema = z.object({
  code: z.string().min(1, 'Code is required').transform(val => val.toUpperCase().trim()),
  planId: z.string().optional(),
});

// ==================== Workspace Schemas ====================

export const createWorkspaceSchema = z.object({
  name: z.string().min(1).max(100).trim(),
  description: z.string().max(500).trim().optional().nullable(),
});

export const updateWorkspaceSchema = createWorkspaceSchema.partial();

// ==================== Payment Schemas ====================

export const createPaymentSchema = z.object({
  plan: z.enum(['starter', 'professional', 'enterprise']),
  currency: z.enum(['USD', 'EUR', 'ZAR', 'XOF']).default('USD'),
  discountCode: z.string().optional(),
});

// ==================== Settings Schemas ====================

export const updateProfileSchema = z.object({
  name: nameSchema,
  email: emailSchema.optional(),
});

export const updatePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: simplePasswordSchema,
});

export const updateNotificationSettingsSchema = z.object({
  emailNotifications: z.boolean().optional(),
  dealUpdates: z.boolean().optional(),
  followUpReminders: z.boolean().optional(),
  weeklyDigest: z.boolean().optional(),
});

// ==================== Import Schemas ====================

export const importDataSchema = z.object({
  type: z.enum(['contacts', 'organizations', 'deals']),
  data: z.array(z.record(z.string(), z.unknown())).min(1, 'At least one record is required'),
  workspaceId: z.string().optional(),
});

// ==================== Search Schema ====================

export const searchSchema = z.object({
  query: z.string().min(1).max(200).trim(),
  workspaceId: z.string().optional(),
});

// ==================== Pagination Schema ====================

export const paginationSchema = z.object({
  page: z.number().int().positive().default(1)
    .or(z.string().transform(val => Math.max(1, parseInt(val) || 1))),
  limit: z.number().int().positive().max(100).default(20)
    .or(z.string().transform(val => Math.min(100, Math.max(1, parseInt(val) || 20)))),
  sortBy: z.string().max(50).optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

// ==================== Type Exports ====================

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type CreateContactInput = z.infer<typeof createContactSchema>;
export type UpdateContactInput = z.infer<typeof updateContactSchema>;
export type CreateOrganizationInput = z.infer<typeof createOrganizationSchema>;
export type UpdateOrganizationInput = z.infer<typeof updateOrganizationSchema>;
export type CreateDealInput = z.infer<typeof createDealSchema>;
export type UpdateDealInput = z.infer<typeof updateDealSchema>;
export type CreateFollowUpInput = z.infer<typeof createFollowUpSchema>;
export type UpdateFollowUpInput = z.infer<typeof updateFollowUpSchema>;
export type CreateDiscountInput = z.infer<typeof createDiscountSchema>;
export type UpdateDiscountInput = z.infer<typeof updateDiscountSchema>;
export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceSchema>;
