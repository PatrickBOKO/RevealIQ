'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import MainLayout from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTranslation } from '@/contexts/language-context';
import { formatCurrencyAmount, CurrencyCode, currencies } from '@/lib/currency';
import {
  Users,
  CreditCard,
  Tag,
  TrendingUp,
  DollarSign,
  UserPlus,
  Search,
  MoreHorizontal,
  Pencil,
  Trash2,
  Shield,
  ShieldCheck,
  User,
  Mail,
  Calendar,
  CheckCircle,
  XCircle,
  AlertCircle,
  Copy,
  RefreshCw,
  Download,
  Settings,
  BarChart3,
  Percent,
  Hash,
  Clock,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  subscription?: {
    plan: string;
    status: string;
  };
  _count?: {
    deals: number;
    contacts: number;
  };
}

interface AdminSubscription {
  id: string;
  userId: string;
  plan: string;
  status: string;
  amount: string;
  currency: string;
  billingCycle: string;
  currentPeriodEnd: string | null;
  user: {
    name: string;
    email: string;
  };
}

interface AdminDiscount {
  id: string;
  code: string;
  type: string;
  value: string;
  description: string;
  maxUses: number | null;
  usedCount: number;
  validFrom: string;
  validUntil: string | null;
  active: boolean;
  minPlanLevel: string | null;
}

interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  totalRevenue: number;
  monthlyRevenue: number;
  activeSubscriptions: number;
  conversionRate: number;
  currency: CurrencyCode;
}

