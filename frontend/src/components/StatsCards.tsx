import React from 'react';
import { CalendarClock, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import { DashboardStats } from '../types';

interface StatsCardsProps {
  stats?: DashboardStats['stats'];
}

export const StatsCards: React.FC<StatsCardsProps> = ({ stats }) => {
  const cards = [
    {
      title: 'Scheduled Emails',
      value: stats?.scheduled ?? 0,
      icon: CalendarClock,
      color: 'text-indigo-400',
      bg: 'bg-indigo-500/10 border-indigo-500/20',
      sub: 'Pending queue dispatch',
    },
    {
      title: 'Rate-Limited (Throttled)',
      value: stats?.rateLimited ?? 0,
      icon: AlertTriangle,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10 border-amber-500/20',
      sub: 'Delayed to next hour window',
    },
    {
      title: 'Sent Successfully',
      value: stats?.sent ?? 0,
      icon: CheckCircle,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10 border-emerald-500/20',
      sub: 'Ethereal SMTP delivered',
    },
    {
      title: 'Failed Sends',
      value: stats?.failed ?? 0,
      icon: XCircle,
      color: 'text-rose-400',
      bg: 'bg-rose-500/10 border-rose-500/20',
      sub: 'Delivery errors / retries',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={idx}
            className="glass-card rounded-2xl p-4 transition-all duration-200 hover:border-slate-700 hover:translate-y-[-2px]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{card.title}</span>
              <div className={`p-2 rounded-xl border ${card.bg}`}>
                <Icon className={`w-4 h-4 ${card.color}`} />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-white tracking-tight">{card.value.toLocaleString()}</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">{card.sub}</p>
          </div>
        );
      })}
    </div>
  );
};
