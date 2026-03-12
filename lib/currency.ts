export interface CurrencyInfo {
  code: string;
  symbol: string;
  name: string;
  locale: string;
  rate: number;
}

export const CURRENCIES: Record<string, CurrencyInfo> = {
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', locale: 'en-US', rate: 1 },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', locale: 'fr-FR', rate: 0.92 },
  ZAR: { code: 'ZAR', symbol: 'R', name: 'South African Rand', locale: 'en-ZA', rate: 18.5 },
  XOF: { code: 'XOF', symbol: 'CFA', name: 'CFA Franc', locale: 'fr-FR', rate: 603 },
};

export const CURRENCY_OPTIONS = Object.values(CURRENCIES).map((c) => ({
  value: c.code,
  label: `${c.symbol} ${c.code} - ${c.name}`,
}));

export function convertCurrency(amount: number, from: string, to: string): number {
  const fromRate = CURRENCIES[from]?.rate || 1;
  const toRate = CURRENCIES[to]?.rate || 1;
  const usdAmount = amount / fromRate;
  return usdAmount * toRate;
}

export function formatCurrencyValue(
  value: number | string | null | undefined,
  currencyCode: string = 'USD'
): string {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (num == null || isNaN(num)) return `${CURRENCIES[currencyCode]?.symbol || '$'}0`;
  const currency = CURRENCIES[currencyCode] || CURRENCIES.USD;
  if (currencyCode === 'XOF') {
    return `${Math.round(num).toLocaleString()} CFA`;
  }
  try {
    return new Intl.NumberFormat(currency.locale, {
      style: 'currency',
      currency: currency.code,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(num);
  } catch {
    return `${currency.symbol}${Math.round(num).toLocaleString()}`;
  }
}

export function getPriceInCurrency(baseUSD: number, currencyCode: string): number {
  return Math.round(convertCurrency(baseUSD, 'USD', currencyCode));
}