import axios from 'axios';
import { DashboardStats, EmailJob, Pagination, SchedulePayload, User } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Inject Auth Token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('reachinbox_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  loginWithGoogle: async (credential?: string, userInfo?: any) => {
    const res = await api.post<{ token: string; user: User }>('/auth/google', { credential, userInfo });
    return res.data;
  },
  loginWithDemo: async () => {
    const res = await api.post<{ token: string; user: User }>('/auth/demo');
    return res.data;
  },
  getMe: async () => {
    const res = await api.get<{ user: User }>('/auth/me');
    return res.data;
  },
};

export const emailApi = {
  scheduleCampaign: async (payload: SchedulePayload) => {
    const res = await api.post<{ message: string; campaignId: string; scheduledCount: number }>('/emails/schedule', payload);
    return res.data;
  },
  getScheduledEmails: async (search = '', page = 1) => {
    const res = await api.get<{ data: EmailJob[]; pagination: Pagination }>('/emails/scheduled', {
      params: { search, page },
    });
    return res.data;
  },
  getSentEmails: async (search = '', status = '', page = 1) => {
    const res = await api.get<{ data: EmailJob[]; pagination: Pagination }>('/emails/sent', {
      params: { search, status, page },
    });
    return res.data;
  },
  getStats: async () => {
    const res = await api.get<DashboardStats>('/emails/stats');
    return res.data;
  },
};
