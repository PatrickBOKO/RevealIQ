/**
 * Authorization Utilities
 * Role-based access control and session security
 */

import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth-options';

// ==================== Types ====================

export type UserRole = 'user' | 'admin' | 'superAdmin';

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface AuthResult {
  authenticated: boolean;
  user: AuthenticatedUser | null;
  error?: string;
}

// ==================== Role Hierarchy ====================

const ROLE_HIERARCHY: Record<UserRole, number> = {
  user: 1,
  admin: 2,
  superAdmin: 3,
};

/**
 * Check if a user's role meets the minimum required role
 */
export function hasMinimumRole(userRole: UserRole, requiredRole: UserRole): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
}

/**
 * Check if user has one of the allowed roles
 */
export function hasRole(userRole: UserRole, allowedRoles: UserRole[]): boolean {
  return allowedRoles.includes(userRole);
}

/**
 * Check if user is an admin (admin or superAdmin)
 */
export function isAdmin(role: UserRole): boolean {
  return role === 'admin' || role === 'superAdmin';
}

/**
 * Check if user is a super admin
 */
export function isSuperAdmin(role: UserRole): boolean {
  return role === 'superAdmin';
}

// ==================== Session Helpers ====================

/**
 * Get the current authenticated session
 */
export async function getAuthSession(): Promise<AuthResult> {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return { authenticated: false, user: null, error: 'No session found' };
    }
    
    const user: AuthenticatedUser = {
      id: (session.user as any).id,
      email: session.user.email || '',
      name: session.user.name || '',
      role: (session.user as any).role || 'user',
    };
    
    return { authenticated: true, user };
  } catch (error) {
    console.error('Session error:', error);
    return { authenticated: false, user: null, error: 'Session error' };
  }
}

/**
 * Require authentication - returns user or error response
 */
export async function requireAuth(): Promise<
  | { success: true; user: AuthenticatedUser }
  | { success: false; response: NextResponse }
> {
  const auth = await getAuthSession();
  
  if (!auth.authenticated || !auth.user) {
    return {
      success: false,
      response: NextResponse.json(
        { error: 'Unauthorized', code: 'UNAUTHORIZED' },
        { status: 401 }
      ),
    };
  }
  
  return { success: true, user: auth.user };
}

/**
 * Require specific role(s) - returns user or error response
 */
export async function requireRole(roles: UserRole | UserRole[]): Promise<
  | { success: true; user: AuthenticatedUser }
  | { success: false; response: NextResponse }
> {
  const authResult = await requireAuth();
  
  if (!authResult.success) {
    return authResult;
  }
  
  const allowedRoles = Array.isArray(roles) ? roles : [roles];
  
  if (!hasRole(authResult.user.role, allowedRoles)) {
    return {
      success: false,
      response: NextResponse.json(
        { error: 'Access denied', code: 'FORBIDDEN' },
        { status: 403 }
      ),
    };
  }
  
  return { success: true, user: authResult.user };
}

/**
 * Require admin role (admin or superAdmin)
 */
export async function requireAdmin(): Promise<
  | { success: true; user: AuthenticatedUser }
  | { success: false; response: NextResponse }
> {
  return requireRole(['admin', 'superAdmin']);
}

/**
 * Require super admin role
 */
export async function requireSuperAdmin(): Promise<
  | { success: true; user: AuthenticatedUser }
  | { success: false; response: NextResponse }
> {
  return requireRole('superAdmin');
}

// ==================== Resource Authorization ====================

/**
 * Check if user owns a resource
 */
export function isResourceOwner(userId: string, resourceOwnerId: string): boolean {
  return userId === resourceOwnerId;
}

/**
 * Check if user can access a resource (owner or admin)
 */
export function canAccessResource(
  user: AuthenticatedUser,
  resourceOwnerId: string
): boolean {
  return isResourceOwner(user.id, resourceOwnerId) || isAdmin(user.role);
}

/**
 * Require resource access - checks ownership or admin role
 */
export function requireResourceAccess(
  user: AuthenticatedUser,
  resourceOwnerId: string
): NextResponse | null {
  if (!canAccessResource(user, resourceOwnerId)) {
    return NextResponse.json(
      { error: 'Access denied to this resource', code: 'FORBIDDEN' },
      { status: 403 }
    );
  }
  return null;
}

// ==================== Error Responses ====================

export const errorResponses = {
  unauthorized: () => NextResponse.json(
    { error: 'Unauthorized', code: 'UNAUTHORIZED' },
    { status: 401 }
  ),
  
  forbidden: (message = 'Access denied') => NextResponse.json(
    { error: message, code: 'FORBIDDEN' },
    { status: 403 }
  ),
  
  notFound: (resource = 'Resource') => NextResponse.json(
    { error: `${resource} not found`, code: 'NOT_FOUND' },
    { status: 404 }
  ),
  
  badRequest: (message: string) => NextResponse.json(
    { error: message, code: 'BAD_REQUEST' },
    { status: 400 }
  ),
  
  validationError: (errors: Record<string, string[]> | string) => NextResponse.json(
    { 
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: typeof errors === 'string' ? { message: errors } : errors 
    },
    { status: 400 }
  ),
  
  internalError: (message = 'Internal server error') => {
    // Don't expose detailed error messages in production
    const isProduction = process.env.NODE_ENV === 'production';
    return NextResponse.json(
      { error: isProduction ? 'Internal server error' : message, code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  },
  
  tooManyRequests: (retryAfter?: number) => {
    const headers: Record<string, string> = {};
    if (retryAfter) {
      headers['Retry-After'] = String(retryAfter);
    }
    return NextResponse.json(
      { error: 'Too many requests', code: 'RATE_LIMIT_EXCEEDED' },
      { status: 429, headers }
    );
  },
};

// ==================== CSRF Protection ====================

const CSRF_TOKEN_HEADER = 'X-CSRF-Token';
const CSRF_COOKIE_NAME = 'csrf_token';

/**
 * Generate a CSRF token
 */
export function generateCsrfToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Validate CSRF token from request
 */
export function validateCsrfToken(req: NextRequest): boolean {
  // Skip CSRF for safe methods
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return true;
  }
  
  const headerToken = req.headers.get(CSRF_TOKEN_HEADER);
  const cookieToken = req.cookies.get(CSRF_COOKIE_NAME)?.value;
  
  if (!headerToken || !cookieToken) {
    return false;
  }
  
  // Constant-time comparison to prevent timing attacks
  if (headerToken.length !== cookieToken.length) {
    return false;
  }
  
  let result = 0;
  for (let i = 0; i < headerToken.length; i++) {
    result |= headerToken.charCodeAt(i) ^ cookieToken.charCodeAt(i);
  }
  
  return result === 0;
}
