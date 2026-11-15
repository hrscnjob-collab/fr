import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api';

/* ------------------------------ shared types ------------------------------ */

export interface FeederStats {
  total: number;
  complete: number;
  incomplete: number;
}

export interface FeederWorkerRow {
  id: string;
  userId: string;
  name?: string | null;
  phone?: string | null;
  city?: string | null;
  state?: string | null;
  profileComplete: boolean;
  createdAt: string;
  updatedAt: string;
  user?: { email?: string | null; phone?: string | null };
}

/** Raw worker profile as returned by the backend (feeder edit screen). */
export interface FeederWorkerFull {
  id: string;
  userId: string;
  name?: string | null;
  phone?: string | null;
  alternatePhone?: string | null;
  dob?: string | null;
  gender?: string | null;
  maritalStatus?: string | null;
  category?: string | null;
  state?: string | null;
  city?: string | null;
  currentLocality?: string | null;
  headline?: string | null;
  summary?: string | null;
  totalExperienceMonths?: number;
  expectedSalaryMin?: number | null;
  expectedSalaryMax?: number | null;
  jobType?: string | null;
  availability?: string | null;
  workingStatus?: string | null;
  noticePeriodDays?: number | null;
  jobPreference?: string | null;
  isFresher?: boolean;
  profileComplete?: boolean;
  resumeUrl?: string | null;
  user?: { email?: string | null; phone?: string | null };
  education?: {
    id: string;
    qualificationId: number;
    qualification?: { id: number; name: string; level?: string };
    institute?: string | null;
    passoutYear?: number | null;
    score?: string | null;
  }[];
  experience?: {
    id: string;
    companyName: string;
    jobTitle: string;
    fromDate: string;
    toDate?: string | null;
    isCurrent?: boolean;
    description?: string | null;
  }[];
  skills?: { skill: { id: number; name: string } }[];
  preferredIndustries?: { industry: { id: number; name: string } }[];
  preferredDepartments?: { department: { id: number; name: string } }[];
  preferredJobRoles?: { jobRole: { id: number; name: string } }[];
}

export interface AdminFeeder {
  id: string;
  userId: string;
  name: string;
  email: string;
  isActive: boolean;
  createdAt: string;
  user: { id: string; email?: string | null; phone?: string | null; isActive: boolean };
  _count: { workers: number };
  stats?: FeederStats;
}

export interface AdminFeederStats extends FeederStats {
  feeder: AdminFeeder;
  byDate: { date: string; count: number }[];
}

/* ------------------------------- feeder panel ------------------------------ */

export const feederApi = {
  stats: () => apiGet<FeederStats>('/feeder/stats'),
  workers: (params?: { status?: 'complete' | 'incomplete'; q?: string }) =>
    apiGet<FeederWorkerRow[]>('/feeder/workers', { params }),
  worker: (id: string) => apiGet<FeederWorkerFull>(`/feeder/workers/${id}`),
  createWorker: (data: Record<string, unknown>) =>
    apiPost<FeederWorkerFull>('/feeder/workers', data),
  updateWorker: (id: string, data: Record<string, unknown>) =>
    apiPatch<FeederWorkerFull>(`/feeder/workers/${id}`, data),
  deleteResume: (id: string) => apiDelete(`/feeder/workers/${id}/resume`),
  addEducation: (id: string, data: Record<string, unknown>) =>
    apiPost(`/feeder/workers/${id}/education`, data),
  deleteEducation: (id: string, eduId: string) =>
    apiDelete(`/feeder/workers/${id}/education/${eduId}`),
  addExperience: (id: string, data: Record<string, unknown>) =>
    apiPost(`/feeder/workers/${id}/experience`, data),
  deleteExperience: (id: string, expId: string) =>
    apiDelete(`/feeder/workers/${id}/experience/${expId}`),
};

/* -------------------------------- admin side ------------------------------- */

export const adminFeederApi = {
  list: () => apiGet<AdminFeeder[]>('/admin/feeders'),
  create: (data: { name: string; email: string; phone?: string; password: string }) =>
    apiPost<AdminFeeder>('/admin/feeders', data),
  update: (id: string, data: { name?: string; email?: string; phone?: string }) =>
    apiPatch<AdminFeeder>(`/admin/feeders/${id}`, data),
  remove: (id: string) => apiDelete<{ deleted: boolean }>(`/admin/feeders/${id}`),
  setActive: (id: string, active: boolean) =>
    apiPatch(`/admin/feeders/${id}/${active ? 'reactivate' : 'deactivate'}`),
  resetPassword: (id: string, newPassword: string) =>
    apiPatch(`/admin/feeders/${id}/password`, { newPassword }),
  stats: (id: string) => apiGet<AdminFeederStats>(`/admin/feeders/${id}/stats`),
  workers: (id: string, date?: string) =>
    apiGet<FeederWorkerRow[]>(`/admin/feeders/${id}/workers`, { params: date ? { date } : undefined }),
};