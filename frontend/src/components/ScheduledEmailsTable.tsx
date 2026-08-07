import React, { useState, useEffect } from 'react';
import { Clock, AlertTriangle, Calendar, ChevronRight } from 'lucide-react';
import { EmailJob, Pagination } from '../types';
import { emailApi } from '../services/api';

interface ScheduledEmailsTableProps {
  search: string;
  onSelectEmail: (email: EmailJob) => void;
}

export const ScheduledEmailsTable: React.FC<ScheduledEmailsTableProps> = ({
  search,
  onSelectEmail,
}) => {
  const [emails, setEmails] = useState<EmailJob[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const fetchScheduled = async (page = 1, searchQuery = search) => {
    setLoading(true);
    try {
      const res = await emailApi.getScheduledEmails(searchQuery, page);
      setEmails(res.data);
      setPagination(res.pagination);
    } catch (err) {
      console.error('Failed to fetch scheduled emails:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScheduled(1, search);
  }, [search]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      
      {/* Header bar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
        <div className="flex items-center space-x-2">
          <Clock className="w-4 h-4 text-[#00A86B]" />
          <h3 className="font-bold text-sm text-slate-800">Scheduled Outreach Queue</h3>
        </div>
        <span className="text-xs bg-[#E6F7F0] text-[#00A86B] font-bold px-2.5 py-0.5 rounded-full">
          {pagination.total} queued
        </span>
      </div>

      {/* List Items matching Figma Screen 2 */}
      <div className="divide-y divide-slate-100">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="p-4 flex items-center justify-between animate-pulse">
              <div className="space-y-2">
                <div className="h-4 bg-slate-200 rounded w-48" />
                <div className="h-3 bg-slate-100 rounded w-72" />
              </div>
              <div className="h-6 bg-slate-200 rounded-full w-24" />
            </div>
          ))
        ) : emails.length === 0 ? (
          <div className="py-16 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3 text-slate-400">
              <Calendar className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-bold text-slate-700">No scheduled emails in queue</h4>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
              Click COMPOSE in the sidebar to schedule emails with BullMQ.
            </p>
          </div>
        ) : (
          emails.map((email) => (
            <div
              key={email.id}
              onClick={() => onSelectEmail(email)}
              className="p-4 hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-between group"
            >
              <div className="space-y-1 min-w-0 pr-4">
                <div className="flex items-center space-x-3">
                  <span className="text-xs font-bold text-slate-900 truncate">
                    To: {email.recipientEmail}
                  </span>
                  
                  {/* Figma Status Badge */}
                  {email.status === 'RATE_LIMITED' ? (
                    <span className="inline-flex items-center space-x-1 bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider">
                      <AlertTriangle className="w-3 h-3 text-amber-500" />
                      <span>THROTTLED</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center space-x-1 bg-orange-50 text-orange-600 border border-orange-200 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider">
                      <Clock className="w-3 h-3 text-orange-500" />
                      <span>SCHEDULED</span>
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600 truncate font-medium">{email.subject}</p>
              </div>

              <div className="flex items-center space-x-3 flex-shrink-0 text-right">
                <div>
                  <span className="text-xs text-slate-500 font-medium block">
                    {new Date(email.scheduledAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {email.campaign?.delayBetweenEmailsMs
                      ? `${email.campaign.delayBetweenEmailsMs / 1000}s delay | ${email.campaign.hourlyLimit ?? 200}/hr`
                      : '2s delay | 200/hr'}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600 transition-colors" />
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between px-6 py-3 border-t border-slate-100 bg-slate-50 text-xs">
          <span className="text-slate-500">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex items-center space-x-2">
            <button
              disabled={pagination.page <= 1}
              onClick={() => fetchScheduled(pagination.page - 1)}
              className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-slate-700 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => fetchScheduled(pagination.page + 1)}
              className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-slate-700 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
