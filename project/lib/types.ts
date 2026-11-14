export type UserRole = 'worker' | 'recruiter' | 'admin' | 'feeder';

export type ApplicationStatus =
  | 'applied'
  | 'accepted'
  | 'rejected'
  | 'withdrawn'
  | 'shortlisted'
  | 'notshortlisted'
  | 'not_shortlisted'
  | 'selected_for_interview'
  | 'interview'
  | 'resume_viewed';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  avatarUrl?: string;
  company?: string;
  designation?: string;
  hasProfile?: boolean;
  firstName?: string;
  lastName?: string;
  /** true while the account still uses its default password (feeder-created workers). */
  mustChangePassword?: boolean;
}

export interface Job {
  id: string;
  title: string;
  companyId: string;
  companyName: string;
  companyLogo: string;
  industry: string;
  department?: string;
  departmentName?: string;
  location: string;
  locality?: string;
  workType: 'remote' | 'hybrid' | 'onsite';
  jobType: 'full-time' | 'part-time' | 'contract' | 'internship';
  shift: 'day' | 'night' | 'rotational';
  salaryMin: number;
  salaryMax: number;
  wagePeriod?: 'monthly' | 'annual' | 'daily';
  experienceMin: number;
  experienceMax: number;
  minExperienceMonths?: number;
  maxExperienceMonths?: number | null;
  industries?: string[];
  industryIds?: number[];
  functions?: string[];
  functionIds?: number[];
  workingDays?: number;
  freshersOnly?: boolean;
  genderPreference?: 'MALE' | 'FEMALE' | 'ANY';
  gender?: string;
  workingStatus?: string;
  benefitNames?: string[];
  assetNames?: string[];
  openings: number;
  skills: string[];
  qualifications?: string[];
  languages?: string[];
  highlights?: string[];
  description: string;
  responsibilities: string[];
  requirements: string[];
  benefits: string[];
  postedAt: string;
  recruiterId: string;
  recruiterName: string;
  recruiterPhone?: string;
  recruiterEmail?: string;
  poster?: {
    id: string;
    email: string;
    phone?: string | null;
    recruiter?: {
      id?: string;
      name?: string;
      email?: string;
    } | null;
  };
  status: 'draft' | 'published' | 'closed';
  isFresherFriendly: boolean;
}

export interface JobFilters {
  keyword?: string;
  location?: string;
  industry?: string;
  jobRole?: string;
  salaryMin?: number;
  salaryMax?: number;
  experienceMin?: number;
  experienceMax?: number;
  shift?: string;
  jobType?: string;
  workFromHome?: boolean;
  freshers?: boolean;
  sortBy?: 'relevance' | 'latest' | 'salary_high' | 'salary_low';
  page?: number;
  limit?: number;
}

export interface Application {
  id: string;
  jobId: string;
  job: Job;
  workerId: string;
  workerName: string;
  workerAvatar?: string;
  status: ApplicationStatus;
  appliedAt: string;
  resumeUrl?: string;
  coverLetter?: string;
  timeline: ApplicationTimelineEvent[];
  workerCity?: string;
  workerExperienceYears?: number;
  workerHeadline?: string;
  workerProfile?: WorkerProfile;
}

export interface ApplicationTimelineEvent {
  id: string;
  status: ApplicationStatus;
  label: string;
  description?: string;
  timestamp: string;
  actor: string;
}

export interface WorkerLanguageDetail {
  id?: number;
  name: string;
  proficiency?: string;
}

export interface WorkerProfile {
  id: string;
  userId: string;
  fullName: string;
  name?: string;
  email: string;
  phone: string;
  alternatePhone?: string;
  department?: string;
  departmentName?: string;
  departmentId?: number;
  avatarUrl?: string;
  profilePhotoUrl?: string;
  resumeUrl?: string;
  headline: string;
  bio: string;
  summary?: string;
  totalExperienceMonths?: number;
  education: Education[];
  experience: WorkExperience[];
  skills: string[];
  languages: string[];
  languageIds: number[];
  languageDetails?: WorkerLanguageDetail[];
  preferredIndustries: string[];
  preferredLocations: string[];
  preferredLocationDetails?: { id: number; label: string }[];
  availability: 'immediate' | '15-days' | '30-days' | '60-days' | string;
  expectedSalaryMin: number;
  expectedSalaryMax: number;
  experienceYears: number;
  city?: string;
  state?: string;
  locality?: string;
  profileCompletion: number;
  // New fields from API v2
  dob?: string;
  maritalStatus?: 'single' | 'married' | 'divorced' | 'widowed' | string;
  category?: 'GEN' | 'OBC' | 'SC_ST' | string;
  jobPreference?: string;
  isFresher?: boolean;
  workingStatus?: 'SERVING_NOTICE' | 'WORKING' | 'NOT_WORKING' | 'IMMEDIATE_JOINER' | string;
  noticePeriodDays?: number;
  preferredIndustryIds?: number[];
  preferredDepartmentIds?: number[];
  preferredDepartments?: string[];
  preferredJobRoleIds?: number[];
  preferredJobRoles?: string[];
  preferredLocationIds?: number[];
}

export interface Education {
  id: string;
  degree: string;
  institution: string;
  field: string;
  startYear: number;
  endYear: number;
  qualificationId?: number;
  level?: string;
}

export interface WorkExperience {
  id: string;
  company: string;
  designation: string;
  startDate: string;
  endDate?: string;
  current: boolean;
  description: string;
  industry?: string;
  industryId?: number;
  department?: string;
  departmentId?: number;
}

export interface RecruiterStats {
  jobsPosted: number;
  totalApplications: number;
  interviewsScheduled: number;
  hiredCount: number;
  hiringRate: number;
  activeJobs: number;
  draftJobs: number;
  closedJobs: number;
}

export interface AdminStats {
  totalRecruiters: number;
  totalWorkers: number;
  totalJobs: number;
  totalApplications: number;
  activeRecruiters: number;
  inactiveRecruiters: number;
  industries: number;
  locations: number;
  skills: number;
  jobRoles: number;
  languages: number;
  qualifications: number;
}

export interface MasterDataItem {
  id: string;
  name: string;
  count?: number;
  createdAt: string;
  status: 'active' | 'inactive';
  state?: string;
  city?: string;
  locality?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  createdAt: string;
  link?: string;
}