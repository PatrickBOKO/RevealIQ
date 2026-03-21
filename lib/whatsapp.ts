// WhatsApp Integration Utilities

/**
 * Format a phone number for WhatsApp
 * Removes all non-numeric characters and ensures proper format
 */
export function formatWhatsAppNumber(phone: string): string {
  // Remove all non-numeric characters except +
  let cleaned = phone.replace(/[^\d+]/g, '');
  
  // Remove leading zeros if there's a country code
  if (cleaned.startsWith('+')) {
    cleaned = cleaned.slice(1);
  } else if (cleaned.startsWith('0')) {
    // If starts with 0, assume it's a local number - remove leading 0
    cleaned = cleaned.slice(1);
  }
  
  return cleaned;
}

/**
 * Generate a WhatsApp URL for direct messaging
 */
export function getWhatsAppUrl(phone: string, message?: string): string {
  const formattedPhone = formatWhatsAppNumber(phone);
  let url = `https://wa.me/${formattedPhone}`;
  
  if (message) {
    url += `?text=${encodeURIComponent(message)}`;
  }
  
  return url;
}

/**
 * Generate a WhatsApp API URL for sending messages (Business API)
 */
export function getWhatsAppApiUrl(phone: string): string {
  const formattedPhone = formatWhatsAppNumber(phone);
  return `https://api.whatsapp.com/send?phone=${formattedPhone}`;
}

/**
 * Open WhatsApp with a pre-filled message
 */
export function openWhatsApp(phone: string, message?: string): void {
  const url = getWhatsAppUrl(phone, message);
  window.open(url, '_blank', 'noopener,noreferrer');
}

/**
 * Generate follow-up message templates
 */
export function getFollowUpTemplate(dealName: string, contactName: string, language: string = 'en'): string {
  const templates: Record<string, string> = {
    en: `Hi ${contactName}, I wanted to follow up regarding ${dealName}. Do you have a moment to discuss?`,
    es: `Hola ${contactName}, quería hacer seguimiento sobre ${dealName}. ¿Tienes un momento para hablar?`,
    fr: `Bonjour ${contactName}, je voulais faire un suivi concernant ${dealName}. Avez-vous un moment pour en discuter?`,
  };
  
  return templates[language] || templates.en;
}

/**
 * Generate deal proposal message template
 */
export function getProposalTemplate(dealName: string, contactName: string, language: string = 'en'): string {
  const templates: Record<string, string> = {
    en: `Hi ${contactName}, I've prepared the proposal for ${dealName}. Would you like to schedule a call to go through the details?`,
    es: `Hola ${contactName}, he preparado la propuesta para ${dealName}. ¿Te gustaría programar una llamada para revisar los detalles?`,
    fr: `Bonjour ${contactName}, j'ai préparé la proposition pour ${dealName}. Souhaitez-vous planifier un appel pour discuter des détails?`,
  };
  
  return templates[language] || templates.en;
}

/**
 * Generate thank you message template
 */
export function getThankYouTemplate(contactName: string, language: string = 'en'): string {
  const templates: Record<string, string> = {
    en: `Hi ${contactName}, thank you for your time today. Looking forward to working with you!`,
    es: `Hola ${contactName}, gracias por tu tiempo hoy. ¡Espero trabajar contigo!`,
    fr: `Bonjour ${contactName}, merci pour votre temps aujourd'hui. J'ai hâte de travailler avec vous!`,
  };
  
  return templates[language] || templates.en;
}

/**
 * Check if a phone number appears to be a valid WhatsApp number
 */
export function isValidWhatsAppNumber(phone: string): boolean {
  const cleaned = formatWhatsAppNumber(phone);
  // WhatsApp numbers should be at least 10 digits (without country code) or 11+ with country code
  return cleaned.length >= 10 && /^\d+$/.test(cleaned);
}

/**
 * Get country code from phone number
 */
export function getCountryCode(phone: string): string | null {
  const cleaned = formatWhatsAppNumber(phone);
  
  // Common country codes
  const countryCodes: Record<string, string> = {
    '1': 'US/CA',
    '27': 'ZA',
    '33': 'FR',
    '34': 'ES',
    '44': 'UK',
    '49': 'DE',
    '237': 'CM',
    '225': 'CI',
    '221': 'SN',
  };
  
  for (const [code, country] of Object.entries(countryCodes)) {
    if (cleaned.startsWith(code)) {
      return country;
    }
  }
  
  return null;
}
