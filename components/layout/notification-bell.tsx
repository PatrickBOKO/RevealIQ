'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, AlertTriangle, Clock, Activity, Calendar } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { useNotifications } from '@/hooks/use-realtime-data';
import { useTranslation } from '@/contexts/language-context';

interface Notification {
  id: string;
  type: 'followup' | 'closing' | 'activity';
  title: string;
  message: string;
  dealId: string;
  timestamp: string;
  priority: 'high' | 'medium' | 'low';
}

export default function NotificationBell() {
  const router = useRouter();
  const { t } = useTranslation();
  const { notifications, unreadCount, isLoading, mutate } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = (notification: Notification) => {
    setIsOpen(false);
    router.push(`/pipeline?deal=${notification.dealId}`);
  };

  const getIcon = (type: string, priority: string) => {
    const iconClass = priority === 'high' 
      ? 'text-red-500' 
      : priority === 'medium' 
        ? 'text-amber-500' 
        : 'text-blue-500';

    switch (type) {
      case 'followup':
        return <Clock className={`w-4 h-4 ${iconClass}`} />;
      case 'closing':
        return <Calendar className={`w-4 h-4 ${iconClass}`} />;
      case 'activity':
        return <Activity className={`w-4 h-4 ${iconClass}`} />;
      default:
        return <Bell className={`w-4 h-4 ${iconClass}`} />;
    }
  };

  const getPriorityBg = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-50 border-red-100';
      case 'medium':
        return 'bg-amber-50 border-amber-100';
      default:
        return 'bg-blue-50 border-blue-100';
    }
  };

  const getTranslatedTitle = (notification: Notification) => {
    switch (notification.type) {
      case 'followup':
        return t('notifications.followupNeeded');
      case 'closing':
        return t('notifications.dealClosingSoon');
      case 'activity':
        return t('notifications.activityLogged');
      default:
        return notification.title;
    }
  };

  return (
    <div ref={wrapperRef} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[18px] h-[18px] flex items-center justify-center bg-red-500 text-white text-xs font-bold rounded-full px-1">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white rounded-lg shadow-xl border border-gray-200 z-50">
          <div className="p-4 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">{t('notifications.title')}</h3>
              {unreadCount > 0 && (
                <span className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded-full">
                  {t('notifications.actionsNeeded', { count: unreadCount })}
                </span>
              )}
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {notifications.length > 0 ? (
              <div className="divide-y divide-gray-100">
                {notifications.map((notification: Notification) => (
                  <button
                    key={notification.id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`w-full p-4 text-left hover:bg-gray-50 transition-colors ${getPriorityBg(notification.priority)}`}
                  >
                    <div className="flex gap-3">
                      <div className="flex-shrink-0 mt-0.5">
                        {getIcon(notification.type, notification.priority)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          {getTranslatedTitle(notification)}
                        </p>
                        <p className="text-sm text-gray-600 truncate">
                          {notification.message}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {formatDate(notification.timestamp)}
                        </p>
                      </div>
                      {notification.priority === 'high' && (
                        <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center">
                <Bell className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">{t('notifications.noNotifications')}</p>
                <p className="text-sm text-gray-400">{t('notifications.allCaughtUp')}</p>
              </div>
            )}
          </div>

          {notifications.length > 0 && (
            <div className="p-3 border-t border-gray-100 bg-gray-50">
              <button
                onClick={() => {
                  setIsOpen(false);
                  router.push('/followups');
                }}
                className="w-full text-center text-sm text-indigo-600 hover:text-indigo-800 font-medium"
              >
                {t('common.viewAll')} {t('nav.followups').toLowerCase()}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}