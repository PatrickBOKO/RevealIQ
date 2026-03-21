'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Building2,
  Bell,
  Upload,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  CreditCard,
  X,
  ShieldCheck,
  HelpCircle,
  Layers,
} from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useEffect } from 'react';
import WorkspaceSelector from '@/components/workspace/workspace-selector';
import { useTranslation } from '@/contexts/language-context';
import { useOnboarding } from '@/contexts/onboarding-context';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export default function Sidebar({ isOpen, onClose, collapsed, onToggleCollapse }: SidebarProps) {
  const pathname = usePathname();
  const { t } = useTranslation();
  const { data: session } = useSession();
  const { openOnboarding } = useOnboarding();
  const userRole = (session?.user as any)?.role;
  const isAdmin = userRole === 'admin' || userRole === 'superAdmin';

  // Close sidebar on route change (mobile)
  useEffect(() => {
    onClose();
  }, [pathname, onClose]);

  // Prevent body scroll when sidebar is open on mobile
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const baseNavItems = [
    { href: '/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { href: '/pipeline', label: t('nav.pipeline'), icon: Briefcase },
    { href: '/contacts', label: t('nav.contacts'), icon: Users },
    { href: '/organizations', label: t('nav.organizations'), icon: Building2 },
    { href: '/followups', label: t('nav.followups'), icon: Bell },
    { href: '/workspaces', label: t('nav.workspaces') || 'Workspaces', icon: Layers },
    { href: '/import', label: t('nav.import'), icon: Upload },
    { href: '/billing', label: t('nav.billing'), icon: CreditCard },
    { href: '/settings', label: t('nav.settings'), icon: Settings },
  ];

  const navItems = isAdmin 
    ? [...baseNavItems, { href: '/admin', label: t('nav.admin'), icon: ShieldCheck }]
    : baseNavItems;

  return (
    <>
      {/* Mobile Overlay */}
      <div
        className={cn(
          'fixed inset-0 bg-black/50 z-40 lg:hidden transition-opacity duration-300',
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        )}
        onClick={onClose}
      />

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed left-0 top-0 h-full bg-slate-900 text-white z-50 flex flex-col transition-all duration-300',
          // Mobile: slide in/out
          'lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full',
          // Desktop: collapse/expand
          collapsed ? 'lg:w-20' : 'lg:w-64',
          // Mobile always full width when open
          'w-72'
        )}
      >
        {/* Logo */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800">
          {!collapsed && (
            <Link href="/dashboard" className="flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <span className="font-bold text-xl tracking-tight">RevealIQ</span>
            </Link>
          )}
          {collapsed && (
            <div className="w-10 h-10 mx-auto bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
          )}
          {/* Mobile close button */}
          <button
            onClick={onClose}
            className="lg:hidden p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Workspace Selector */}
        {!collapsed && (
          <div className="border-b border-slate-800">
            <WorkspaceSelector />
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 py-4 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700">
          <ul className="space-y-1 px-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      'flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 group',
                      isActive
                        ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-lg shadow-indigo-600/30'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                    )}
                  >
                    <Icon className={cn(
                      'w-5 h-5 flex-shrink-0 transition-transform duration-200',
                      !isActive && 'group-hover:scale-110'
                    )} />
                    {!collapsed && <span className="font-medium">{item.label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer */}
        <div className="border-t border-slate-800 p-3 space-y-1">
          {/* Desktop collapse toggle */}
          <button
            onClick={onToggleCollapse}
            className="hidden lg:flex w-full items-center justify-center gap-3 px-3 py-2.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
          >
            {collapsed ? (
              <ChevronRight className="w-5 h-5" />
            ) : (
              <>
                <ChevronLeft className="w-5 h-5" />
                <span className="font-medium">{t('common.collapse') || 'Collapse'}</span>
              </>
            )}
          </button>
          <button
            onClick={openOnboarding}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800/80 rounded-xl transition-colors"
          >
            <HelpCircle className="w-5 h-5 flex-shrink-0" />
            {!collapsed && <span className="font-medium">Help & Tour</span>}
          </button>
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-slate-400 hover:text-red-400 hover:bg-slate-800/80 rounded-xl transition-colors"
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {!collapsed && <span className="font-medium">{t('nav.signOut')}</span>}
          </button>
          {!collapsed && (
            <div className="mt-3 px-3 py-2 text-center">
              <p className="text-xs text-slate-500">
                © 2026 RevealIQ. All rights reserved.
              </p>
              <a 
                href="https://h-networks.space" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-xs text-slate-500 hover:text-indigo-400 transition-colors"
              >
                Powered by H-Networks Solutions
              </a>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