export default function AdminPage() {
  const { t } = useTranslation();
  const { data: session, status } = useSession();
  const router = useRouter();
  
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [subscriptions, setSubscriptions] = useState<AdminSubscription[]>([]);
  const [discounts, setDiscounts] = useState<AdminDiscount[]>([]);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  
  // Modals
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [discountModalOpen, setDiscountModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [editingDiscount, setEditingDiscount] = useState<AdminDiscount | null>(null);
  
  // Forms
  const [userForm, setUserForm] = useState({ name: '', email: '', password: '', role: 'user' });
  const [discountForm, setDiscountForm] = useState({
    code: '',
    type: 'percentage',
    value: '',
    description: '',
    maxUses: '',
    validUntil: '',
    minPlanLevel: '',
    active: true,
  });

  useEffect(() => {
    if (status === 'authenticated') {
      const userRole = (session?.user as any)?.role;
      if (userRole !== 'admin' && userRole !== 'superAdmin') {
        toast.error(t('admin.accessDenied'));
        router.push('/dashboard');
        return;
      }
      fetchData();
    }
  }, [status, session]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, subscriptionsRes, discountsRes] = await Promise.all([
        fetch('/api/admin/stats'),
        fetch('/api/admin/users'),
        fetch('/api/admin/subscriptions'),
        fetch('/api/admin/discounts'),
      ]);

      if (statsRes.ok) setStats(await statsRes.json());
      if (usersRes.ok) setUsers(await usersRes.json());
      if (subscriptionsRes.ok) setSubscriptions(await subscriptionsRes.json());
      if (discountsRes.ok) setDiscounts(await discountsRes.json());
    } catch (error) {
      console.error('Error fetching admin data:', error);
      toast.error(t('errors.genericError'));
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userForm),
      });

      if (res.ok) {
        toast.success(t('admin.userCreated'));
        setUserModalOpen(false);
        setUserForm({ name: '', email: '', password: '', role: 'user' });
        fetchData();
      } else {
        const data = await res.json();
        toast.error(data.error || t('errors.genericError'));
      }
    } catch (error) {
      toast.error(t('errors.genericError'));
    }
  };

  const handleUpdateUser = async (userId: string, updates: Partial<AdminUser>) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });

      if (res.ok) {
        toast.success(t('admin.userUpdated'));
        fetchData();
      } else {
        toast.error(t('errors.genericError'));
      }
    } catch (error) {
      toast.error(t('errors.genericError'));
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm(t('admin.confirmDeleteUser'))) return;

    try {
      const res = await fetch(`/api/admin/users/${userId}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success(t('admin.userDeleted'));
        fetchData();
      }
    } catch (error) {
      toast.error(t('errors.genericError'));
    }
  };

  const handleCreateDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/discounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...discountForm,
          value: parseFloat(discountForm.value),
          maxUses: discountForm.maxUses ? parseInt(discountForm.maxUses) : null,
          validUntil: discountForm.validUntil || null,
          minPlanLevel: discountForm.minPlanLevel || null,
        }),
      });

      if (res.ok) {
        toast.success(t('admin.discountCreated'));
        setDiscountModalOpen(false);
        setDiscountForm({ code: '', type: 'percentage', value: '', description: '', maxUses: '', validUntil: '', minPlanLevel: '', active: true });
        fetchData();
      } else {
        const data = await res.json();
        toast.error(data.error || t('errors.genericError'));
      }
    } catch (error) {
      toast.error(t('errors.genericError'));
    }
  };

  const handleDeleteDiscount = async (discountId: string) => {
    if (!confirm(t('common.confirm') + '?')) return;

    try {
      const res = await fetch(`/api/admin/discounts/${discountId}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success(t('admin.discountDeleted'));
        fetchData();
      }
    } catch (error) {
      toast.error(t('errors.genericError'));
    }
  };

  const generateDiscountCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = 'REVEAL';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setDiscountForm({ ...discountForm, code });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success(t('common.copied'));
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'superAdmin': return <ShieldCheck className="w-4 h-4 text-purple-600" />;
      case 'admin': return <Shield className="w-4 h-4 text-blue-600" />;
      default: return <User className="w-4 h-4 text-gray-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { color: string; icon: React.ReactNode }> = {
      active: { color: 'bg-green-100 text-green-800', icon: <CheckCircle className="w-3 h-3" /> },
      pending: { color: 'bg-yellow-100 text-yellow-800', icon: <AlertCircle className="w-3 h-3" /> },
      cancelled: { color: 'bg-red-100 text-red-800', icon: <XCircle className="w-3 h-3" /> },
      expired: { color: 'bg-gray-100 text-gray-800', icon: <Clock className="w-3 h-3" /> },
    };
    const c = config[status] || config.pending;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${c.color}`}>
        {c.icon} {status}
      </span>
    );
  };

  if (loading) {
    return (
      <MainLayout title={t('admin.title')} subtitle={t('admin.subtitle')}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent" />
        </div>
      </MainLayout>
    );
  }

  const currency = stats?.currency || 'USD';

  return (
    <MainLayout title={t('admin.title')} subtitle={t('admin.subtitle')}>
      <div className="space-y-6">
        {/* Stats Overview */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-xl">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats?.totalUsers || 0}</p>
                <p className="text-xs text-gray-500">{t('admin.totalUsers')}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-xl">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats?.activeUsers || 0}</p>
                <p className="text-xs text-gray-500">{t('admin.activeUsers')}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-xl">
                <CreditCard className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats?.activeSubscriptions || 0}</p>
                <p className="text-xs text-gray-500">{t('admin.activeSubscriptions')}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-100 rounded-xl">
                <DollarSign className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrencyAmount(stats?.totalRevenue || 0, currency)}
                </p>
                <p className="text-xs text-gray-500">{t('admin.totalRevenue')}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-100 rounded-xl">
                <TrendingUp className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrencyAmount(stats?.monthlyRevenue || 0, currency)}
                </p>
                <p className="text-xs text-gray-500">{t('admin.monthlyRevenue')}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-100 rounded-xl">
                <Percent className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats?.conversionRate || 0}%</p>
                <p className="text-xs text-gray-500">{t('admin.conversionRate')}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="bg-white rounded-xl p-1 border border-gray-200">
            <TabsTrigger value="overview" className="rounded-lg">{t('admin.overview')}</TabsTrigger>
            <TabsTrigger value="users" className="rounded-lg">{t('admin.users')}</TabsTrigger>
            <TabsTrigger value="subscriptions" className="rounded-lg">{t('admin.subscriptions')}</TabsTrigger>
            <TabsTrigger value="discounts" className="rounded-lg">{t('admin.discounts')}</TabsTrigger>
          </TabsList>

          {/* Users Tab */}
          <TabsContent value="users" className="space-y-4">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">{t('admin.userRole')} — {t('admin.overview')}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-purple-50 border border-purple-100">
                  <ShieldCheck className="w-5 h-5 text-purple-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-purple-800">{t('admin.userRoles.superAdmin')}</p>
                    <p className="text-xs text-purple-600">{t('admin.roleDescriptions.superAdmin')}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-xl bg-blue-50 border border-blue-100">
                  <Shield className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-blue-800">{t('admin.userRoles.admin')}</p>
                    <p className="text-xs text-blue-600">{t('admin.roleDescriptions.admin')}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 border border-gray-200">
                  <User className="w-5 h-5 text-gray-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-gray-800">{t('admin.userRoles.user')}</p>
                    <p className="text-xs text-gray-600">{t('admin.roleDescriptions.user')}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-3 flex-1">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t('common.search') + '...'}
                    className="pl-10"
                  />
                </div>
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                  <SelectTrigger className="w-full sm:w-40">
                    <SelectValue placeholder={t('admin.filterByRole')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('common.all')}</SelectItem>
                    <SelectItem value="superAdmin">{t('admin.userRoles.superAdmin')}</SelectItem>
                    <SelectItem value="admin">{t('admin.userRoles.admin')}</SelectItem>
                    <SelectItem value="user">{t('admin.userRoles.user')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={() => { setEditingUser(null); setUserForm({ name: '', email: '', password: '', role: 'user' }); setUserModalOpen(true); }}>
                <UserPlus className="w-4 h-4 mr-2" />
                {t('admin.createUser')}
              </Button>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50/80 border-b border-gray-100">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{t('common.name')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{t('common.email')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{t('admin.userRole')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{t('billing.currentPlan')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{t('admin.createdAt')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredUsers.map((user) => (
                      <tr key={user.id} className="hover:bg-gray-50/50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-white font-medium text-sm">
                              {user.name?.charAt(0)?.toUpperCase() || 'U'}
                            </div>
                            <span className="font-medium text-gray-900">{user.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">{user.email}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            {getRoleIcon(user.role)}
                            <Select
                              value={user.role}
                              onValueChange={(value) => handleUpdateUser(user.id, { role: value })}
                            >
                              <SelectTrigger className="w-40 h-8 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="user">
                                  <div className="flex items-center gap-2">
                                    <User className="w-3 h-3 text-gray-500" />
                                    <span>{t('admin.userRoles.user')}</span>
                                  </div>
                                </SelectItem>
                                <SelectItem value="admin">
                                  <div className="flex items-center gap-2">
                                    <Shield className="w-3 h-3 text-blue-500" />
                                    <span>{t('admin.userRoles.admin')}</span>
                                  </div>
                                </SelectItem>
                                <SelectItem value="superAdmin">
                                  <div className="flex items-center gap-2">
                                    <ShieldCheck className="w-3 h-3 text-purple-500" />
                                    <span>{t('admin.userRoles.superAdmin')}</span>
                                  </div>
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {user.subscription ? (
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                              user.subscription.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                            }`}>
                              {user.subscription.plan}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-400">{t('billing.freePlan')}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {new Date(user.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <Button size="icon" variant="ghost" className="h-8 w-8" title={t('admin.editUser')} onClick={() => {
                              setEditingUser(user);
                              setUserForm({ name: user.name, email: user.email, password: '', role: user.role });
                              setUserModalOpen(true);
                            }}>
                              <Pencil className="w-4 h-4 text-gray-500" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8" title={t('admin.deleteUser')} onClick={() => handleDeleteUser(user.id)}>
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredUsers.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                          {t('common.noResults')}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>

          {/* Subscriptions Tab */}
          <TabsContent value="subscriptions" className="space-y-4">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50/80 border-b border-gray-100">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{t('common.name')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{t('admin.subscriptionPlan')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{t('common.status')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{t('common.amount')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{t('admin.billingCycle')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{t('admin.nextBilling')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {subscriptions.map((sub) => (
                      <tr key={sub.id} className="hover:bg-gray-50/50">
                        <td className="px-4 py-3">
                          <div>
                            <p className="font-medium text-gray-900">{sub.user.name}</p>
                            <p className="text-xs text-gray-500">{sub.user.email}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-medium text-gray-900 capitalize">{sub.plan}</span>
                        </td>
                        <td className="px-4 py-3">{getStatusBadge(sub.status)}</td>
                        <td className="px-4 py-3 font-medium text-gray-900">
                          {formatCurrencyAmount(parseFloat(sub.amount), sub.currency as CurrencyCode)}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 capitalize">{sub.billingCycle}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).toLocaleDateString() : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>

          {/* Discounts Tab */}
          <TabsContent value="discounts" className="space-y-4">
            <div className="flex justify-end">
              <Button onClick={() => { setEditingDiscount(null); setDiscountModalOpen(true); }}>
                <Tag className="w-4 h-4 mr-2" />
                {t('admin.createDiscount')}
              </Button>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50/80 border-b border-gray-100">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{t('admin.discountCode')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{t('admin.discountType')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{t('admin.discountValue')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{t('admin.currentUses')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{t('admin.validUntil')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{t('common.status')}</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {discounts.map((discount) => (
                      <tr key={discount.id} className="hover:bg-gray-50/50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <code className="bg-gray-100 px-2 py-1 rounded text-sm font-mono">{discount.code}</code>
                            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => copyToClipboard(discount.code)}>
                              <Copy className="w-3 h-3" />
                            </Button>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 capitalize">{discount.type}</td>
                        <td className="px-4 py-3 font-medium text-gray-900">
                          {discount.type === 'percentage' ? `${discount.value}%` : formatCurrencyAmount(parseFloat(discount.value), currency)}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {discount.usedCount} / {discount.maxUses || '∞'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {discount.validUntil ? new Date(discount.validUntil).toLocaleDateString() : t('common.all')}
                        </td>
                        <td className="px-4 py-3">
                          {discount.active ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              <CheckCircle className="w-3 h-3" /> {t('admin.discountActive')}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                              <XCircle className="w-3 h-3" /> {t('admin.discountInactive')}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleDeleteDiscount(discount.id)}>
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                    {discounts.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                          {t('common.noResults')}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="font-semibold text-gray-900 mb-4">{t('admin.users')} ({users.length})</h3>
                <div className="space-y-3">
                  {users.slice(0, 5).map(user => (
                    <div key={user.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-white text-xs font-medium">
                          {user.name?.charAt(0)?.toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{user.name}</p>
                          <p className="text-xs text-gray-500">{user.email}</p>
                        </div>
                      </div>
                      {getRoleIcon(user.role)}
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="font-semibold text-gray-900 mb-4">{t('admin.discounts')} ({discounts.length})</h3>
                <div className="space-y-3">
                  {discounts.slice(0, 5).map(discount => (
                    <div key={discount.id} className="flex items-center justify-between">
                      <code className="bg-gray-100 px-2 py-1 rounded text-sm font-mono">{discount.code}</code>
                      <span className="text-sm font-medium text-indigo-600">
                        {discount.type === 'percentage' ? `${discount.value}%` : formatCurrencyAmount(parseFloat(discount.value), currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Create/Edit User Modal */}
      <Dialog open={userModalOpen} onOpenChange={(open) => {
        setUserModalOpen(open);
        if (!open) {
          setEditingUser(null);
          setUserForm({ name: '', email: '', password: '', role: 'user' });
        }
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingUser ? t('admin.editUser') : t('admin.createUser')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={async (e) => {
            e.preventDefault();
            if (editingUser) {
              const updates: Record<string, string> = { name: userForm.name, role: userForm.role };
              if (userForm.password) updates.password = userForm.password;
              await handleUpdateUser(editingUser.id, updates);
              setUserModalOpen(false);
              setEditingUser(null);
              setUserForm({ name: '', email: '', password: '', role: 'user' });
            } else {
              await handleCreateUser(e);
            }
          }} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{t('common.name')}</label>
              <Input
                value={userForm.name}
                onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                required
              />
            </div>
            {!editingUser && (
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('common.email')}</label>
                <Input
                  type="email"
                  value={userForm.email}
                  onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                  required
                />
              </div>
            )}
            {editingUser && (
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('common.email')}</label>
                <Input
                  type="email"
                  value={userForm.email}
                  disabled
                  className="bg-gray-50 text-gray-500 cursor-not-allowed"
                />
              </div>
            )}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                {t('auth.password')}
                {editingUser && <span className="text-gray-400 font-normal ml-1">({t('common.optional')})</span>}
              </label>
              <Input
                type="password"
                value={userForm.password}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                required={!editingUser}
                minLength={editingUser ? undefined : 6}
                placeholder={editingUser ? '••••••••' : ''}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{t('admin.userRole')}</label>
              <Select value={userForm.role} onValueChange={(v) => setUserForm({ ...userForm, role: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">
                    <span className="flex items-center gap-2"><User className="w-3.5 h-3.5" /> {t('admin.userRoles.user')}</span>
                  </SelectItem>
                  <SelectItem value="admin">
                    <span className="flex items-center gap-2"><Shield className="w-3.5 h-3.5 text-blue-600" /> {t('admin.userRoles.admin')}</span>
                  </SelectItem>
                  <SelectItem value="superAdmin">
                    <span className="flex items-center gap-2"><ShieldCheck className="w-3.5 h-3.5 text-purple-600" /> {t('admin.userRoles.superAdmin')}</span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setUserModalOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit">{editingUser ? t('common.save') : t('common.create')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Discount Modal */}
      <Dialog open={discountModalOpen} onOpenChange={setDiscountModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('admin.createDiscount')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateDiscount} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{t('admin.discountCode')}</label>
              <div className="flex gap-2">
                <Input
                  value={discountForm.code}
                  onChange={(e) => setDiscountForm({ ...discountForm, code: e.target.value.toUpperCase() })}
                  required
                  placeholder="REVEAL20"
                  className="font-mono"
                />
                <Button type="button" variant="outline" onClick={generateDiscountCode}>
                  <RefreshCw className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('admin.discountType')}</label>
                <Select value={discountForm.type} onValueChange={(v) => setDiscountForm({ ...discountForm, type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">{t('admin.discountTypes.percentage')}</SelectItem>
                    <SelectItem value="fixed">{t('admin.discountTypes.fixed')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('admin.discountValue')}</label>
                <Input
                  type="number"
                  value={discountForm.value}
                  onChange={(e) => setDiscountForm({ ...discountForm, value: e.target.value })}
                  required
                  placeholder={discountForm.type === 'percentage' ? '20' : '50'}
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{t('common.description')}</label>
              <Input
                value={discountForm.description}
                onChange={(e) => setDiscountForm({ ...discountForm, description: e.target.value })}
                placeholder="Early bird discount"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('admin.maxUses')}</label>
                <Input
                  type="number"
                  value={discountForm.maxUses}
                  onChange={(e) => setDiscountForm({ ...discountForm, maxUses: e.target.value })}
                  placeholder="100"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('admin.validUntil')}</label>
                <Input
                  type="date"
                  value={discountForm.validUntil}
                  onChange={(e) => setDiscountForm({ ...discountForm, validUntil: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDiscountModalOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit">{t('common.create')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
