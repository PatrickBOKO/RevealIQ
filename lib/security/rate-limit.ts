/**
 * Rate Limiting Utilities
 * In-memory rate limiter for API protection
 */

import { NextRequest, NextResponse } from 'next/server';

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

interface RateLimitConfig {
  windowMs: number;      // Time window in milliseconds
  maxRequests: number;   // Max requests per window
  message?: string;      // Custom error message
  keyGenerator?: (req: NextRequest) => string;  // Custom key generator
}

// In-memory store (for single-instance deployments)
// For production with multiple instances, use Redis
const rateLimitStore = new Map<string, RateLimitEntry>();

// Cleanup old entries periodically
const CLEANUP_INTERVAL = 60 * 1000; // 1 minute
let lastCleanup = Date.now();

function cleanupExpiredEntries(): void {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL) return;
  
  lastCleanup = now;
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetTime < now) {
      rateLimitStore.delete(key);
    }
  }
}

/**
 * Get client identifier from request
 */
function getClientId(req: NextRequest): string {
  // Try to get real IP from various headers (for proxied requests)
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  
  const realIp = req.headers.get('x-real-ip');
  if (realIp) {
    return realIp;
  }
  
  // Fallback to a hash of available identifiers
  const userAgent = req.headers.get('user-agent') || 'unknown';
  return `ua:${hashCode(userAgent)}`;
}

/**
 * Simple hash function for strings
 */
function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash);
}

/**
 * Check rate limit and return result
 */
export function checkRateLimit(
  identifier: string,
  config: RateLimitConfig
): { limited: boolean; remaining: number; resetTime: number } {
  cleanupExpiredEntries();
  
  const now = Date.now();
  const entry = rateLimitStore.get(identifier);
  
  if (!entry || entry.resetTime < now) {
    // Create new entry
    rateLimitStore.set(identifier, {
      count: 1,
      resetTime: now + config.windowMs,
    });
    return { limited: false, remaining: config.maxRequests - 1, resetTime: now + config.windowMs };
  }
  
  // Increment count
  entry.count++;
  
  if (entry.count > config.maxRequests) {
    return { limited: true, remaining: 0, resetTime: entry.resetTime };
  }
  
  return { limited: false, remaining: config.maxRequests - entry.count, resetTime: entry.resetTime };
}

/**
 * Rate limit middleware factory
 */
export function rateLimit(config: RateLimitConfig) {
  return async function rateLimitMiddleware(
    req: NextRequest
  ): Promise<NextResponse | null> {
    const key = config.keyGenerator 
      ? config.keyGenerator(req) 
      : `${getClientId(req)}:${req.nextUrl.pathname}`;
    
    const result = checkRateLimit(key, config);
    
    if (result.limited) {
      return NextResponse.json(
        { 
          error: config.message || 'Too many requests. Please try again later.',
          retryAfter: Math.ceil((result.resetTime - Date.now()) / 1000)
        },
        { 
          status: 429,
          headers: {
            'Retry-After': String(Math.ceil((result.resetTime - Date.now()) / 1000)),
            'X-RateLimit-Limit': String(config.maxRequests),
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': String(Math.ceil(result.resetTime / 1000)),
          }
        }
      );
    }
    
    return null; // Not limited, continue
  };
}

// ==================== Pre-configured Rate Limiters ====================

/**
 * Strict rate limiter for authentication endpoints
 * 5 requests per minute
 */
export const authRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 5,
  message: 'Too many authentication attempts. Please try again in a minute.',
});

/**
 * Rate limiter for signup endpoint
 * 3 requests per hour per IP
 */
export const signupRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  maxRequests: 3,
  message: 'Too many signup attempts. Please try again later.',
});

/**
 * Rate limiter for password reset
 * 3 requests per hour
 */
export const passwordResetRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  maxRequests: 3,
  message: 'Too many password reset attempts. Please try again later.',
});

/**
 * Standard API rate limiter
 * 100 requests per minute
 */
export const apiRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 100,
  message: 'Rate limit exceeded. Please slow down.',
});

/**
 * Admin API rate limiter
 * 30 requests per minute
 */
export const adminRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 30,
  message: 'Admin rate limit exceeded.',
});

/**
 * Utility to apply rate limiting in API routes
 */
export async function withRateLimit(
  req: NextRequest,
  limiter: ReturnType<typeof rateLimit>
): Promise<NextResponse | null> {
  return limiter(req);
}

/**
 * Get rate limit headers for successful responses
 */
export function getRateLimitHeaders(
  identifier: string,
  config: RateLimitConfig
): Record<string, string> {
  const result = checkRateLimit(identifier, config);
  return {
    'X-RateLimit-Limit': String(config.maxRequests),
    'X-RateLimit-Remaining': String(result.remaining),
    'X-RateLimit-Reset': String(Math.ceil(result.resetTime / 1000)),
  };
}
