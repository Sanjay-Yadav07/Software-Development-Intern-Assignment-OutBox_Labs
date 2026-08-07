export interface User {
  id: string;
  email: string;
  name?: string | null;
  picture?: string | null;
  googleId?: string | null;
}

export type EmailJobStatus = 'SCHEDULED' | 'RATE_LIMITED' | 'SENT' | 'FAILED';

export interface EmailJob {
  id: string;
  campaignId: string;
  recipientEmail: string;
  subject: string;
  body: string;
  senderEmail: string;
  scheduledAt: string;
  sentAt?: string | null;
  status: EmailJobStatus;
  etherealPreviewUrl?: string | null;
  messageId?: string | null;
  errorMessage?: string | null;
  retryCount: number;
  idempotencyKey: string;
  createdAt: string;
  updatedAt: string;
  campaign?: {
    subject: string;
    delayBetweenEmailsMs?: number;
    hourlyLimit?: number;
  };
}

export interface Pagination {
  total: number;
  page: number;
  totalPages: number;
}

export interface DashboardStats {
  stats: {
    scheduled: number;
    rateLimited: number;
    sent: number;
    failed: number;
    totalCampaigns: number;
  };
  queue: {
    redisHealthy: boolean;
    waitingJobs: number;
    delayedJobs: number;
  };
}

export interface SchedulePayload {
  subject: string;
  body: string;
  recipientEmails: string[];
  startTime?: string;
  delayBetweenEmailsMs: number;
  hourlyLimit: number;
  senderEmail?: string;
}
