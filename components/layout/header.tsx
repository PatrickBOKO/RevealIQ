'use client';

import { useSession } from 'next-auth/react';
import { useState } from 'react';
import GlobalSearch from './global-search';
import NotificationBell from './notification-bell';
import LanguageSelector from '@/components/ui/language-selector';
import { Menu } from 'lucide-react';

interface HeaderProps {
  title: string;
  subtitle?: string;
  onMenuClick?: () => void;
}

export default function Header({ title, subtitle, onMenuClick }: HeaderProps) {
  const { data: session } = useSession() || {};
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <header className="h-14 sm:h-16 bg-white border-b border-gray-200 flex items-center justify-between px-3 sm:px-6 gap-2 sticky top-0 z-30">
      {/* Left: hamburger (mobile) + title */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg text-gray-500 hover:bg-gray-100 flex-shrink-0"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-xl font-bold text-gray-900 truncate">{title}</h1>
          {subtitle && <p className="text-xs sm:text-sm text-gray-500 truncate hidden sm:block">{subtitle}</p>}
        </div>
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-1 sm:gap-3 flex-shrink-0">
        {/* Search — hidden on very small screens, shown via icon */}
        <div className="hidden md:block">
          <GlobalSearch />
        </div>
        <button
          className="md:hidden p-2 rounded-lg text-gray-500 hover:bg-gray-100"
          onClick={() => setSearchOpen(!searchOpen)}
          aria-label="Search"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
          </svg>
        </button>

        <LanguageSelector />
        <NotificationBell />

        <div className="flex items-center gap-2 pl-2 sm:pl-4 border-l border-gray-200">
          <div className="w-7 h-7 sm:w-8 sm:h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-white font-medium text-xs sm:text-sm flex-shrink-0">
            {session?.user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-medium text-gray-900 truncate max-w-[120px]">{session?.user?.name || 'User'}</p>
            <p className="text-xs text-gray-500 truncate max-w-[120px]">{session?.user?.email || ''}</p>
          </div>
        </div>
      </div>

      {/* Mobile search dropdown */}
      {searchOpen && (
        <div className="md:hidden absolute top-full left-0 right-0 bg-white border-b border-gray-200 p-3 shadow-lg z-40">
          <GlobalSearch onClose={() => setSearchOpen(false)} />
        </div>
      )}
    </header>
  );
}
