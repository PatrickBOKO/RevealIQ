export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  currency: string;
  language: string;
  notifyEmail: boolean;
  notifyWhatsApp: boolean;
  whatsapp?: string | null;
  createdAt: string;
}

export interface Organization {
  id: string;
  companyName: string;
  industry?: string | null;
  website?: string | null;
  location?: string | null;
  size?: string | null;
  annualRevenue?: string | null;
  ownerId: string;
  owner?: User;
  createdAt: string;
  _count?: { contacts: number; deals: number };
}

export interface Contact {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  position?: string | null;
  notes?: string | null;
  organizationId?: string | null;
  organization?: Organization | null;
  ownerId: string;
  owner?: User;
  createdAt: string;
}

export interface Deal {
  id: string;
  name: string;
  organizationId?: string | null;
  organization?: Organization | null;
  contactId?: string | null;
  contact?: Contact | null;
  ownerId: string;
  owner?: User;
  stage: string;
  status: string;
  value: string | number;
  currency: string;
  probability: number;
  expectedClose?: string | null;
  source?: string | null;
  lossReason?: string | null;
  priority: string;
  notes?: string | null;
  lastContactDate: string;
  createdAt: string;
  updatedAt: string;
  activities?: Activity[];
}

export interface Activity {
  id: string;
  dealId: string;
  userId: string;
  user?: User;
  type: string;
  notes?: string | null;
  date: string;
  createdAt: string;
}

export interface DashboardMetrics {
  totalPipelineValue: number;
  forecastRevenue: number;
  ytdRevenue: number;
  dealsWon: number;
  dealsLost: number;
  winRate: number;
  leadCount: number;
  avgDealValue: number;
  followUpCount: number;
}

export interface MonthlyRevenue {
  month: string;
  revenue: number;
  forecast: number;
}

export interface PipelineStage {
  stage: string;
  count: number;
  value: number;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  ownerId: string;
  owner?: User;
  plan: string;
  createdAt: string;
  updatedAt: string;
  members?: WorkspaceMember[];
  _count?: { members: number; deals: number; contacts: number };
}

export interface WorkspaceMember {
  id: string;
  workspaceId: string;
  userId: string;
  role: string;
  joinedAt: string;
  user?: User;
  workspace?: Workspace;
}

export interface Discount {
  id: string;
  code: string;
  description?: string | null;
  type: string;
  value: string | number;
  currency?: string | null;
  maxUses?: number | null;
  usedCount: number;
  minPlanLevel?: string | null;
  validFrom: string;
  validUntil?: string | null;
  active: boolean;
  createdBy: string;
  createdAt: string;
}

export interface NotificationLog {
  id: string;
  userId: string;
  type: string;
  channel: string;
  subject?: string | null;
  message: string;
  status: string;
  createdAt: string;
}

export interface CurrencyConfig {
  code: string;
  symbol: string;
  name: string;
  rate: number;
}