'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import MainLayout from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useTranslation } from '@/contexts/language-context';
import { useLanguage } from '@/contexts/language-context';
import { CURRENCIES } from '@/lib/currency';
import { User, Globe, Bell, Lock, Save, Check, Eye, EyeOff, DollarSign, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';

type TabType = 'profile' | 'language' | 'currency' | 'notifications' | 'security';

export default function SettingsPage() {
  const { t } = useTranslation();
  const { language, setLanguage, availableLanguages } = useLanguage();
  const { data: session } = useSession() || {};
  const [activeTab, setActiveTab] = useState<TabType>('profile');
  const [loading, setLoading] = useState(false);

  const [profileData, setProfileData] = useState({
    name: '',
    email: '',
    whatsapp: '',
  });

  const [selectedCurrency, setSelectedCurrency] = useState('USD');

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [notifications, setNotifications] = useState({
    emailFollowupReminders: true,
    emailDealStageChanges: true,
    emailPaymentConfirmations: true,
    emailWeeklyDigest: false,
    notifyEmail: true,
    notifyWhatsApp: false,
  });

  useEffect(() => {
    if (session?.user) {
      setProfileData({
        name: session.user.name || '',
        email: session.user.email || '',
        whatsapp: '',
      });
    }
    const stored = localStorage.getItem('revealiq-currency');
    if (stored && CURRENCIES[stored]) {
      setSelectedCurrency(stored);
    }
    fetchProfile();
  }, [session]);

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/settings/profile', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setProfileData((prev) => ({
          ...prev,
          name: data.name || prev.name,
          whatsapp: data.whatsapp || '',
        }));
        if (data.currency && CURRENCIES[data.currency]) {
          setSelectedCurrency(data.currency);
        }
        setNotifications((prev) => ({
          ...prev,
          notifyEmail: data.notifyEmail ?? true,
          notifyWhatsApp: data.notifyWhatsApp ?? false,
        }));
      }
    } catch {}
  };

  const handleProfileSave = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/settings/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: profileData.name,
          whatsapp: profileData.whatsapp,
          currency: selectedCurrency,
          notifyEmail: notifications.notifyEmail,
          notifyWhatsApp: notifications.notifyWhatsApp,
        }),
        credentials: 'include',
      });
      if (res.ok) {
        toast.success(t('settings.profileUpdated'));
      } else {
        const data = await res.json();
        toast.error(data.error || t('settings.updateFailed'));
      }
    } catch {
      toast.error(t('settings.updateFailed'));
    } finally {
      setLoading(false);
    }
  };

  const handleCurrencyChange = (code: string) => {
    setSelectedCurrency(code);
    localStorage.setItem('revealiq-currency', code);
    handleProfileSave();
  };

  const handlePasswordChange = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error(t('settings.passwordMismatch'));
      return;
    }
    if (passwordData.newPassword.length < 8) {
      toast.error(t('settings.passwordTooShort'));
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/settings/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
        }),
        credentials: 'include',
      });
      if (res.ok) {
        toast.success(t('settings.passwordUpdated'));
        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        const data = await res.json();
        toast.error(data.error || t('settings.updateFailed'));
      }
    } catch {
      toast.error(t('settings.updateFailed'));
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationSave = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/settings/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: profileData.name,
          whatsapp: profileData.whatsapp,
          currency: selectedCurrency,
          notifyEmail: notifications.notifyEmail,
          notifyWhatsApp: notifications.notifyWhatsApp,
        }),
        credentials: 'include',
      });
      if (res.ok) {
        toast.success(t('settings.notificationsUpdated'));
      } else {
        const data = await res.json();
        toast.error(data.error || t('settings.updateFailed'));
      }
    } catch {
      toast.error(t('settings.updateFailed'));
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'profile' as TabType, label: t('settings.profile'), icon: User },
    { id: 'language' as TabType, label: t('settings.language'), icon: Globe },
    { id: 'currency' as TabType, label: t('settings.currencyPreference') || 'Currency', icon: DollarSign },
    { id: 'notifications' as TabType, label: t('settings.notifications'), icon: Bell },
    { id: 'security' as TabType, label: t('settings.security'), icon: Lock },
  ];

  const currencyList = Object.values(CURRENCIES);

  return (
    <MainLayout title={t('settings.title')} subtitle={t('settings.subtitle')}>
      <div className="max-w-4xl mx-auto">
        <div className="flex space-x-1 mb-6 sm:mb-8 bg-muted/30 p-1 rounded-lg overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors flex-1 justify-center whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-white shadow-sm text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <tab.icon className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-4 sm:p-6">
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-4">{t('settings.profileInfo')}</h3>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="name">{t('settings.fullName')}</Label>
                    <Input
                      id="name"
                      value={profileData.name}
                      onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">{t('settings.email')}</Label>
                    <Input
                      id="email"
                      type="email"
                      value={profileData.email}
                      onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                      className="mt-1"
                      disabled
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      {t('settings.emailCannotChange')}
                    </p>
                  </div>
                  <div>
                    <Label htmlFor="whatsapp" className="flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-green-600" />
                      {t('settings.whatsappNumber')}
                    </Label>
                    <Input
                      id="whatsapp"
                      value={profileData.whatsapp}
                      onChange={(e) => setProfileData({ ...profileData, whatsapp: e.target.value })}
                      placeholder="+1234567890"
                      className="mt-1"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      {t('settings.whatsappDescription')}
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex justify-end">
                <Button onClick={handleProfileSave} disabled={loading}>
                  <Save className="h-4 w-4 mr-2" />
                  {t('settings.saveChanges')}
                </Button>
              </div>
            </div>
          )}

          {activeTab === 'language' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-4">{t('settings.languagePreferences')}</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {t('settings.languageDescription')}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {availableLanguages.map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => setLanguage(lang.code)}
                      className={`flex items-center justify-between p-4 rounded-lg border-2 transition-all ${
                        language === lang.code
                          ? 'border-primary bg-primary/5'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{lang.flag}</span>
                        <span className="font-medium">{lang.name}</span>
                      </div>
                      {language === lang.code && (
                        <Check className="h-5 w-5 text-primary" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'currency' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-4">{t('settings.currencyPreference')}</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {t('settings.currencyDescription')}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {currencyList.map((cur) => (
                    <button
                      key={cur.code}
                      onClick={() => handleCurrencyChange(cur.code)}
                      className={`flex items-center justify-between p-4 rounded-lg border-2 transition-all ${
                        selectedCurrency === cur.code
                          ? 'border-primary bg-primary/5'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xl font-bold text-primary w-12">{cur.symbol}</span>
                        <div className="text-left">
                          <p className="font-medium">{cur.name}</p>
                          <p className="text-xs text-muted-foreground">{cur.code}</p>
                        </div>
                      </div>
                      {selectedCurrency === cur.code && (
                        <Check className="h-5 w-5 text-primary" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-2">{t('settings.notificationPreferences')}</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {t('notifications.notificationSettings')}
                </p>
                <div className="space-y-3 mb-6">
                  <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-100">
                    <div className="flex items-center gap-3">
                      <Bell className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="font-medium">{t('notifications.emailNotifications')}</p>
                        <p className="text-sm text-muted-foreground">{t('settings.followupRemindersDesc')}</p>
                      </div>
                    </div>
                    <Switch
                      checked={notifications.notifyEmail}
                      onCheckedChange={(checked) =>
                        setNotifications({ ...notifications, notifyEmail: checked })
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-100">
                    <div className="flex items-center gap-3">
                      <MessageSquare className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="font-medium">{t('notifications.whatsappNotifications')}</p>
                        <p className="text-sm text-muted-foreground">{t('settings.whatsappDescription')}</p>
                      </div>
                    </div>
                    <Switch
                      checked={notifications.notifyWhatsApp}
                      onCheckedChange={(checked) =>
                        setNotifications({ ...notifications, notifyWhatsApp: checked })
                      }
                    />
                  </div>
                </div>
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  {t('notifications.emailNotifications')}
                </h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
                    <div>
                      <p className="font-medium">{t('settings.followupReminders')}</p>
                      <p className="text-sm text-muted-foreground">{t('settings.followupRemindersDesc')}</p>
                    </div>
                    <Switch
                      checked={notifications.emailFollowupReminders}
                      onCheckedChange={(checked) =>
                        setNotifications({ ...notifications, emailFollowupReminders: checked })
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
                    <div>
                      <p className="font-medium">{t('settings.dealStageChanges')}</p>
                      <p className="text-sm text-muted-foreground">{t('settings.dealStageChangesDesc')}</p>
                    </div>
                    <Switch
                      checked={notifications.emailDealStageChanges}
                      onCheckedChange={(checked) =>
                        setNotifications({ ...notifications, emailDealStageChanges: checked })
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
                    <div>
                      <p className="font-medium">{t('settings.paymentConfirmations')}</p>
                      <p className="text-sm text-muted-foreground">{t('settings.paymentConfirmationsDesc')}</p>
                    </div>
                    <Switch
                      checked={notifications.emailPaymentConfirmations}
                      onCheckedChange={(checked) =>
                        setNotifications({ ...notifications, emailPaymentConfirmations: checked })
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
                    <div>
                      <p className="font-medium">{t('settings.weeklyDigest')}</p>
                      <p className="text-sm text-muted-foreground">{t('settings.weeklyDigestDesc')}</p>
                    </div>
                    <Switch
                      checked={notifications.emailWeeklyDigest}
                      onCheckedChange={(checked) =>
                        setNotifications({ ...notifications, emailWeeklyDigest: checked })
                      }
                    />
                  </div>
                </div>
              </div>
              <div className="flex justify-end">
                <Button onClick={handleNotificationSave} disabled={loading}>
                  <Save className="h-4 w-4 mr-2" />
                  {t('settings.saveChanges')}
                </Button>
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-4">{t('settings.changePassword')}</h3>
                <div className="space-y-4 max-w-md">
                  <div>
                    <Label htmlFor="currentPassword">{t('settings.currentPassword')}</Label>
                    <div className="relative mt-1">
                      <Input
                        id="currentPassword"
                        type={showCurrentPassword ? 'text' : 'password'}
                        value={passwordData.currentPassword}
                        onChange={(e) =>
                          setPasswordData({ ...passwordData, currentPassword: e.target.value })
                        }
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="newPassword">{t('settings.newPassword')}</Label>
                    <div className="relative mt-1">
                      <Input
                        id="newPassword"
                        type={showNewPassword ? 'text' : 'password'}
                        value={passwordData.newPassword}
                        onChange={(e) =>
                          setPasswordData({ ...passwordData, newPassword: e.target.value })
                        }
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {t('settings.passwordRequirements')}
                    </p>
                  </div>
                  <div>
                    <Label htmlFor="confirmPassword">{t('settings.confirmPassword')}</Label>
                    <div className="relative mt-1">
                      <Input
                        id="confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={passwordData.confirmPassword}
                        onChange={(e) =>
                          setPasswordData({ ...passwordData, confirmPassword: e.target.value })
                        }
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex justify-end">
                <Button
                  onClick={handlePasswordChange}
                  disabled={loading || !passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword}
                >
                  <Lock className="h-4 w-4 mr-2" />
                  {t('settings.updatePassword')}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}