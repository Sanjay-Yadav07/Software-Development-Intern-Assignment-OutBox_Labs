import React, { useState, useEffect } from 'react';
import { Send, CheckCircle, XCircle, ExternalLink, ChevronRight } from 'lucide-react';
import { EmailJob, Pagination } from '../types';
import { emailApi } from '../services/api';

interface SentEmailsTableProps {
  search: string;
  onSelectEmail: (email: EmailJob) => void;
}

export const SentEmailsTable: React.FC<SentEmailsTableProps> = ({
  search,
  onSelectEmail,
}) => {
  const [emails, setEmails] = useState<EmailJob[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, totalPages: 1 });
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const fetchSent = async (page = 1, searchQuery = search, status = statusFilter) => {
    setLoading(true);
    try {
      const res = await emailApi.getSentEmails(searchQuery, status, page);
      setEmails(res.data);
      setPagination(res.pagination);
    } catch (err) {
      console.error('Failed to fetch sent emails:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSent(1, search, statusFilter);
  }, [search, statusFilter]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      
      {/* Header bar with filters */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
        <div className="flex items-center space-x-2">
          <Send className="w-4 h-4 text-[#00A86B]" />
          <h3 className="font-bold text-sm text-slate-800">Sent Email History</h3>
        </div>

        {/* Filter Pills */}
        <div className="flex bg-slate-200/60 p-0.5 rounded-lg text-xs">
          <button
            onClick={() => setStatusFilter('')}
            className={`px-3 py-1 rounded-md font-semibold transition-all ${
              statusFilter === '' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setStatusFilter('SENT')}
            className={`px-3 py-1 rounded-md font-semibold transition-all ${
              statusFilter === 'SENT' ? 'bg-[#00A86B] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sent
          </button>
          <button
            onClick={() => setStatusFilter('FAILED')}
            className={`px-3 py-1 rounded-md font-semibold transition-all ${
              statusFilter === 'FAILED' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Failed
          </button>
        </div>
      </div>

      {/* List Items matching Figma Screen 3 */}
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
              <Send className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-bold text-slate-700">No sent emails in history</h4>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
              Dispatched emails with Ethereal SMTP preview links will appear here automatically.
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
                  
                  {/* Status Tag */}
                  {email.status === 'SENT' ? (
                    <span className="inline-flex items-center space-x-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider">
                      <CheckCircle className="w-3 h-3 text-emerald-500" />
                      <span>SENT</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center space-x-1 bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider">
                      <XCircle className="w-3 h-3 text-rose-500" />
                      <span>FAILED</span>
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600 truncate font-medium">{email.subject}</p>
              </div>

              <div className="flex items-center space-x-3 flex-shrink-0 text-right">
                <div className="flex items-center space-x-3">
                  {email.etherealPreviewUrl && (
                    <a
                      href={email.etherealPreviewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center space-x-1 bg-[#E6F7F0] hover:bg-[#00A86B] text-[#00A86B] hover:text-white px-2.5 py-1 rounded-full text-[11px] font-bold transition-all"
                    >
                      <span>View Email</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <span className="text-xs text-slate-500 font-medium">
                    {email.sentAt
                      ? new Date(email.sentAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })
                      : new Date(email.updatedAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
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
              onClick={() => fetchSent(pagination.page - 1)}
              className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-slate-700 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => fetchSent(pagination.page + 1)}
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
