'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Deal, Organization, Contact } from '@/types';
import { useTranslation } from '@/contexts/language-context';
import toast from 'react-hot-toast';

interface DealFormProps {
  open: boolean;
  onClose: () => void;
  deal?: Deal | null;
  onSave: () => void;
}

const STAGES = ['Lead', 'Qualified', 'Demo', 'Proposal', 'Closed Won', 'Closed Lost'];
const PRIORITIES = ['High', 'Medium', 'Low'];
const SOURCES = ['Referral', 'LinkedIn', 'Website', 'Email', 'Cold Call', 'Partner', 'Conference', 'Social Media', 'Networking'];

export default function DealForm({ open, onClose, deal, onSave }: DealFormProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [form, setForm] = useState({
    name: '',
    organizationId: '',
    contactId: '',
    stage: 'Lead',
    value: '',
    probability: '10',
    expectedClose: '',
    source: '',
    priority: 'Medium',
    notes: '',
  });

  useEffect(() => {
    fetchOrganizations();
    fetchContacts();
  }, []);

  useEffect(() => {
    if (deal) {
      setForm({
        name: deal.name || '',
        organizationId: deal.organizationId || '',
        contactId: deal.contactId || '',
        stage: deal.stage || 'Lead',
        value: deal.value?.toString() || '',
        probability: deal.probability?.toString() || '10',
        expectedClose: deal.expectedClose ? new Date(deal.expectedClose).toISOString().split('T')[0] : '',
        source: deal.source || '',
        priority: deal.priority || 'Medium',
        notes: deal.notes || '',
      });
    } else {
      setForm({
        name: '',
        organizationId: '',
        contactId: '',
        stage: 'Lead',
        value: '',
        probability: '10',
        expectedClose: '',
        source: '',
        priority: 'Medium',
        notes: '',
      });
    }
  }, [deal, open]);

  const fetchOrganizations = async () => {
    try {
      const res = await fetch('/api/organizations');
      if (res.ok) setOrganizations(await res.json());
    } catch (error) {
      console.error('Error fetching organizations:', error);
    }
  };

  const fetchContacts = async () => {
    try {
      const res = await fetch('/api/contacts');
      if (res.ok) setContacts(await res.json());
    } catch (error) {
      console.error('Error fetching contacts:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name) {
      toast.error(t('pipeline.dealName') + ' ' + t('common.required').toLowerCase());
      return;
    }

    setLoading(true);

    try {
      const url = deal ? `/api/deals/${deal.id}` : '/api/deals';
      const method = deal ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          value: parseFloat(form.value) || 0,
          probability: parseInt(form.probability) || 10,
          organizationId: form.organizationId || null,
          contactId: form.contactId || null,
        }),
      });

      if (res.ok) {
        toast.success(deal ? t('pipeline.editDeal') + ' ✓' : t('pipeline.newDeal') + ' ✓');
        onSave();
        onClose();
      } else {
        toast.error(t('errors.generic'));
      }
    } catch (error) {
      toast.error(t('errors.generic'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{deal ? t('pipeline.editDeal') : t('pipeline.newDeal')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="col-span-2 space-y-2">
              <label className="text-sm font-medium text-gray-700">{t('pipeline.dealName')} *</label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={t('pipeline.dealName')}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{t('pipeline.organization')}</label>
              <Select 
                value={form.organizationId || '__none__'} 
                onValueChange={(v) => setForm({ ...form, organizationId: v === '__none__' ? '' : v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('pipeline.organization')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">{t('common.none')}</SelectItem>
                  {organizations.map((org) => (
                    <SelectItem key={org.id} value={org.id}>
                      {org.companyName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{t('pipeline.contact')}</label>
              <Select 
                value={form.contactId || '__none__'} 
                onValueChange={(v) => setForm({ ...form, contactId: v === '__none__' ? '' : v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('pipeline.contact')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">{t('common.all')}</SelectItem>
                  {contacts.map((contact) => (
                    <SelectItem key={contact.id} value={contact.id}>
                      {contact.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{t('pipeline.stage')}</label>
              <Select value={form.stage} onValueChange={(v) => setForm({ ...form, stage: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STAGES.map((stage) => (
                    <SelectItem key={stage} value={stage}>
                      {stage}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{t('pipeline.priority')}</label>
              <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((priority) => (
                    <SelectItem key={priority} value={priority}>
                      {priority}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{t('pipeline.value')} ($)</label>
              <Input
                type="number"
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                placeholder="50000"
                min="0"
                step="100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{t('pipeline.probability')} (%)</label>
              <Input
                type="number"
                value={form.probability}
                onChange={(e) => setForm({ ...form, probability: e.target.value })}
                placeholder="50"
                min="0"
                max="100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{t('pipeline.expectedClose')}</label>
              <Input
                type="date"
                value={form.expectedClose}
                onChange={(e) => setForm({ ...form, expectedClose: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{t('pipeline.source')}</label>
              <Select
                value={form.source || '__none__'}
                onValueChange={(v) => setForm({ ...form, source: v === '__none__' ? '' : v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('pipeline.source')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">{t('common.none')}</SelectItem>
                  {SOURCES.map((source) => (
                    <SelectItem key={source} value={source}>
                      {source}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="col-span-2 space-y-2">
              <label className="text-sm font-medium text-gray-700">{t('pipeline.notes')}</label>
              <Textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder={t('pipeline.notes')}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? t('common.loading') : deal ? t('common.save') : t('common.add')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}