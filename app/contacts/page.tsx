'use client';

import { useEffect, useState } from 'react';
import MainLayout from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Contact, Organization } from '@/types';
import { useTranslation } from '@/contexts/language-context';
import { getWhatsAppLink } from '@/lib/whatsapp';
import { Plus, Search, Pencil, Trash2, Mail, Phone, Building2, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ContactsPage() {
  const { t } = useTranslation();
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

  useEffect(() => {
    fetchContacts();
    fetchOrganizations();
  }, []);

  const fetchContacts = async () => {
    try {
      const res = await fetch('/api/contacts');
      if (res.ok) setContacts(await res.json());
    } catch (error) {
      console.error('Error fetching contacts:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchOrganizations = async () => {
    try {
      const res = await fetch('/api/organizations');
      if (res.ok) setOrganizations(await res.json());
    } catch (error) {
      console.error('Error fetching organizations:', error);
    }
  };

  const handleOpenForm = (contact?: Contact) => {
    if (contact) {
      setEditingContact(contact);
      setForm({
        name: contact.name || '',
        email: contact.email || '',
        phone: contact.phone || '',
        whatsapp: contact.whatsapp || '',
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name) {
      toast.error(t('common.required'));
      return;
    }

    try {
      const url = editingContact ? `/api/contacts/${editingContact.id}` : '/api/contacts';
      const method = editingContact ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      if (res.ok) {
        toast.success(editingContact ? t('settings.profileUpdated') : t('common.success'));
        fetchContacts();
        setFormOpen(false);
      } else {
        toast.error(t('settings.updateFailed'));
      }
    } catch (error) {
      toast.error(t('errors.generic'));
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t('common.confirmDelete'))) return;

    try {
      const res = await fetch(`/api/contacts/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success(t('common.success'));
        fetchContacts();
      }
    } catch (error) {
      toast.error(t('errors.generic'));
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

  const getWhatsAppNumber = (contact: Contact): string | null => {
    return contact.whatsapp || contact.phone || null;
  };

  return (
    <MainLayout title={t('contacts.title')} subtitle={t('contacts.subtitle')}>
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
          <Button onClick={() => handleOpenForm()} size="sm" className="ml-auto bg-indigo-600 hover:bg-indigo-700">
            <Plus className="w-4 h-4 sm:mr-2" />
            <span className="hidden sm:inline">{t('contacts.newContact')}</span>
          </Button>
        </div>

        <div className="hidden md:block bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50/80 border-b border-gray-200">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('contacts.name')}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('contacts.email')}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('contacts.phone')}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('contacts.whatsapp')}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('contacts.position')}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('contacts.organization')}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-500">{t('common.loading')}</td></tr>
                ) : filteredContacts.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-500">{t('common.noResults')}</td></tr>
                ) : filteredContacts.map((contact) => (
                  <tr key={contact.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-white text-sm font-semibold">{contact.name?.charAt(0)?.toUpperCase()}</span>
                        </div>
                        <span className="font-medium text-gray-900">{contact.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {contact.email && (
                        <a href={`mailto:${contact.email}`} className="text-sm text-indigo-600 hover:underline flex items-center gap-1">
                          <Mail className="w-3 h-3" />{contact.email}
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {contact.phone && (
                        <a href={`tel:${contact.phone}`} className="flex items-center gap-1 hover:text-indigo-600">
                          <Phone className="w-3 h-3" />{contact.phone}
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {getWhatsAppNumber(contact) ? (
                        <a
                          href={getWhatsAppLink(getWhatsAppNumber(contact)!)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-green-50 text-green-700 rounded-full text-xs font-medium hover:bg-green-100 transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp
                        </a>
                      ) : (
                        <span className="text-xs text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{contact.position}</td>
                    <td className="px-4 py-3">
                      {contact.organization && (
                        <span className="text-sm text-gray-700 flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-gray-400" />{contact.organization.companyName}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        {contact.email && (
                          <a href={`mailto:${contact.email}`} className="p-1.5 text-gray-400 hover:text-blue-600 rounded-md hover:bg-blue-50 transition-colors" title={t('contacts.emailContact')}>
                            <Mail className="w-4 h-4" />
                          </a>
                        )}
                        {contact.phone && (
                          <a href={`tel:${contact.phone}`} className="p-1.5 text-gray-400 hover:text-indigo-600 rounded-md hover:bg-indigo-50 transition-colors" title={t('contacts.callContact')}>
                            <Phone className="w-4 h-4" />
                          </a>
                        )}
                        {getWhatsAppNumber(contact) && (
                          <a href={getWhatsAppLink(getWhatsAppNumber(contact)!)} target="_blank" rel="noopener noreferrer" className="p-1.5 text-gray-400 hover:text-green-600 rounded-md hover:bg-green-50 transition-colors" title={t('contacts.sendWhatsApp')}>
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        )}
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleOpenForm(contact)}><Pencil className="w-4 h-4" /></Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleDelete(contact.id)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="md:hidden space-y-3">
          {loading ? (
            <div className="bg-white rounded-xl p-8 text-center text-gray-500">{t('common.loading')}</div>
          ) : filteredContacts.length === 0 ? (
            <div className="bg-white rounded-xl p-8 text-center text-gray-500">{t('common.noResults')}</div>
          ) : filteredContacts.map((contact) => (
            <div key={contact.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-semibold">{contact.name?.charAt(0)?.toUpperCase()}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900 truncate">{contact.name}</p>
                    {contact.position && <p className="text-xs text-gray-500 truncate">{contact.position}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleOpenForm(contact)}><Pencil className="w-4 h-4" /></Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleDelete(contact.id)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
                </div>
              </div>
              <div className="mt-3 space-y-1.5">
                {contact.email && (
                  <a href={`mailto:${contact.email}`} className="flex items-center gap-2 text-sm text-indigo-600">
                    <Mail className="w-3.5 h-3.5 flex-shrink-0" /><span className="truncate">{contact.email}</span>
                  </a>
                )}
                {contact.phone && (
                  <a href={`tel:${contact.phone}`} className="flex items-center gap-2 text-sm text-gray-600 hover:text-indigo-600">
                    <Phone className="w-3.5 h-3.5 flex-shrink-0" />{contact.phone}
                  </a>
                )}
                {contact.organization && (
                  <p className="flex items-center gap-2 text-sm text-gray-600">
                    <Building2 className="w-3.5 h-3.5 flex-shrink-0 text-gray-400" />{contact.organization.companyName}
                  </p>
                )}
              </div>
              <div className="mt-3 flex items-center gap-2 pt-3 border-t border-gray-100">
                {contact.email && (
                  <a href={`mailto:${contact.email}`} className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-blue-50 text-blue-700 rounded-lg text-xs font-medium hover:bg-blue-100 transition-colors">
                    <Mail className="w-3.5 h-3.5" />{t('contacts.emailContact')}
                  </a>
                )}
                {contact.phone && (
                  <a href={`tel:${contact.phone}`} className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-medium hover:bg-indigo-100 transition-colors">
                    <Phone className="w-3.5 h-3.5" />{t('contacts.callContact')}
                  </a>
                )}
                {getWhatsAppNumber(contact) && (
                  <a href={getWhatsAppLink(getWhatsAppNumber(contact)!)} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-green-50 text-green-700 rounded-lg text-xs font-medium hover:bg-green-100 transition-colors">
                    <MessageCircle className="w-3.5 h-3.5" />{t('contacts.sendWhatsApp')}
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent aria-describedby={undefined} className="w-full max-w-lg mx-auto max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingContact ? t('contacts.editContact') : t('contacts.newContact')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{t('contacts.name')} *</label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('contacts.email')}</label>
                <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('contacts.phone')}</label>
                <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1234567890" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-green-600" />
                {t('contacts.whatsappNumber')}
              </label>
              <Input
                value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                placeholder={t('contacts.whatsappPlaceholder')}
              />
              <p className="text-xs text-gray-500">{t('contacts.addWhatsApp')}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('contacts.position')}</label>
                <Input value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('contacts.organization')}</label>
                <Select
                  value={form.organizationId || '__none__'}
                  onValueChange={(v) => setForm({ ...form, organizationId: v === '__none__' ? '' : v })}
                >
                  <SelectTrigger><SelectValue placeholder={t('common.all')} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">{t('common.all')}</SelectItem>
                    {organizations.map((org) => (
                      <SelectItem key={org.id} value={org.id}>{org.companyName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{t('contacts.notes')}</label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={3} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>{t('common.cancel')}</Button>
              <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700">{editingContact ? t('common.save') : t('common.add')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}