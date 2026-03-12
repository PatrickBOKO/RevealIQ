export function formatWhatsAppNumber(phone: string): string {
  return phone.replace(/[\s\-\(\)\.]+/g, '').replace(/^0+/, '');
}

export function getWhatsAppLink(phone: string, message?: string): string {
  const cleaned = formatWhatsAppNumber(phone);
  const num = cleaned.startsWith('+') ? cleaned.slice(1) : cleaned;
  const base = `https://wa.me/${num}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function getWhatsAppApiLink(phone: string, message?: string): string {
  const cleaned = formatWhatsAppNumber(phone);
  const num = cleaned.startsWith('+') ? cleaned.slice(1) : cleaned;
  const base = `https://api.whatsapp.com/send?phone=${num}`;
  return message ? `${base}&text=${encodeURIComponent(message)}` : base;
}