/**
 * Input Sanitization Utilities
 * XSS Prevention and Data Cleaning
 */

// HTML entities for escaping
const htmlEntities: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#x27;',
  '/': '&#x2F;',
  '`': '&#x60;',
  '=': '&#x3D;',
};

/**
 * Escape HTML special characters to prevent XSS
 */
export function escapeHtml(str: string): string {
  if (typeof str !== 'string') return '';
  return str.replace(/[&<>"'`=/]/g, char => htmlEntities[char] || char);
}

/**
 * Remove all HTML tags from a string
 */
export function stripHtml(str: string): string {
  if (typeof str !== 'string') return '';
  return str.replace(/<[^>]*>/g, '');
}

/**
 * Sanitize a string for safe use in HTML context
 */
export function sanitizeString(str: string | null | undefined): string {
  if (!str) return '';
  if (typeof str !== 'string') return '';
  
  // Remove null bytes
  let sanitized = str.replace(/\0/g, '');
  
  // Strip HTML tags
  sanitized = stripHtml(sanitized);
  
  // Escape remaining special characters
  sanitized = escapeHtml(sanitized);
  
  // Trim whitespace
  sanitized = sanitized.trim();
  
  return sanitized;
}

/**
 * Sanitize a string for safe storage (less aggressive than HTML output)
 */
export function sanitizeForStorage(str: string | null | undefined): string {
  if (!str) return '';
  if (typeof str !== 'string') return '';
  
  // Remove null bytes
  let sanitized = str.replace(/\0/g, '');
  
  // Remove potential script tags and event handlers
  sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  sanitized = sanitized.replace(/on\w+\s*=/gi, '');
  
  // Remove javascript: URLs
  sanitized = sanitized.replace(/javascript:/gi, '');
  
  // Remove data: URLs with potential script content
  sanitized = sanitized.replace(/data:\s*[^,]+,/gi, (match) => {
    if (match.toLowerCase().includes('script') || match.toLowerCase().includes('html')) {
      return '';
    }
    return match;
  });
  
  // Trim whitespace
  sanitized = sanitized.trim();
  
  return sanitized;
}

/**
 * Sanitize email address
 */
export function sanitizeEmail(email: string | null | undefined): string {
  if (!email) return '';
  if (typeof email !== 'string') return '';
  
  // Remove any HTML/script attempts
  let sanitized = stripHtml(email);
  
  // Normalize
  sanitized = sanitized.toLowerCase().trim();
  
  // Basic email validation - remove invalid characters
  sanitized = sanitized.replace(/[^a-z0-9.@_+-]/g, '');
  
  return sanitized;
}

/**
 * Sanitize phone number
 */
export function sanitizePhone(phone: string | null | undefined): string {
  if (!phone) return '';
  if (typeof phone !== 'string') return '';
  
  // Keep only valid phone characters
  return phone.replace(/[^\d\s\-+()]/g, '').trim();
}

/**
 * Sanitize URL
 */
export function sanitizeUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (typeof url !== 'string') return '';
  
  const trimmed = url.trim();
  
  // Block dangerous protocols
  const dangerousProtocols = ['javascript:', 'data:', 'vbscript:', 'file:'];
  const lowerUrl = trimmed.toLowerCase();
  
  for (const protocol of dangerousProtocols) {
    if (lowerUrl.startsWith(protocol)) {
      return '';
    }
  }
  
  // Allow http, https, and protocol-relative URLs
  if (!trimmed.match(/^(https?:\/\/|\/\/)/i) && trimmed.includes('.')) {
    return `https://${trimmed}`;
  }
  
  return trimmed;
}

/**
 * Sanitize an object's string properties recursively
 */
export function sanitizeObject<T extends Record<string, unknown>>(
  obj: T,
  options: { forStorage?: boolean } = {}
): T {
  if (!obj || typeof obj !== 'object') return obj;
  
  const sanitizeFn = options.forStorage ? sanitizeForStorage : sanitizeString;
  
  const result: Record<string, unknown> = {};
  
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      result[key] = sanitizeFn(value);
    } else if (Array.isArray(value)) {
      result[key] = value.map(item => {
        if (typeof item === 'string') {
          return sanitizeFn(item);
        } else if (typeof item === 'object' && item !== null) {
          return sanitizeObject(item as Record<string, unknown>, options);
        }
        return item;
      });
    } else if (typeof value === 'object' && value !== null) {
      result[key] = sanitizeObject(value as Record<string, unknown>, options);
    } else {
      result[key] = value;
    }
  }
  
  return result as T;
}

/**
 * Validate and sanitize file name
 */
export function sanitizeFileName(name: string): string {
  if (!name || typeof name !== 'string') return '';
  
  // Remove path traversal attempts
  let sanitized = name.replace(/\.\./g, '');
  
  // Remove dangerous characters
  sanitized = sanitized.replace(/[<>:"/\\|?*\x00-\x1f]/g, '');
  
  // Limit length
  sanitized = sanitized.substring(0, 255);
  
  return sanitized.trim();
}

/**
 * Sanitize SQL-like input patterns (defense in depth - Prisma handles this)
 */
export function sanitizeSqlInput(input: string): string {
  if (!input || typeof input !== 'string') return '';
  
  // Remove common SQL injection patterns
  let sanitized = input;
  
  // Remove SQL comments
  sanitized = sanitized.replace(/--/g, '');
  sanitized = sanitized.replace(/\/\*[\s\S]*?\*\//g, '');
  
  // Remove common SQL keywords in suspicious contexts
  const sqlPatterns = [
    /'\s*OR\s+'1'\s*=\s*'1/gi,
    /'\s*OR\s+1\s*=\s*1/gi,
    /;\s*DROP\s+TABLE/gi,
    /;\s*DELETE\s+FROM/gi,
    /;\s*INSERT\s+INTO/gi,
    /;\s*UPDATE\s+.+\s+SET/gi,
    /UNION\s+SELECT/gi,
  ];
  
  for (const pattern of sqlPatterns) {
    sanitized = sanitized.replace(pattern, '');
  }
  
  return sanitized;
}
