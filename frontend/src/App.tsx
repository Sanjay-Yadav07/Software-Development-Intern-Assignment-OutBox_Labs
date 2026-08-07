import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { ScheduledEmailsTable } from './components/ScheduledEmailsTable';
import { SentEmailsTable } from './components/SentEmailsTable';
import { ComposeModal } from './components/ComposeModal';
import { EmailDetailModal } from './components/EmailDetailModal';
import { LoginModal } from './components/LoginModal';
import { DashboardStats, EmailJob } from './types';
import { emailApi } from './services/api';

export const App: React.FC = () => {
  const { user, loading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState<'scheduled' | 'sent'>('scheduled');
  const [searchQuery, setSearchQuery] = useState('');
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState<EmailJob | null>(null);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | undefined>(undefined);
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchStats = async () => {
    try {
      const data = await emailApi.getStats();
      setDashboardStats(data);
    } catch (err) {
      console.error('Failed to fetch dashboard stats:', err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchStats();
      const interval = setInterval(fetchStats, 5000);
      return () => clearInterval(interval);
    }
  }, [user, refreshKey]);

  const handleCampaignSuccess = () => {
    setRefreshKey((prev) => prev + 1);
    setActiveTab('scheduled');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-8 h-8 border-3 border-[#00A86B]/30 border-t-[#00A86B] rounded-full animate-spin" />
          <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Loading ReachInbox ONE...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginModal />;
  }

  return (
    <div className="min-h-screen bg-slate-100 flex font-sans text-slate-900">
      
      {/* Figma Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenCompose={() => setIsComposeOpen(true)}
        stats={dashboardStats?.stats}
      />

      {/* Main Right Content Section */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Figma Top Header Bar */}
        <Header
          search={searchQuery}
          setSearch={setSearchQuery}
          queueStats={dashboardStats?.queue}
          onRefresh={() => setRefreshKey((prev) => prev + 1)}
        />

        {/* Content Area */}
        <main className="flex-1 p-6 overflow-y-auto">
          {activeTab === 'scheduled' ? (
            <ScheduledEmailsTable
              key={`scheduled-${refreshKey}`}
              search={searchQuery}
              onSelectEmail={(email) => setSelectedEmail(email)}
            />
          ) : (
            <SentEmailsTable
              key={`sent-${refreshKey}`}
              search={searchQuery}
              onSelectEmail={(email) => setSelectedEmail(email)}
            />
          )}
        </main>

      </div>

      {/* Compose Email Screen Modal */}
      <ComposeModal
        isOpen={isComposeOpen}
        onClose={() => setIsComposeOpen(false)}
        onSuccess={handleCampaignSuccess}
      />

      {/* Email Detail View Modal */}
      <EmailDetailModal
        email={selectedEmail}
        onClose={() => setSelectedEmail(null)}
      />

    </div>
  );
};
