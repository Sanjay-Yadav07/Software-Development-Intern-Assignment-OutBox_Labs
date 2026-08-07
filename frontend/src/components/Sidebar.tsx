import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Clock, Send, Plus, LogOut } from 'lucide-react';
import { DashboardStats } from '../types';

interface SidebarProps {
  activeTab: 'scheduled' | 'sent';
  setActiveTab: (tab: 'scheduled' | 'sent') => void;
  onOpenCompose: () => void;
  stats?: DashboardStats['stats'];
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  onOpenCompose,
  stats,
}) => {
  const { user, logout } = useAuth();

  const scheduledCount = (stats?.scheduled ?? 0) + (stats?.rateLimited ?? 0);
  const sentCount = (stats?.sent ?? 0) + (stats?.failed ?? 0);

  return (
    <aside className="w-64 bg-white border-r border-slate-200 min-h-screen flex flex-col justify-between p-5 flex-shrink-0">
      
      <div className="space-y-6">
        
        {/* Figma Brand Logo: ONE */}
        <div className="flex items-center space-x-2 px-1">
          <span className="text-2xl font-black tracking-tight text-slate-900">
            ONE<span className="text-[#00A86B]">.</span>
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider bg-[#E6F7F0] text-[#00A86B] px-2 py-0.5 rounded-full">
            ReachInbox
          </span>
        </div>

        {/* User Profile Card */}
        {user && (
          <div className="flex items-center space-x-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <img
              src={user.picture || 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=SanjayYadav'}
              alt={user.name || 'Sanjay Yadav'}
              className="w-9 h-9 rounded-full object-cover border border-slate-300 bg-emerald-50"
            />
            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-bold text-slate-800 truncate">{user.name || 'Sanjay Yadav'}</h4>
              <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
            </div>
          </div>
        )}

        {/* Primary COMPOSE Button (Figma Green Pill) */}
        <button
          onClick={onOpenCompose}
          className="w-full flex items-center justify-center space-x-2 bg-[#00A86B] hover:bg-[#00935D] text-white font-bold py-2.5 px-4 rounded-full shadow-sm transition-all transform active:scale-95 text-xs tracking-wider uppercase"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>COMPOSE</span>
        </button>

        {/* Navigation Tabs */}
        <nav className="space-y-1.5 pt-2">
          
          <button
            onClick={() => setActiveTab('scheduled')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'scheduled'
                ? 'bg-[#E6F7F0] text-[#00A86B]'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center space-x-3">
              <Clock className="w-4 h-4" />
              <span>Scheduled</span>
            </div>
            {scheduledCount > 0 && (
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                activeTab === 'scheduled' ? 'bg-[#00A86B] text-white' : 'bg-slate-200 text-slate-700'
              }`}>
                {scheduledCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('sent')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'sent'
                ? 'bg-[#E6F7F0] text-[#00A86B]'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center space-x-3">
              <Send className="w-4 h-4" />
              <span>Sent</span>
            </div>
            {sentCount > 0 && (
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                activeTab === 'sent' ? 'bg-[#00A86B] text-white' : 'bg-slate-200 text-slate-700'
              }`}>
                {sentCount}
              </span>
            )}
          </button>

        </nav>

      </div>

      {/* Logout Footer */}
      <div className="pt-4 border-t border-slate-200">
        <button
          onClick={logout}
          className="w-full flex items-center space-x-2 text-slate-500 hover:text-rose-600 px-3 py-2 text-xs font-semibold rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>

    </aside>
  );
};
