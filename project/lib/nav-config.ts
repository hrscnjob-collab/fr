import { LayoutDashboard, Search, FileText, User, Briefcase, Bell, UserPlus, Users } from 'lucide-react';
import { NavItem } from '@/components/dashboard-sidebar';

export const workerNavItems: NavItem[] = [
  { label: 'Dashboard', href: '/worker/dashboard', icon: LayoutDashboard },
  { label: 'Find Jobs', href: '/worker/jobs', icon: Search },
  { label: 'Applications', href: '/worker/applications', icon: FileText },
  { label: 'My Profile', href: '/worker/profile', icon: User },
];

export const recruiterNavItems: NavItem[] = [
  { label: 'Dashboard', href: '/recruiter/dashboard', icon: LayoutDashboard },
  { label: 'Jobs', href: '/recruiter/jobs', icon: Briefcase },
  { label: 'Applications', href: '/recruiter/applications', icon: FileText },
  { label: 'Candidate Search', href: '/recruiter/workers', icon: Search },
];

export const adminNavItems: NavItem[] = [
  { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Recruiters', href: '/admin/recruiters', icon: User },
  { label: 'Feeders', href: '/admin/feeders', icon: UserPlus },
  { label: 'Candidates', href: '/admin/workers', icon: Briefcase },
  { label: 'Applications', href: '/admin/applications', icon: FileText },
  { label: 'Jobs', href: '/admin/jobs', icon: Briefcase },
  { label: 'Master Data', href: '/admin/master-data', icon: FileText },
  { label: 'Notifications', href: '/admin/notifications', icon: Bell },
];

export const feederNavItems: NavItem[] = [
  { label: 'Dashboard', href: '/feeder/dashboard', icon: LayoutDashboard },
  { label: 'Worker Profiles', href: '/feeder/workers', icon: Users },
  { label: 'Add Worker', href: '/feeder/workers/new', icon: UserPlus },
];