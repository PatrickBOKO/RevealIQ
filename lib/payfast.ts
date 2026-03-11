import crypto from 'crypto';

// PayFast Configuration
const PAYFAST_CONFIG = {
  sandbox: process.env.PAYFAST_SANDBOX === 'true',
  merchantId: process.env.PAYFAST_MERCHANT_ID || '',
  merchantKey: process.env.PAYFAST_MERCHANT_KEY || '',
  passphrase: process.env.PAYFAST_PASSPHRASE || '',
  returnUrl: process.env.NEXTAUTH_URL + '/billing?status=success',
  cancelUrl: process.env.NEXTAUTH_URL + '/billing?status=cancelled',
  notifyUrl: process.env.NEXTAUTH_URL + '/api/payments/webhook',
};

export const PAYFAST_URL = PAYFAST_CONFIG.sandbox
  ? 'https://sandbox.payfast.co.za/eng/process'
  : 'https://www.payfast.co.za/eng/process';

export const PAYFAST_VALIDATE_URL = PAYFAST_CONFIG.sandbox
  ? 'https://sandbox.payfast.co.za/eng/query/validate'
  : 'https://www.payfast.co.za/eng/query/validate';

// Subscription Plans
export const SUBSCRIPTION_PLANS = {
  starter: {
    id: 'starter',
    name: 'Starter',
    description: 'Perfect for freelancers and solo consultants',
    priceMonthly: 299, // ZAR
    priceYearly: 2990, // ZAR (save ~17%)
    features: [
      'Up to 100 contacts',
      'Up to 50 deals',
      'Basic reporting',
      'Email support',
      '1 user',
    ],
  },
  professional: {
    id: 'professional',
    name: 'Professional',
    description: 'Ideal for growing businesses',
    priceMonthly: 599,
    priceYearly: 5990,
    features: [
      'Unlimited contacts',
      'Unlimited deals',
      'Advanced reporting',
      'Priority support',
      'Up to 5 users',
      'API access',
      'Custom fields',
    ],
    popular: true,
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise',
    description: 'For large teams and organizations',
    priceMonthly: 1299,
    priceYearly: 12990,
    features: [
      'Everything in Professional',
      'Unlimited users',
      'Dedicated support',
      'Custom integrations',
      'SSO authentication',
      'Advanced security',
      'Custom branding',
    ],
  },
};

export type PlanId = keyof typeof SUBSCRIPTION_PLANS;

