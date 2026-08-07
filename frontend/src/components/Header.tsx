import React from 'react';
import { Search, Server, RefreshCw } from 'lucide-react';
import { DashboardStats } from '../types';

interface HeaderProps {
  search: string;
  setSearch: (query: string) => void;
  queueStats?: DashboardStats['queue'];
  onRefresh: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  search,
  setSearch,
  queueStats,
  onRefresh,
}) => {
  return (
    <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between">
      
      {/* Search Input Bar matching Figma Top Bar */}
      <div className="relative w-full max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          placeholder="Search recipient, email, or subject..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-slate-50 border border-slate-200 rounded-full pl-9 pr-4 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00A86B] focus:bg-white transition-all shadow-sm"
        />
      </div>

      {/* Right System Indicators */}
      <div className="flex items-center space-x-4">
        
        {/* Queue Health Status */}
        <div className="flex items-center space-x-2 bg-slate-50 border border-slate-200 rounded-full px-3 py-1 text-xs">
          <Server className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-500 font-medium">BullMQ Queue:</span>
          <div className="flex items-center space-x-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                queueStats?.redisHealthy ? 'bg-[#00A86B] animate-pulse' : 'bg-rose-500'
              }`}
            />
            <span className={`font-bold ${queueStats?.redisHealthy ? 'text-[#00A86B]' : 'text-rose-600'}`}>
              {queueStats?.redisHealthy ? 'Connected' : 'Offline'}
            </span>
          </div>
        </div>

        {/* Sync Button */}
        <button
          onClick={onRefresh}
          title="Refresh Data"
          className="p-2 text-slate-500 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-full transition-all"
        >
          <RefreshCw className="w-4 h-4" />
        </button>

      </div>

    </header>
  );
};
