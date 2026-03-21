export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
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

export interface FollowUp {
  id: string;
  dealId: string;
  deal?: Deal;
  userId: string;
  user?: User;
  title: string;
  description?: string | null;
  dueDate: string;
  dueTime?: string | null;
  priority: string;
  status: string; // pending, completed, cancelled
  reminderSent: boolean;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  isOverdue?: boolean;
  daysUntilDue?: number;
}