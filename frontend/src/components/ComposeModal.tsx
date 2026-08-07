import React, { useState } from 'react';
import { X, Upload, Check, ArrowLeft, Clock, Bold, Italic, Underline, Link, Image, Variable, RotateCcw, RotateCw } from 'lucide-react';
import { emailApi } from '../services/api';
import { useToast } from '../context/ToastContext';

interface ComposeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const ComposeModal: React.FC<ComposeModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const { showToast } = useToast();

  const [fromEmail] = useState('sanjay.yadav@reachinbox.ai');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [recipientsText, setRecipientsText] = useState('');
  const [parsedEmails, setParsedEmails] = useState<string[]>([]);
  const [scheduleOption, setScheduleOption] = useState<string>('immediately');
  const [customStartTime, setCustomStartTime] = useState<string>('');
  const [delaySeconds, setDelaySeconds] = useState<number>(2);
  const [hourlyLimit, setHourlyLimit] = useState<number>(200);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const extractEmails = (text: string): string[] => {
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    const matches = text.match(emailRegex) || [];
    return Array.from(new Set(matches.map((e) => e.toLowerCase())));
  };

  const handleManualEmailInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value;
    setRecipientsText(text);
    const emails = extractEmails(text);
    setParsedEmails(emails);
  };

  const handleFileUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const emails = extractEmails(content);
        setParsedEmails(emails);
        setRecipientsText('');
        showToast('CSV Uploaded', `Successfully extracted ${emails.length} lead email(s).`, 'success');
      }
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileUpload(e.target.files[0]);
    }
  };

  const removeEmailChip = (emailToRemove: string) => {
    setParsedEmails((prev) => prev.filter((e) => e !== emailToRemove));
  };

  const getCalculatedStartTime = (): string => {
    const now = new Date();
    if (scheduleOption === 'immediately') {
      return now.toISOString();
    } else if (scheduleOption === 'tomorrow_9am') {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(9, 0, 0, 0);
      return tomorrow.toISOString();
    } else if (scheduleOption === 'tomorrow_10am') {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);
      return tomorrow.toISOString();
    } else if (scheduleOption === 'tomorrow_11am') {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(11, 0, 0, 0);
      return tomorrow.toISOString();
    } else if (scheduleOption === 'custom' && customStartTime) {
      return new Date(customStartTime).toISOString();
    }
    return now.toISOString();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!subject.trim()) {
      showToast('Validation Error', 'Subject line is required.', 'error');
      return;
    }
    if (!body.trim()) {
      showToast('Validation Error', 'Email body text is required.', 'error');
      return;
    }
    if (parsedEmails.length === 0) {
      showToast('Validation Error', 'Please upload a CSV or enter recipient emails.', 'error');
      return;
    }

    setLoading(true);

    try {
      const response = await emailApi.scheduleCampaign({
        subject,
        body,
        recipientEmails: parsedEmails,
        startTime: getCalculatedStartTime(),
        delayBetweenEmailsMs: delaySeconds * 1000,
        hourlyLimit,
        senderEmail: fromEmail,
      });

      showToast('Campaign Scheduled!', response.message, 'success');
      onSuccess();
      onClose();

      // Reset
      setSubject('');
      setBody('');
      setRecipientsText('');
      setParsedEmails([]);
    } catch (err: any) {
      showToast('Scheduling Failed', err.response?.data?.error || err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-6">
        
        {/* Figma Screen 5 Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center space-x-3">
            <button
              onClick={onClose}
              className="p-1 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h3 className="text-base font-bold text-slate-900">Compose New Email</h3>
          </div>

          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
            >
              Cancel
            </button>

            {/* Figma Schedule Green Pill Button */}
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="flex items-center space-x-2 bg-[#00A86B] hover:bg-[#00935D] text-white text-xs font-bold px-6 py-2 rounded-full shadow-sm transition-all disabled:opacity-50"
            >
              {loading ? (
                <span>Scheduling...</span>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Schedule</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Form Body matching Screens 5, 6, 7, 8 in Figma */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          {/* From Field */}
          <div className="flex items-center border-b border-slate-200 pb-2">
            <span className="w-24 text-xs font-bold text-slate-500">From:</span>
            <input
              type="text"
              readOnly
              value={fromEmail}
              className="flex-1 text-xs font-semibold text-slate-800 bg-transparent focus:outline-none"
            />
          </div>

          {/* To Field with Email Chips & Upload CSV */}
          <div className="border-b border-slate-200 pb-3">
            <div className="flex items-center justify-between mb-2">
              <span className="w-24 text-xs font-bold text-slate-500">To:</span>
              
              <div className="flex items-center space-x-2">
                {parsedEmails.length > 0 && (
                  <span className="text-[11px] font-bold text-[#00A86B] bg-[#E6F7F0] px-2 py-0.5 rounded-full">
                    {parsedEmails.length} lead(s)
                  </span>
                )}

                <label
                  htmlFor="figma-csv-upload"
                  className="flex items-center space-x-1 text-xs font-bold text-[#00A86B] hover:text-[#00935D] bg-[#E6F7F0] px-3 py-1 rounded-full cursor-pointer transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>+ Upload Lead CSV</span>
                </label>
                <input
                  id="figma-csv-upload"
                  type="file"
                  accept=".csv, .txt"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            </div>

            {/* Email Chips Container */}
            {parsedEmails.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2 max-h-24 overflow-y-auto p-1 bg-slate-50 rounded-xl border border-slate-200">
                {parsedEmails.map((email) => (
                  <span
                    key={email}
                    className="inline-flex items-center space-x-1 bg-white border border-slate-300 text-slate-800 px-2.5 py-0.5 rounded-full text-xs font-medium shadow-sm"
                  >
                    <span>{email}</span>
                    <button
                      type="button"
                      onClick={() => removeEmailChip(email)}
                      className="text-slate-400 hover:text-rose-600 ml-1"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Input fallback */}
            <input
              type="text"
              placeholder="Enter recipient email addresses or upload CSV above..."
              value={recipientsText}
              onChange={handleManualEmailInput}
              className="w-full text-xs text-slate-800 placeholder-slate-400 bg-transparent focus:outline-none py-1"
            />
          </div>

          {/* Subject Field */}
          <div className="flex items-center border-b border-slate-200 pb-2">
            <span className="w-24 text-xs font-bold text-slate-500">Subject:</span>
            <input
              type="text"
              placeholder="Write your email subject line..."
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              className="flex-1 text-xs font-medium text-slate-900 bg-transparent focus:outline-none"
            />
          </div>

          {/* Controls Bar: Delay, Hourly Limit, Send Later Dropdown */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 pb-3 border-b border-slate-200">
            
            {/* Delay between emails */}
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">Delay between emails:</span>
              <select
                value={delaySeconds}
                onChange={(e) => setDelaySeconds(Number(e.target.value))}
                className="bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1 text-xs text-slate-800 font-bold focus:outline-none focus:border-[#00A86B]"
              >
                <option value={1}>1s</option>
                <option value={2}>2s</option>
                <option value={3}>3s</option>
                <option value={5}>5s</option>
                <option value={10}>10s</option>
              </select>
            </div>

            {/* Hourly limit */}
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">Hourly Limit:</span>
              <input
                type="number"
                min="1"
                max="10000"
                value={hourlyLimit}
                onChange={(e) => setHourlyLimit(Number(e.target.value))}
                className="w-20 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1 text-xs text-slate-800 font-bold focus:outline-none focus:border-[#00A86B]"
              />
              <span className="text-[10px] text-slate-400">/hr</span>
            </div>

            {/* Send Later Dropdown matching Figma Screen 5 */}
            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4 text-[#00A86B] flex-shrink-0" />
              <select
                value={scheduleOption}
                onChange={(e) => setScheduleOption(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1 text-xs text-slate-800 font-bold focus:outline-none focus:border-[#00A86B]"
              >
                <option value="immediately">Send Immediately</option>
                <option value="tomorrow_9am">Tomorrow, 9:00 AM</option>
                <option value="tomorrow_10am">Tomorrow, 10:00 AM</option>
                <option value="tomorrow_11am">Tomorrow, 11:00 AM</option>
                <option value="custom">Custom Date & Time...</option>
              </select>
            </div>

          </div>

          {/* Custom Date Time Input if custom option selected */}
          {scheduleOption === 'custom' && (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center space-x-3">
              <span className="text-xs font-bold text-slate-600">Select Date & Time:</span>
              <input
                type="datetime-local"
                value={customStartTime}
                onChange={(e) => setCustomStartTime(e.target.value)}
                className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-bold focus:outline-none"
              />
            </div>
          )}

          {/* Rich Text Editor Body Box matching Screens 5, 6, 7, 8 in Figma */}
          <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
            <textarea
              rows={8}
              placeholder="Type your text..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              required
              className="w-full p-4 text-xs text-slate-800 placeholder-slate-400 focus:outline-none resize-none font-sans"
            />

            {/* Formatting Toolbar at bottom of Editor */}
            <div className="flex items-center justify-between px-4 py-2 border-t border-slate-200 bg-slate-50 text-slate-500">
              <div className="flex items-center space-x-3">
                <button type="button" title="Bold" className="hover:text-slate-900 p-1">
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button type="button" title="Italic" className="hover:text-slate-900 p-1">
                  <Italic className="w-3.5 h-3.5" />
                </button>
                <button type="button" title="Underline" className="hover:text-slate-900 p-1">
                  <Underline className="w-3.5 h-3.5" />
                </button>
                <div className="h-4 border-r border-slate-300" />
                <button type="button" title="Insert Link" className="hover:text-slate-900 p-1">
                  <Link className="w-3.5 h-3.5" />
                </button>
                <button type="button" title="Insert Image" className="hover:text-slate-900 p-1">
                  <Image className="w-3.5 h-3.5" />
                </button>
                <button type="button" title="Insert Variable" className="hover:text-slate-900 p-1">
                  <Variable className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center space-x-2">
                <button type="button" title="Undo" className="hover:text-slate-900 p-1">
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button type="button" title="Redo" className="hover:text-slate-900 p-1">
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

        </form>

      </div>
    </div>
  );
};
