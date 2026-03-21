'use client';

import { useSession } from 'next-auth/react';
import GlobalSearch from './global-search';
import NotificationBell from './notification-bell';
import LanguageSelector from '@/components/ui/language-selector';
import { Menu, TrendingUp } from 'lucide-react';

interface HeaderProps {
  title: string;
  subtitle?: string;
  onMenuClick: () => void;
}

export default function Header({ title, subtitle, onMenuClick }: HeaderProps) {
  const { data: session } = useSession() || {};

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/80 backdrop-blur-xl border-b border-gray-200/80 flex items-center justify-between px-4 md:px-6">
      <div className="flex items-center gap-3">
        {/* Mobile menu button */}
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 -ml-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
          aria-label="Open menu"
        >
          <Menu className="w-6 h-6" />
        </button>

        {/* Mobile logo */}
        <div className="lg:hidden flex items-center gap-2 mr-2">
          <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-white" />
          </div>
        </div>

        {/* Page title */}
        <div className="min-w-0">
          <h1 className="text-lg md:text-xl font-bold text-gray-900 truncate">{title}</h1>
          {subtitle && <p className="text-xs md:text-sm text-gray-500 truncate hidden sm:block">{subtitle}</p>}
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-4">
        {/* Search - hidden on small mobile */}
        <div className="hidden sm:block">
          <GlobalSearch />
        </div>
        
        <LanguageSelector />
        <NotificationBell />

        {/* User profile */}
        <div className="flex items-center gap-2 md:gap-3 pl-2 md:pl-4 border-l border-gray-200">
          <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold text-sm shadow-lg shadow-indigo-500/20">
            {session?.user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="hidden md:block">
            <p className="text-sm font-semibold text-gray-900 leading-tight">{session?.user?.name || 'User'}</p>
            <p className="text-xs text-gray-500 truncate max-w-[140px]">{session?.user?.email || ''}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