// Generate PayFast signature
export function generateSignature(data: Record<string, string>, passphrase?: string): string {
  // PayFast requires specific ordering: not alphabetically, but in the order they appear
  // However, for consistency, we'll create the string from the data object keys in their natural order
  // The key requirement is that the string uses URL encoding where spaces become +
  
  // Helper function for PayFast URL encoding
  const pfUrlEncode = (str: string) => {
    return encodeURIComponent(str)
      .replace(/%20/g, '+')
      .replace(/'/g, '%27');
  };

  // Build parameter string in the exact order the fields appear
  const paramParts: string[] = [];
  
  // PayFast expects fields in a specific order for signature
  const fieldOrder = [
    'merchant_id', 'merchant_key', 'return_url', 'cancel_url', 'notify_url',
    'name_first', 'name_last', 'email_address', 'm_payment_id', 'amount',
    'item_name', 'item_description', 'subscription_type', 'frequency', 'cycles'
  ];

  for (const key of fieldOrder) {
    if (key in data && data[key] !== '' && data[key] !== undefined) {
      paramParts.push(`${key}=${pfUrlEncode(data[key])}`);
    }
  }

  // Add any remaining fields not in the order list
  for (const key of Object.keys(data)) {
    if (!fieldOrder.includes(key) && key !== 'signature' && data[key] !== '' && data[key] !== undefined) {
      paramParts.push(`${key}=${pfUrlEncode(data[key])}`);
    }
  }

  let paramString = paramParts.join('&');

  // Add passphrase if provided
  if (passphrase) {
    paramString += `&passphrase=${pfUrlEncode(passphrase)}`;
  }

  return crypto.createHash('md5').update(paramString).digest('hex');
}

// Build PayFast payment data
export function buildPaymentData(params: {
  paymentId: string;
  amount: number;
  itemName: string;
  itemDescription?: string;
  email: string;
  firstName?: string;
  lastName?: string;
  subscriptionType?: 1 | 2; // 1 = subscription, 2 = once-off
  frequency?: 3 | 4 | 5 | 6; // 3=monthly, 4=quarterly, 5=biannually, 6=annually
  cycles?: number; // 0 = indefinite
}): Record<string, string> {
  const data: Record<string, string> = {
    merchant_id: PAYFAST_CONFIG.merchantId,
    merchant_key: PAYFAST_CONFIG.merchantKey,
    return_url: PAYFAST_CONFIG.returnUrl,
    cancel_url: PAYFAST_CONFIG.cancelUrl,
    notify_url: PAYFAST_CONFIG.notifyUrl,
    m_payment_id: params.paymentId,
    amount: params.amount.toFixed(2),
    item_name: params.itemName.substring(0, 100),
    email_address: params.email,
  };

  if (params.itemDescription) {
    data.item_description = params.itemDescription.substring(0, 255);
  }

  if (params.firstName) {
    data.name_first = params.firstName;
  }

  if (params.lastName) {
    data.name_last = params.lastName;
  }

  // For subscription payments
  if (params.subscriptionType) {
    data.subscription_type = params.subscriptionType.toString();
    if (params.frequency) {
      data.frequency = params.frequency.toString();
    }
    if (params.cycles !== undefined) {
      data.cycles = params.cycles.toString();
    }
  }

  // Generate signature
  data.signature = generateSignature(data, PAYFAST_CONFIG.passphrase);

  return data;
}

// Validate PayFast ITN (Instant Transaction Notification)
export async function validateITN(pfData: Record<string, string>, pfParamString: string): Promise<boolean> {
  // 1. Verify signature
  const tempData = { ...pfData };
  delete tempData.signature;
  const calculatedSignature = generateSignature(tempData, PAYFAST_CONFIG.passphrase);
  
  if (calculatedSignature !== pfData.signature) {
    console.error('PayFast signature mismatch');
    return false;
  }

  // 2. Verify source IP (PayFast IPs)
  // In production, you should verify the request comes from PayFast IPs
  // PayFast IPs: 197.97.145.144/28, 197.85.208.0/28, 102.216.32.0/22, 2c0f:f900:4::/48

  // 3. Verify data with PayFast server
  try {
    const response = await fetch(PAYFAST_VALIDATE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: pfParamString,
    });

    const result = await response.text();
    return result === 'VALID';
  } catch (error) {
    console.error('PayFast validation error:', error);
    return false;
  }
}

// Check if PayFast is configured
export function isPayFastConfigured(): boolean {
  return Boolean(
    PAYFAST_CONFIG.merchantId &&
    PAYFAST_CONFIG.merchantKey
  );
}

// Get PayFast test credentials info
export function getTestCredentialsInfo() {
  return {
    sandbox: true,
    merchantId: '10000100',
    merchantKey: '46f0cd694581a',
    passphrase: 'jt7NOE43FZPn',
    testCards: [
      { type: 'Visa', number: '4000000000000002', cvv: '123', expiry: 'Any future date' },
      { type: 'Mastercard', number: '5200000000000015', cvv: '123', expiry: 'Any future date' },
    ],
    instructions: [
      '1. Create a PayFast sandbox account at https://sandbox.payfast.co.za',
      '2. Get your Merchant ID and Merchant Key from Settings > Integration',
      '3. Set PAYFAST_SANDBOX=true in .env',
      '4. Add PAYFAST_MERCHANT_ID, PAYFAST_MERCHANT_KEY, and PAYFAST_PASSPHRASE to .env',
    ],
  };
}
