'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import MainLayout from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/contexts/language-context';
import {
  Users,
  Shield,
  Tag,
  BarChart3,
  Trash2,
  Plus,
  Search,
  Loader2,
  CheckCircle,
  XCircle,
  Copy,
  AlertTriangle,
  Building2,
  Briefcase,
  CreditCard,
  UserCog,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  currency: string;
  language: string;
  whatsapp: string | null;
  createdAt: string;
  _count: { deals: number; contacts: number; organizations: number };
}

interface AdminStats {
  totalUsers: number;
  totalDeals: number;
  totalContacts: number;
  totalOrganizations: number;
  activeSubscriptions: number;
  totalRevenue: string;
  recentUsers: { id: string; name: string; email: string; role: string; createdAt: string }[];
  usersByRole: { role: string; count: number }[];
}

interface Discount {
  id: string;
  code: string;
  description: string | null;
  type: string;
  value: string;
  maxUses: number | null;
  usedCount: number;
  active: boolean;
  validFrom: string;
  validUntil: string | null;
  createdAt: string;
  usageCount: number;
}

export default function AdminPage() {
  const { t, language } = useTranslation();
  const { data: session } = useSession();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'stats' | 'users' | 'discounts'>('stats');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateDiscount, setShowCreateDiscount] = useState(false);
  const [newDiscount, setNewDiscount] = useState({ code: '', description: '', type: 'percentage', value: '', maxUses: '', validUntil: '' });
  const [saving, setSaving] = useState(false);

  const lang = (language as 'en' | 'fr' | 'es') || 'en';
  const userRole = (session?.user as any)?.role;

  useEffect(() => {
    if (userRole && userRole !== 'admin' && userRole !== 'superadmin') {
      router.replace('/dashboard');
      return;
    }
    fetchAll();
  }, [userRole]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, discountsRes] = await Promise.all([
        fetch('/api/admin/stats'),
        fetch('/api/admin/users'),
        fetch('/api/admin/discounts'),
      ]);
      if (statsRes.ok) setStats(await statsRes.json());
      if (usersRes.ok) setUsers(await usersRes.json());
      if (discountsRes.ok) setDiscounts(await discountsRes.json());
    } catch {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const updateUserRole = async (userId: string, role: string) => {
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role }),
      });
      if (res.ok) {
        toast.success('Role updated');
        setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role } : u)));
      } else toast.error('Failed to update role');
    } catch { toast.error('Error updating role'); }
  };

  const deleteUser = async (userId: string, name: string) => {
    if (!confirm(`Delete user "${name}"? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/admin/users?userId=${userId}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('User deleted');
        setUsers((prev) => prev.filter((u) => u.id !== userId));
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to delete');
      }
    } catch { toast.error('Error deleting user'); }
  };

  const createDiscount = async () => {
    if (!newDiscount.code || !newDiscount.value) {
      toast.error('Code and value are required');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/admin/discounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newDiscount),
      });
      if (res.ok) {
        const d = await res.json();
        setDiscounts((prev) => [{ ...d, usageCount: 0 }, ...prev]);
        setShowCreateDiscount(false);
        setNewDiscount({ code: '', description: '', type: 'percentage', value: '', maxUses: '', validUntil: '' });
        toast.success('Discount created');
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to create');
      }
    } catch { toast.error('Error creating discount'); }
    finally { setSaving(false); }
  };

  const deleteDiscount = async (id: string) => {
    if (!confirm('Delete this discount code?')) return;
    try {
      const res = await fetch(`/api/admin/discounts?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setDiscounts((prev) => prev.filter((d) => d.id !== id));
        toast.success('Discount deleted');
      }
    } catch { toast.error('Error deleting discount'); }
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success('Copied to clipboard');
  };

  const filteredUsers = users.filter((u) =>
    !searchQuery || u.name.toLowerCase().includes(searchQuery.toLowerCase()) || u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const roleBadge = (role: string) => {
    const colors: Record<string, string> = {
      superadmin: 'bg-red-100 text-red-800',
      admin: 'bg-purple-100 text-purple-800',
      user: 'bg-gray-100 text-gray-700',
    };
    return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colors[role] || colors.user}`}>{role}</span>;
  };

  if (loading) {
    return (
      <MainLayout title={lang === 'fr' ? 'Administration' : lang === 'es' ? 'Administración' : 'Admin Portal'} subtitle={lang === 'fr' ? 'Gérer la plateforme' : lang === 'es' ? 'Gestionar la plataforma' : 'Manage your platform'}>
        <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>
      </MainLayout>
    );
  }

  return (
    <MainLayout title={lang === 'fr' ? 'Administration' : lang === 'es' ? 'Administración' : 'Admin Portal'} subtitle={lang === 'fr' ? 'Gérer utilisateurs, équipes et réductions' : lang === 'es' ? 'Gestionar usuarios, equipos y descuentos' : 'Manage users, teams & discounts'}>
      <div className="space-y-6">
        <div className="flex gap-2 border-b border-gray-200 overflow-x-auto">
          {([
            { id: 'stats' as const, icon: BarChart3, label: lang === 'fr' ? 'Statistiques' : lang === 'es' ? 'Estadísticas' : 'Statistics' },
            { id: 'users' as const, icon: Users, label: lang === 'fr' ? 'Utilisateurs' : lang === 'es' ? 'Usuarios' : 'Users' },
            { id: 'discounts' as const, icon: Tag, label: lang === 'fr' ? 'Réductions' : lang === 'es' ? 'Descuentos' : 'Discounts' },
          ]).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${activeTab === tab.id ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'stats' && stats && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { label: lang === 'fr' ? 'Utilisateurs' : lang === 'es' ? 'Usuarios' : 'Users', value: stats.totalUsers, icon: Users, color: 'bg-blue-50 text-blue-600' },
                { label: lang === 'fr' ? 'Contacts' : 'Contacts', value: stats.totalContacts, icon: Users, color: 'bg-green-50 text-green-600' },
                { label: lang === 'fr' ? 'Organisations' : lang === 'es' ? 'Organizaciones' : 'Organizations', value: stats.totalOrganizations, icon: Building2, color: 'bg-orange-50 text-orange-600' },
                { label: 'Deals', value: stats.totalDeals, icon: Briefcase, color: 'bg-purple-50 text-purple-600' },
                { label: lang === 'fr' ? 'Abonnements actifs' : lang === 'es' ? 'Suscripciones activas' : 'Active Subscriptions', value: stats.activeSubscriptions, icon: CreditCard, color: 'bg-pink-50 text-pink-600' },
                { label: lang === 'fr' ? 'Revenu total' : lang === 'es' ? 'Ingresos totales' : 'Total Revenue', value: `$${parseFloat(stats.totalRevenue || '0').toLocaleString()}`, icon: BarChart3, color: 'bg-emerald-50 text-emerald-600' },
              ].map((stat) => (
                <div key={stat.label} className="bg-white rounded-xl p-5 border border-gray-200">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg ${stat.color} flex items-center justify-center`}>
                      <stat.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                      <p className="text-xs text-gray-500">{stat.label}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h3 className="font-semibold text-gray-900 mb-4">{lang === 'fr' ? 'Utilisateurs récents' : lang === 'es' ? 'Usuarios recientes' : 'Recent Users'}</h3>
                <div className="space-y-3">
                  {stats.recentUsers.map((u) => (
                    <div key={u.id} className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{u.name}</p>
                        <p className="text-xs text-gray-500">{u.email}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {roleBadge(u.role)}
                        <span className="text-xs text-gray-400">{new Date(u.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h3 className="font-semibold text-gray-900 mb-4">{lang === 'fr' ? 'Répartition par rôle' : lang === 'es' ? 'Distribución por rol' : 'Users by Role'}</h3>
                <div className="space-y-3">
                  {stats.usersByRole.map((r) => (
                    <div key={r.role} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <UserCog className="w-4 h-4 text-gray-400" />
                        {roleBadge(r.role)}
                      </div>
                      <span className="text-lg font-bold text-gray-900">{r.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 bg-white rounded-xl border border-gray-200 p-3">
              <Search className="w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === 'fr' ? 'Rechercher des utilisateurs...' : lang === 'es' ? 'Buscar usuarios...' : 'Search users...'}
                className="flex-1 text-sm outline-none bg-transparent"
              />
              <span className="text-xs text-gray-400">{filteredUsers.length} {lang === 'fr' ? 'résultats' : lang === 'es' ? 'resultados' : 'results'}</span>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{lang === 'fr' ? 'Utilisateur' : lang === 'es' ? 'Usuario' : 'User'}</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{lang === 'fr' ? 'Rôle' : lang === 'es' ? 'Rol' : 'Role'}</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase hidden md:table-cell">Deals</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase hidden md:table-cell">Contacts</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase hidden lg:table-cell">{lang === 'fr' ? 'Inscrit le' : lang === 'es' ? 'Registrado' : 'Joined'}</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredUsers.map((user) => (
                      <tr key={user.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div>
                            <p className="text-sm font-medium text-gray-900">{user.name}</p>
                            <p className="text-xs text-gray-500">{user.email}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={user.role}
                            onChange={(e) => updateUserRole(user.id, e.target.value)}
                            className="text-xs border border-gray-300 rounded-lg px-2 py-1 bg-white"
                          >
                            <option value="user">user</option>
                            <option value="admin">admin</option>
                            <option value="superadmin">superadmin</option>
                          </select>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 hidden md:table-cell">{user._count.deals}</td>
                        <td className="px-4 py-3 text-sm text-gray-600 hidden md:table-cell">{user._count.contacts}</td>
                        <td className="px-4 py-3 text-sm text-gray-500 hidden lg:table-cell">{new Date(user.createdAt).toLocaleDateString()}</td>
                        <td className="px-4 py-3 text-right">
                          <button onClick={() => deleteUser(user.id, user.name)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'discounts' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">{lang === 'fr' ? 'Codes de réduction' : lang === 'es' ? 'Códigos de descuento' : 'Discount Codes'}</h3>
              <Button onClick={() => setShowCreateDiscount(!showCreateDiscount)} className="bg-indigo-600 hover:bg-indigo-700">
                <Plus className="w-4 h-4 mr-1.5" />
                {lang === 'fr' ? 'Créer' : lang === 'es' ? 'Crear' : 'Create'}
              </Button>
            </div>

            {showCreateDiscount && (
              <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
                <h4 className="font-medium text-gray-900">{lang === 'fr' ? 'Nouveau code de réduction' : lang === 'es' ? 'Nuevo código de descuento' : 'New Discount Code'}</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-medium text-gray-600">Code *</label>
                    <input type="text" value={newDiscount.code} onChange={(e) => setNewDiscount({ ...newDiscount, code: e.target.value.toUpperCase() })} placeholder="e.g. SUMMER25" className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm uppercase" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-600">Type</label>
                    <select value={newDiscount.type} onChange={(e) => setNewDiscount({ ...newDiscount, type: e.target.value })} className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
                      <option value="percentage">{lang === 'fr' ? 'Pourcentage' : lang === 'es' ? 'Porcentaje' : 'Percentage'}</option>
                      <option value="fixed">{lang === 'fr' ? 'Montant fixe' : lang === 'es' ? 'Monto fijo' : 'Fixed Amount'}</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-600">{lang === 'fr' ? 'Valeur' : lang === 'es' ? 'Valor' : 'Value'} *</label>
                    <input type="number" value={newDiscount.value} onChange={(e) => setNewDiscount({ ...newDiscount, value: e.target.value })} placeholder={newDiscount.type === 'percentage' ? 'e.g. 25' : 'e.g. 10'} className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-600">{lang === 'fr' ? 'Utilisations max' : lang === 'es' ? 'Usos máximos' : 'Max Uses'}</label>
                    <input type="number" value={newDiscount.maxUses} onChange={(e) => setNewDiscount({ ...newDiscount, maxUses: e.target.value })} placeholder={lang === 'fr' ? 'Illimité' : lang === 'es' ? 'Ilimitado' : 'Unlimited'} className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-600">{lang === 'fr' ? 'Expire le' : lang === 'es' ? 'Expira el' : 'Expires'}</label>
                    <input type="date" value={newDiscount.validUntil} onChange={(e) => setNewDiscount({ ...newDiscount, validUntil: e.target.value })} className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-600">Description</label>
                    <input type="text" value={newDiscount.description} onChange={(e) => setNewDiscount({ ...newDiscount, description: e.target.value })} placeholder={lang === 'fr' ? 'Optionnel' : lang === 'es' ? 'Opcional' : 'Optional'} className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                  </div>
                </div>
                <div className="flex gap-2 pt-2">
                  <Button onClick={createDiscount} disabled={saving} className="bg-indigo-600 hover:bg-indigo-700">
                    {saving ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : <Plus className="w-4 h-4 mr-1.5" />}
                    {lang === 'fr' ? 'Créer le code' : lang === 'es' ? 'Crear código' : 'Create Code'}
                  </Button>
                  <Button variant="outline" onClick={() => setShowCreateDiscount(false)}>
                    {t('common.cancel')}
                  </Button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {discounts.map((d) => (
                <div key={d.id} className={`bg-white rounded-xl border p-4 ${d.active ? 'border-gray-200' : 'border-red-200 bg-red-50/30'}`}>
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <code className="px-2 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-sm font-bold">{d.code}</code>
                      <button onClick={() => copyCode(d.code)} className="p-1 text-gray-400 hover:text-gray-600"><Copy className="w-3.5 h-3.5" /></button>
                    </div>
                    <div className="flex items-center gap-1">
                      {d.active ? <CheckCircle className="w-4 h-4 text-green-500" /> : <XCircle className="w-4 h-4 text-red-500" />}
                    </div>
                  </div>
                  <p className="text-lg font-bold text-gray-900">
                    {d.type === 'percentage' ? `${d.value}%` : `$${d.value}`} {lang === 'fr' ? 'de réduction' : lang === 'es' ? 'de descuento' : 'off'}
                  </p>
                  {d.description && <p className="text-xs text-gray-500 mt-1">{d.description}</p>}
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                    <div className="text-xs text-gray-500">
                      {lang === 'fr' ? 'Utilisé' : lang === 'es' ? 'Usado' : 'Used'}: {d.usedCount}{d.maxUses ? `/${d.maxUses}` : ''}
                      {d.validUntil && (<span className="ml-2">{lang === 'fr' ? 'Expire' : lang === 'es' ? 'Expira' : 'Expires'}: {new Date(d.validUntil).toLocaleDateString()}</span>)}
                    </div>
                    <button onClick={() => deleteDiscount(d.id)} className="p-1 text-red-400 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ))}
              {discounts.length === 0 && (
                <div className="col-span-full text-center py-12 text-gray-500">
                  <Tag className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="font-medium">{lang === 'fr' ? 'Aucun code de réduction' : lang === 'es' ? 'Sin códigos de descuento' : 'No discount codes yet'}</p>
                  <p className="text-sm mt-1">{lang === 'fr' ? 'Créez votre premier code ci-dessus' : lang === 'es' ? 'Cree su primer código arriba' : 'Create your first code above'}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}