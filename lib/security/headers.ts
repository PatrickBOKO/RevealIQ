/**
 * Security Headers Configuration
 * Enterprise-grade security headers for production
 */

/**
 * Security headers to apply to all responses
 */
export const securityHeaders: Record<string, string> = {
  // Prevent clickjacking
  'X-Frame-Options': 'DENY',
  
  // Prevent MIME type sniffing
  'X-Content-Type-Options': 'nosniff',
  
  // XSS Protection (legacy browsers)
  'X-XSS-Protection': '1; mode=block',
  
  // Referrer Policy
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  
  // Permissions Policy (formerly Feature-Policy)
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  
  // Strict Transport Security (HTTPS only)
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
};

/**
 * Content Security Policy configuration
 */
export const cspConfig = {
  defaultSrc: ["'self'"],
  scriptSrc: [
    "'self'",
    "'unsafe-eval'", // Required for Next.js in dev
    "'unsafe-inline'", // Required for some UI libraries
    'https://cdn.jsdelivr.net',
    'https://www.googletagmanager.com',
  ],
  styleSrc: [
    "'self'",
    "'unsafe-inline'", // Required for styled-components/tailwind
    'https://fonts.googleapis.com',
  ],
  imgSrc: [
    "'self'",
    'data:',
    'blob:',
    'https:',
  ],
  fontSrc: [
    "'self'",
    'https://fonts.gstatic.com',
  ],
  connectSrc: [
    "'self'",
    'https://api.abacus.ai',
    'https://medici-holding.abacus.ai',
    'wss:',
    'ws:',
  ],
  frameSrc: ["'none'"],
  objectSrc: ["'none'"],
  baseUri: ["'self'"],
  formAction: ["'self'"],
  upgradeInsecureRequests: true,
};

/**
 * Build CSP header string
 */
export function buildCspHeader(config: typeof cspConfig): string {
  const directives: string[] = [];
  
  for (const [key, value] of Object.entries(config)) {
    if (key === 'upgradeInsecureRequests' && value) {
      directives.push('upgrade-insecure-requests');
    } else if (Array.isArray(value)) {
      const directiveKey = key.replace(/([A-Z])/g, '-$1').toLowerCase();
      directives.push(`${directiveKey} ${value.join(' ')}`);
    }
  }
  
  return directives.join('; ');
}

/**
 * Get all security headers including CSP
 */
export function getSecurityHeaders(options?: { 
  includeCSP?: boolean;
  isDev?: boolean;
}): Record<string, string> {
  const headers: Record<string, string> = { ...securityHeaders };
  
  if (options?.includeCSP) {
    // In development, relax some CSP rules
    const csp = options?.isDev 
      ? { ...cspConfig, scriptSrc: [...cspConfig.scriptSrc, "'unsafe-eval'"] }
      : cspConfig;
    
    headers['Content-Security-Policy'] = buildCspHeader(csp);
  }
  
  return headers;
}

/**
 * Apply security headers to a Next.js response
 */
export function applySecurityHeaders(
  response: Response,
  options?: { includeCSP?: boolean; isDev?: boolean }
): Response {
  const headers = getSecurityHeaders(options);
  
  for (const [key, value] of Object.entries(headers)) {
    response.headers.set(key, value);
  }
  
  return response;
}

/**
 * CORS configuration
 */
export const corsConfig = {
  allowedOrigins: [
    process.env.NEXTAUTH_URL || 'http://localhost:3000',
    'https://medici-holding.abacus.ai',
  ],
  allowedMethods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-CSRF-Token'],
  credentials: true,
  maxAge: 86400, // 24 hours
};

/**
 * Get CORS headers for a request
 */
export function getCorsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': corsConfig.allowedMethods.join(', '),
    'Access-Control-Allow-Headers': corsConfig.allowedHeaders.join(', '),
    'Access-Control-Max-Age': String(corsConfig.maxAge),
  };
  
  if (corsConfig.credentials) {
    headers['Access-Control-Allow-Credentials'] = 'true';
  }
  
  // Check if origin is allowed
  if (origin && corsConfig.allowedOrigins.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  
  return headers;
}
