import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from '@/lib/api';
import type { FeederStats, FeederWorkerFull, FeederWorkerRow } from '@/lib/feeder-api';

/* ------------------------------ shared types ------------------------------ */

export interface MisStats extends FeederStats {
  withNotes: number;
}

/** A row of the recruiter's MIS list: same as the feeder row plus the private note. */
export interface MisWorkerRow extends FeederWorkerRow {
  note?: string | null;
}

export interface MisNote {
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface MisWorkerFull extends FeederWorkerFull {
  /** Recruiter-only note. Never returned by any worker-facing endpoint. */
  recruiterNote?: MisNote | null;
}

/* ----------------------------- recruiter panel ---------------------------- */
// Same shape as feederApi, pointed at /mis/* (recruiter role), plus the note.

export const misApi = {
  stats: () => apiGet<MisStats>('/mis/stats'),
  workers: (params?: { status?: 'complete' | 'incomplete'; q?: string }) =>
    apiGet<MisWorkerRow[]>('/mis/workers', { params }),
  worker: (id: string) => apiGet<MisWorkerFull>(`/mis/workers/${id}`),
  createWorker: (data: Record<string, unknown>) =>
    apiPost<MisWorkerFull>('/mis/workers', data),
  updateWorker: (id: string, data: Record<string, unknown>) =>
    apiPatch<MisWorkerFull>(`/mis/workers/${id}`, data),
  /** Create or edit the private note. An empty string removes it. */
  saveNote: (id: string, note: string) =>
    apiPut<MisNote | null>(`/mis/workers/${id}/note`, { note }),
  deleteResume: (id: string) => apiDelete(`/mis/workers/${id}/resume`),
  addEducation: (id: string, data: Record<string, unknown>) =>
    apiPost(`/mis/workers/${id}/education`, data),
  deleteEducation: (id: string, eduId: string) =>
    apiDelete(`/mis/workers/${id}/education/${eduId}`),
  addExperience: (id: string, data: Record<string, unknown>) =>
    apiPost(`/mis/workers/${id}/experience`, data),
  deleteExperience: (id: string, expId: string) =>
    apiDelete(`/mis/workers/${id}/experience/${expId}`),
};

/* ------------------------- admin: recruiter reports ------------------------ */

export interface RecruiterReportRow {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  isActive: boolean;
  jobsInRange: number;
  profilesInRange: number;
  jobsTotal: number;
  profilesTotal: number;
  notesTotal: number;
  lastActivityAt?: string | null;
}

export interface RecruiterReportOverview {
  from: string | null;
  to: string | null;
  totals: { recruiters: number; jobsInRange: number; profilesInRange: number };
  recruiters: RecruiterReportRow[];
}

export interface ReportJob {
  id: string;
  title: string;
  industry?: string | null;
  location?: string | null;
  status: string;
  headcountRequired: number;
  headcountFilled: number;
  minExperienceMonths: number;
  maxExperienceMonths?: number | null;
  freshersOnly: boolean;
  applications: number;
  createdAt: string;
}

export interface ReportProfile {
  id: string;
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  city?: string | null;
  state?: string | null;
  profileComplete: boolean;
  note?: string | null;
  noteUpdatedAt?: string | null;
  createdAt: string;
}

export interface RecruiterActivity {
  recruiter: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
    isActive: boolean;
    createdAt: string;
  };
  from: string | null;
  to: string | null;
  totals: {
    jobsInRange: number;
    profilesInRange: number;
    notesInRange: number;
    jobsTotal: number;
    profilesTotal: number;
  };
  /** Newest day first; dates are India-time YYYY-MM-DD. */
  days: { date: string; jobs: ReportJob[]; profiles: ReportProfile[] }[];
}

export const recruiterReportApi = {
  overview: (params?: { from?: string; to?: string }) =>
    apiGet<RecruiterReportOverview>('/admin/recruiter-reports', { params }),
  activity: (recruiterId: string, params?: { from?: string; to?: string }) =>
    apiGet<RecruiterActivity>(`/admin/recruiter-reports/${recruiterId}`, { params }),
};