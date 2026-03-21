// Multi-currency support for RevealIQ
// Supports USD, EUR, ZAR, XOF (Franc CFA - West Africa)

export type CurrencyCode = 'USD' | 'EUR' | 'ZAR' | 'XOF';

export interface Currency {
  code: CurrencyCode;
  name: string;
  symbol: string;
  locale: string;
  rate: number; // Conversion rate from USD
}

export const currencies: Record<CurrencyCode, Currency> = {
  USD: {
    code: 'USD',
    name: 'US Dollar',
    symbol: '$',
    locale: 'en-US',
    rate: 1,
  },
  EUR: {
    code: 'EUR',
    name: 'Euro',
    symbol: '€',
    locale: 'de-DE',
    rate: 0.92, // Approximate rate
  },
  ZAR: {
    code: 'ZAR',
    name: 'South African Rand',
    symbol: 'R',
    locale: 'en-ZA',
    rate: 18.5, // Approximate rate
  },
  XOF: {
    code: 'XOF',
    name: 'Franc CFA (BCEAO)',
    symbol: 'FCFA',
    locale: 'fr-SN',
    rate: 602,
  },
};

// Base pricing in USD
export const basePricing = {
  starter: {
    monthly: 19,
    yearly: 190, // ~2 months free
  },
  professional: {
    monthly: 49,
    yearly: 490,
  },
  enterprise: {
    monthly: 99,
    yearly: 990,
  },
};

export function convertPrice(amountUSD: number, toCurrency: CurrencyCode): number {
  const currency = currencies[toCurrency];
  return Math.round(amountUSD * currency.rate);
}

export function formatCurrencyAmount(amount: number, currencyCode: CurrencyCode): string {
  const currency = currencies[currencyCode];
  
  if (currencyCode === 'XOF') {
    return `${Math.round(amount).toLocaleString('fr-FR')} ${currency.symbol}`;
  }
  
  return new Intl.NumberFormat(currency.locale, {
    style: 'currency',
    currency: currencyCode,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getPricingForCurrency(currencyCode: CurrencyCode) {
  return {
    starter: {
      monthly: convertPrice(basePricing.starter.monthly, currencyCode),
      yearly: convertPrice(basePricing.starter.yearly, currencyCode),
    },
    professional: {
      monthly: convertPrice(basePricing.professional.monthly, currencyCode),
      yearly: convertPrice(basePricing.professional.yearly, currencyCode),
    },
    enterprise: {
      monthly: convertPrice(basePricing.enterprise.monthly, currencyCode),
      yearly: convertPrice(basePricing.enterprise.yearly, currencyCode),
    },
  };
}

export function getCurrencyForLanguage(language: string): CurrencyCode {
  const languageCurrencyMap: Record<string, CurrencyCode> = {
    en: 'USD',
    fr: 'EUR',
    es: 'EUR',
  };
  return languageCurrencyMap[language] || 'USD';
}

export function getAllCurrencies(): Currency[] {
  return Object.values(currencies);
}
