'use client';

import { useEffect, useState, useCallback } from 'react';
import MainLayout from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Contact, Organization } from '@/types';
import { useTranslation } from '@/contexts/language-context';
import { useWorkspace } from '@/contexts/workspace-context';
import { Plus, Search, Pencil, Trash2, Mail, Phone, Building2, User, MessageSquare, Layers } from 'lucide-react';
import toast from 'react-hot-toast';
import { openWhatsApp, isValidWhatsAppNumber } from '@/lib/whatsapp';

export default function ContactsPage() {
  const { t } = useTranslation();
  const { currentWorkspace, isViewer } = useWorkspace();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    whatsapp: '',
    position: '',
    organizationId: '',
    notes: '',
  });

  const fetchContacts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (currentWorkspace?.id) params.set('workspaceId', currentWorkspace.id);
      const res = await fetch(`/api/contacts?${params.toString()}`);
      if (res.ok) setContacts(await res.json());
    } catch (error) {
      console.error('Error fetching contacts:', error);
    } finally {
      setLoading(false);
    }
  }, [currentWorkspace?.id]);

  const fetchOrganizations = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (currentWorkspace?.id) params.set('workspaceId', currentWorkspace.id);
      const res = await fetch(`/api/organizations?${params.toString()}`);
      if (res.ok) setOrganizations(await res.json());
    } catch (error) {
      console.error('Error fetching organizations:', error);
    }
  }, [currentWorkspace?.id]);

  useEffect(() => {
    fetchContacts();
    fetchOrganizations();
  }, [fetchContacts, fetchOrganizations]);



  const handleOpenForm = (contact?: Contact) => {
    if (contact) {
      setEditingContact(contact);
      setForm({
        name: contact.name || '',
        email: contact.email || '',
        phone: contact.phone || '',
        whatsapp: (contact as any).whatsapp || contact.phone || '',
        position: contact.position || '',
        organizationId: contact.organizationId || '',
        notes: contact.notes || '',
      });
    } else {
      setEditingContact(null);
      setForm({ name: '', email: '', phone: '', whatsapp: '', position: '', organizationId: '', notes: '' });
    }
    setFormOpen(true);
  };

  const handleWhatsAppClick = (contact: Contact) => {
    const whatsappNumber = (contact as any).whatsapp || contact.phone;
    if (whatsappNumber && isValidWhatsAppNumber(whatsappNumber)) {
      openWhatsApp(whatsappNumber);
    } else {
      toast.error(t('errors.invalidWhatsApp'));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name) {
      toast.error(t('errors.nameRequired'));
      return;
    }

    try {
      const url = editingContact ? `/api/contacts/${editingContact.id}` : '/api/contacts';
      const method = editingContact ? 'PUT' : 'POST';
      const payload = editingContact
        ? form
        : { ...form, workspaceId: currentWorkspace?.id || null };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        toast.success(editingContact ? t('contacts.contactUpdated') : t('contacts.contactCreated'));
        fetchContacts();
        setFormOpen(false);
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || t('errors.failedToSaveContact'));
      }
    } catch (error) {
      toast.error(t('errors.genericError'));
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t('contacts.deleteContact') + '?')) return;

    try {
      const res = await fetch(`/api/contacts/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success(t('contacts.contactDeleted'));
        fetchContacts();
      }
    } catch (error) {
      toast.error(t('errors.failedToDeleteContact'));
    }
  };

  const filteredContacts = contacts.filter((c) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      c.name?.toLowerCase()?.includes(s) ||
      c.email?.toLowerCase()?.includes(s) ||
      c.organization?.companyName?.toLowerCase()?.includes(s)
    );
  });

  return (
    <MainLayout title={t('contacts.title')} subtitle={t('contacts.subtitle')}>
      <div className="space-y-4 md:space-y-6">
        {/* Workspace Banner */}
        {currentWorkspace && (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Layers className="w-4 h-4 text-indigo-500" />
            <span>Showing contacts in <span className="font-semibold text-gray-700">{currentWorkspace.name}</span></span>
            {isViewer && <span className="ml-2 px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full text-xs font-medium">View only</span>}
          </div>
        )}
        {/* Header */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('common.search') + '...'}
              className="pl-10 h-11 w-full"
            />
          </div>
          {!isViewer && (
            <Button onClick={() => handleOpenForm()} className="h-11 shadow-lg shadow-indigo-500/20">
              <Plus className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">{t('contacts.newContact')}</span>
            </Button>
          )}
        </div>

        {/* Mobile Card View */}
        <div className="block md:hidden space-y-3">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent" />
            </div>
          ) : filteredContacts.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center text-gray-500">
              {t('common.noResults')}
            </div>
          ) : (
            filteredContacts.map((contact) => (
              <div
                key={contact.id}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <User className="w-6 h-6 text-indigo-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900">{contact.name}</h3>
                    {contact.position && (
                      <p className="text-sm text-gray-500">{contact.position}</p>
                    )}
                    {contact.organization && (
                      <p className="text-sm text-gray-600 flex items-center gap-1 mt-1">
                        <Building2 className="w-3 h-3 text-gray-400" />
                        {contact.organization.companyName}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-gray-100 space-y-2">
                  {contact.email && (
                    <a
                      href={`mailto:${contact.email}`}
                      className="text-sm text-indigo-600 hover:text-indigo-700 flex items-center gap-2"
                    >
                      <Mail className="w-4 h-4" />
                      {contact.email}
                    </a>
                  )}
                  {contact.phone && (
                    <a
                      href={`tel:${contact.phone}`}
                      className="text-sm text-gray-600 flex items-center gap-2"
                    >
                      <Phone className="w-4 h-4" />
                      {contact.phone}
                    </a>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {(contact.phone || (contact as any).whatsapp) && (
                      <Button 
                        size="icon" 
                        variant="ghost" 
                        className="h-9 w-9 text-green-600 hover:text-green-700 hover:bg-green-50" 
                        onClick={() => handleWhatsAppClick(contact)}
                        title={t('contacts.openWhatsApp')}
                      >
                        <MessageSquare className="w-4 h-4" />
                      </Button>
                    )}
                    {contact.email && (
                      <a href={`mailto:${contact.email}`}>
                        <Button size="icon" variant="ghost" className="h-9 w-9" title={t('contacts.sendEmail')}>
                          <Mail className="w-4 h-4" />
                        </Button>
                      </a>
                    )}
                    {contact.phone && (
                      <a href={`tel:${contact.phone}`}>
                        <Button size="icon" variant="ghost" className="h-9 w-9" title={t('contacts.callNow')}>
                          <Phone className="w-4 h-4" />
                        </Button>
                      </a>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="icon" variant="ghost" className="h-9 w-9" onClick={() => handleOpenForm(contact)}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-9 w-9" onClick={() => handleDelete(contact.id)}>
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50/80 border-b border-gray-100">
                  <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('contacts.name')}</th>
                  <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('contacts.email')}</th>
                  <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('contacts.phone')}</th>
                  <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('contacts.position')}</th>
                  <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('contacts.organization')}</th>
                  <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500">{t('common.loading')}</td></tr>
                ) : filteredContacts.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500">{t('common.noResults')}</td></tr>
                ) : (
                  filteredContacts.map((contact) => (
                    <tr key={contact.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-xl flex items-center justify-center">
                            <User className="w-5 h-5 text-indigo-600" />
                          </div>
                          <span className="font-semibold text-gray-900">{contact.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        {contact.email && (
                          <a href={`mailto:${contact.email}`} className="text-sm text-indigo-600 hover:text-indigo-700 hover:underline flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5" />
                            {contact.email}
                          </a>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-gray-600">
                        {contact.phone && (
                          <span className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-gray-400" />
                            {contact.phone}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-gray-600">{contact.position}</td>
                      <td className="px-4 py-3.5">
                        {contact.organization && (
                          <span className="text-sm text-gray-700 flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 text-gray-400" />
                            {contact.organization.companyName}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1">
                          {!isViewer && (
                            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleOpenForm(contact)}>
                              <Pencil className="w-4 h-4" />
                            </Button>
                          )}
                          {!isViewer && (
                            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleDelete(contact.id)}>
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Contact Form Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md mx-4 sm:mx-auto">
          <DialogHeader>
            <DialogTitle>{editingContact ? t('contacts.editContact') : t('contacts.newContact')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{t('contacts.name')} *</label>
              <Input 
                value={form.name} 
                onChange={(e) => setForm({ ...form, name: e.target.value })} 
                required 
                className="h-11"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('contacts.email')}</label>
                <Input 
                  type="email" 
                  value={form.email} 
                  onChange={(e) => setForm({ ...form, email: e.target.value })} 
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('contacts.phone')}</label>
                <Input 
                  value={form.phone} 
                  onChange={(e) => setForm({ ...form, phone: e.target.value })} 
                  className="h-11"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-green-600" />
                {t('contacts.whatsapp')}
              </label>
              <Input 
                value={form.whatsapp} 
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} 
                placeholder="+27 82 123 4567"
                className="h-11"
              />
              <p className="text-xs text-gray-500">Include country code for international numbers</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('contacts.position')}</label>
                <Input 
                  value={form.position} 
                  onChange={(e) => setForm({ ...form, position: e.target.value })} 
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('contacts.organization')}</label>
                <Select 
                  value={form.organizationId || '__none__'} 
                  onValueChange={(v) => setForm({ ...form, organizationId: v === '__none__' ? '' : v })}
                >
                  <SelectTrigger className="h-11"><SelectValue placeholder={t('common.all')} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">None</SelectItem>
                    {organizations.map((org) => (
                      <SelectItem key={org.id} value={org.id}>{org.companyName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{t('pipeline.notes')}</label>
              <Textarea 
                value={form.notes} 
                onChange={(e) => setForm({ ...form, notes: e.target.value })} 
                rows={3}
                className="resize-none"
              />
            </div>
            <DialogFooter className="flex-col sm:flex-row gap-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)} className="w-full sm:w-auto">
                {t('common.cancel')}
              </Button>
              <Button type="submit" className="w-full sm:w-auto">
                {editingContact ? t('common.save') : t('common.add')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
