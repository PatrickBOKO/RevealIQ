'use client';

import { useState, useEffect } from 'react';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';

interface RealtimeIndicatorProps {
  lastUpdate?: Date;
  isLoading?: boolean;
  onRefresh?: () => void;
}

export default function RealtimeIndicator({
  lastUpdate,
  isLoading,
  onRefresh,
}: RealtimeIndicatorProps) {
  const [isOnline, setIsOnline] = useState(true);
  const [timeAgo, setTimeAgo] = useState('');

  useEffect(() => {
    setIsOnline(navigator.onLine);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!lastUpdate) return;

    const updateTimeAgo = () => {
      const seconds = Math.floor((new Date().getTime() - lastUpdate.getTime()) / 1000);
      if (seconds < 60) {
        setTimeAgo('just now');
      } else if (seconds < 3600) {
        const mins = Math.floor(seconds / 60);
        setTimeAgo(`${mins}m ago`);
      } else {
        const hours = Math.floor(seconds / 3600);
        setTimeAgo(`${hours}h ago`);
      }
    };

    updateTimeAgo();
    const interval = setInterval(updateTimeAgo, 30000);
    return () => clearInterval(interval);
  }, [lastUpdate]);

  return (
    <div className="flex items-center gap-2 text-xs">
      {isOnline ? (
        <div className="flex items-center gap-1 text-green-600">
          <Wifi className="w-3 h-3" />
          <span className="hidden sm:inline">Live</span>
        </div>
      ) : (
        <div className="flex items-center gap-1 text-red-500">
          <WifiOff className="w-3 h-3" />
          <span className="hidden sm:inline">Offline</span>
        </div>
      )}
      
      {timeAgo && (
        <span className="text-gray-400 hidden sm:inline">• {timeAgo}</span>
      )}
      
      {onRefresh && (
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600 disabled:opacity-50"
          title="Refresh data"
        >
          <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      )}
    </div>
  );
}
