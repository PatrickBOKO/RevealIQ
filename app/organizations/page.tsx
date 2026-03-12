'use client';

import { useEffect, useState } from 'react';
import MainLayout from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Organization } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { useTranslation } from '@/contexts/language-context';
import { Plus, Search, Pencil, Trash2, Building2, Globe, MapPin, Users, Briefcase } from 'lucide-react';
import toast from 'react-hot-toast';

const SIZES = ['1-10', '10-50', '50-200', '200-500', '500+'];
const INDUSTRIES = ['Technology', 'Software', 'Consulting', 'Marketing', 'Finance', 'Healthcare', 'Retail', 'Manufacturing', 'Enterprise', 'Other'];

export default function OrganizationsPage() {
  const { t } = useTranslation();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingOrg, setEditingOrg] = useState<Organization | null>(null);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({
    companyName: '',
    industry: '',
    website: '',
    location: '',
    size: '',
    annualRevenue: '',
  });

  useEffect(() => {
    fetchOrganizations();
  }, []);

  const fetchOrganizations = async () => {
    try {
      const res = await fetch('/api/organizations');
      if (res.ok) setOrganizations(await res.json());
    } catch (error) {
      console.error('Error fetching organizations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenForm = (org?: Organization) => {
    if (org) {
      setEditingOrg(org);
      setForm({
        companyName: org.companyName || '',
        industry: org.industry || '',
        website: org.website || '',
        location: org.location || '',
        size: org.size || '',
        annualRevenue: org.annualRevenue || '',
      });
    } else {
      setEditingOrg(null);
      setForm({ companyName: '', industry: '', website: '', location: '', size: '', annualRevenue: '' });
    }
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.companyName) {
      toast.error(t('organizations.companyName') + ' ' + t('common.required').toLowerCase());
      return;
    }

    try {
      const url = editingOrg ? `/api/organizations/${editingOrg.id}` : '/api/organizations';
      const method = editingOrg ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          annualRevenue: form.annualRevenue ? parseFloat(form.annualRevenue.replace(/[^0-9.]/g, '')) : null,
        }),
      });

      if (res.ok) {
        toast.success(editingOrg ? t('organizations.editOrganization') + ' ✓' : t('organizations.newOrganization') + ' ✓');
        fetchOrganizations();
        setFormOpen(false);
      } else {
        toast.error(t('errors.generic'));
      }
    } catch (error) {
      toast.error(t('errors.generic'));
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t('common.confirmDelete'))) return;

    try {
      const res = await fetch(`/api/organizations/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success(t('organizations.deleteOrganization') + ' ✓');
        fetchOrganizations();
      }
    } catch (error) {
      toast.error(t('errors.generic'));
    }
  };

  const filteredOrgs = organizations.filter((org) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      org.companyName?.toLowerCase()?.includes(s) ||
      org.industry?.toLowerCase()?.includes(s) ||
      org.location?.toLowerCase()?.includes(s)
    );
  });

  return (
    <MainLayout title={t('organizations.title')} subtitle={t('organizations.subtitle')}>
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 max-w-xs sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('common.search') + '...'}
              className="pl-10 w-full"
            />
          </div>
          <Button onClick={() => handleOpenForm()} size="sm" className="sm:size-auto ml-auto">
            <Plus className="w-4 h-4 sm:mr-2" />
            <span className="hidden sm:inline">{t('organizations.newOrganization')}</span>
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {loading ? (
            <div className="col-span-full text-center py-8 text-gray-500">{t('common.loading')}</div>
          ) : filteredOrgs.length === 0 ? (
            <div className="col-span-full text-center py-8 text-gray-500">{t('common.noResults')}</div>
          ) : (
            filteredOrgs.map((org) => (
              <div
                key={org.id}
                className="bg-white rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center">
                      <Building2 className="w-5 h-5 text-indigo-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{org.companyName}</h3>
                      {org.industry && (
                        <span className="text-xs text-gray-500">{org.industry}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="icon" variant="ghost" onClick={() => handleOpenForm(org)}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => handleDelete(org.id)}>
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  {org.website && (
                    <div className="flex items-center gap-2 text-gray-600">
                      <Globe className="w-4 h-4 text-gray-400" />
                      <span className="truncate" title={org.website}>
                        {org.website.replace(/^https?:\/\//, '')}
                      </span>
                    </div>
                  )}
                  {org.location && (
                    <div className="flex items-center gap-2 text-gray-600">
                      <MapPin className="w-4 h-4 text-gray-400" />
                      {org.location}
                    </div>
                  )}
                  {org.size && (
                    <div className="flex items-center gap-2 text-gray-600">
                      <Users className="w-4 h-4 text-gray-400" />
                      {org.size}
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
                  <div className="text-sm">
                    <span className="text-gray-500">{t('organizations.contactsCount')}:</span>
                    <span className="font-medium ml-1">{org._count?.contacts ?? 0}</span>
                  </div>
                  <div className="text-sm">
                    <span className="text-gray-500">{t('organizations.deals')}:</span>
                    <span className="font-medium ml-1">{org._count?.deals ?? 0}</span>
                  </div>
                  {org.annualRevenue && (
                    <div className="text-sm">
                      <span className="font-medium text-green-600">{formatCurrency(org.annualRevenue)}</span>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent aria-describedby={undefined} className="w-full max-w-lg mx-auto">
          <DialogHeader>
            <DialogTitle>{editingOrg ? t('organizations.editOrganization') : t('organizations.newOrganization')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{t('organizations.companyName')} *</label>
              <Input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} required />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('organizations.industry')}</label>
                <Select
                  value={form.industry || '__none__'}
                  onValueChange={(v) => setForm({ ...form, industry: v === '__none__' ? '' : v })}
                >
                  <SelectTrigger><SelectValue placeholder={t('common.filter')} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">—</SelectItem>
                    {INDUSTRIES.map((i) => (
                      <SelectItem key={i} value={i}>{i}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('organizations.size')}</label>
                <Select
                  value={form.size || '__none__'}
                  onValueChange={(v) => setForm({ ...form, size: v === '__none__' ? '' : v })}
                >
                  <SelectTrigger><SelectValue placeholder={t('common.filter')} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">—</SelectItem>
                    {SIZES.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{t('organizations.website')}</label>
              <Input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('organizations.location')}</label>
                <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('organizations.annualRevenue')}</label>
                <Input value={form.annualRevenue} onChange={(e) => setForm({ ...form, annualRevenue: e.target.value })} placeholder="$1,000,000" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>{t('common.cancel')}</Button>
              <Button type="submit">{editingOrg ? t('common.update') : t('common.create')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}