/**
 * Next.js Middleware
 * Centralized security and rate limiting
 */

import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';

// Rate limit store (in-memory, for single instance)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

// Cleanup interval
let lastCleanup = Date.now();
const CLEANUP_INTERVAL = 60000;

function cleanupRateLimits() {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL) return;
  lastCleanup = now;
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetTime < now) rateLimitStore.delete(key);
  }
}

function getClientIp(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
         req.headers.get('x-real-ip') ||
         'unknown';
}

function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { limited: boolean; remaining: number } {
  cleanupRateLimits();
  const now = Date.now();
  const entry = rateLimitStore.get(key);

  if (!entry || entry.resetTime < now) {
    rateLimitStore.set(key, { count: 1, resetTime: now + windowMs });
    return { limited: false, remaining: maxRequests - 1 };
  }

  entry.count++;
  if (entry.count > maxRequests) {
    return { limited: true, remaining: 0 };
  }
  return { limited: false, remaining: maxRequests - entry.count };
}

// Security headers to apply to all responses
const securityHeaders: Record<string, string> = {
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

// Rate limit configurations per route pattern
const rateLimitConfigs: Record<string, { maxRequests: number; windowMs: number }> = {
  '/api/auth/login': { maxRequests: 5, windowMs: 60000 },
  '/api/auth/forgot-password': { maxRequests: 3, windowMs: 3600000 },
  '/api/auth/reset-password': { maxRequests: 3, windowMs: 3600000 },
  '/api/signup': { maxRequests: 3, windowMs: 3600000 },
  '/api/admin': { maxRequests: 30, windowMs: 60000 },
  '/api': { maxRequests: 100, windowMs: 60000 },
};

// Protected routes that require authentication
const protectedPaths = [
  '/dashboard',
  '/pipeline',
  '/contacts',
  '/organizations',
  '/billing',
  '/settings',
  '/admin',
  '/followups',
  '/workspaces',
];

// Admin-only routes
const adminPaths = ['/admin'];

export async function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname;
  const ip = getClientIp(req);

  // Apply rate limiting for API routes
  if (pathname.startsWith('/api')) {
    // Find matching rate limit config
    let config = rateLimitConfigs['/api']; // Default
    for (const [pattern, cfg] of Object.entries(rateLimitConfigs)) {
      if (pathname.startsWith(pattern) && pattern !== '/api') {
        config = cfg;
        break;
      }
    }

    const key = `${ip}:${pathname.split('/').slice(0, 4).join('/')}`;
    const result = checkRateLimit(key, config.maxRequests, config.windowMs);

    if (result.limited) {
      return new NextResponse(
        JSON.stringify({ error: 'Too many requests. Please try again later.' }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': '60',
            ...securityHeaders,
          },
        }
      );
    }
  }

  // Check authentication for protected routes
  const isProtectedPath = protectedPaths.some(path => pathname.startsWith(path));
  const isAdminPath = adminPaths.some(path => pathname.startsWith(path));

  if (isProtectedPath || isAdminPath) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });

    if (!token) {
      const loginUrl = new URL('/login', req.url);
      loginUrl.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Check admin access
    if (isAdminPath) {
      const role = token.role as string;
      if (role !== 'admin' && role !== 'superAdmin') {
        return new NextResponse(
          JSON.stringify({ error: 'Access denied' }),
          {
            status: 403,
            headers: {
              'Content-Type': 'application/json',
              ...securityHeaders,
            },
          }
        );
      }
    }
  }

  // Continue with the request, add security headers to response
  const response = NextResponse.next();

  // Apply security headers
  for (const [key, value] of Object.entries(securityHeaders)) {
    response.headers.set(key, value);
  }

  // Add CSP header (less strict for development)
  const isDev = process.env.NODE_ENV === 'development';
  const csp = isDev
    ? "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline' https://apps.abacus.ai; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob: https:; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https: wss: ws:;"
    : "default-src 'self'; script-src 'self' 'unsafe-inline' https://apps.abacus.ai; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob: https:; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https:; frame-ancestors 'none'; form-action 'self';";

  response.headers.set('Content-Security-Policy', csp);

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
};
