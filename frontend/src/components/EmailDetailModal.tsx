import React from 'react';
import { X, ArrowLeft, ExternalLink, Clock, CheckCircle, AlertTriangle } from 'lucide-react';
import { EmailJob } from '../types';

interface EmailDetailModalProps {
  email: EmailJob | null;
  onClose: () => void;
}

export const EmailDetailModal: React.FC<EmailDetailModalProps> = ({ email, onClose }) => {
  if (!email) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white w-full max-w-3xl rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-8">
        
        {/* Header Bar matching Screen 4 in Figma */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center space-x-3">
            <button
              onClick={onClose}
              className="p-1 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 truncate max-w-md">{email.subject}</h3>
              <p className="text-xs text-slate-500">
                {new Date(email.scheduledAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {email.etherealPreviewUrl && (
              <a
                href={email.etherealPreviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-1 bg-[#00A86B] text-white text-xs font-bold px-3 py-1.5 rounded-full hover:bg-[#00935D] transition-colors"
              >
                <span>View Email</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body Content */}
        <div className="p-6 space-y-6">
          
          {/* Metadata Card */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-500">From:</span>
              <span className="font-bold text-slate-900">{email.senderEmail}</span>
            </div>
            <div className="flex items-center justify-between text-xs border-t border-slate-200 pt-2">
              <span className="font-semibold text-slate-500">To:</span>
              <span className="font-bold text-slate-900">{email.recipientEmail}</span>
            </div>
            <div className="flex items-center justify-between text-xs border-t border-slate-200 pt-2">
              <span className="font-semibold text-slate-500">Status:</span>
              <div>
                {email.status === 'SENT' ? (
                  <span className="inline-flex items-center space-x-1 bg-emerald-100 text-emerald-800 border border-emerald-300 px-2.5 py-0.5 rounded-md text-xs font-bold uppercase">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span>SENT</span>
                  </span>
                ) : email.status === 'RATE_LIMITED' ? (
                  <span className="inline-flex items-center space-x-1 bg-amber-100 text-amber-800 border border-amber-300 px-2.5 py-0.5 rounded-md text-xs font-bold uppercase">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    <span>RATE LIMITED / THROTTLED</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center space-x-1 bg-orange-100 text-orange-800 border border-orange-300 px-2.5 py-0.5 rounded-md text-xs font-bold uppercase">
                    <Clock className="w-3.5 h-3.5 text-orange-600" />
                    <span>SCHEDULED</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Yellow Highlight Banner matching Screen 4 in Figma */}
          {email.status !== 'SENT' && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>
                  Pending scheduled dispatch for{' '}
                  <strong>
                    {new Date(email.scheduledAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                  </strong>
                </span>
              </div>
              <span className="text-[10px] font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full">
                BullMQ Persistent
              </span>
            </div>
          )}

          {/* Email Body Text */}
          <div>
            <h4 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-2">Email Body</h4>
            <div className="bg-white border border-slate-200 rounded-xl p-5 text-sm text-slate-800 leading-relaxed whitespace-pre-wrap font-sans min-h-[160px]">
              {email.body}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
