'use client';

import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft, ExternalLink, FileText, Loader2, Lock, Save, Trash2, Undo2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/page-header';
import { feederApi } from '@/lib/feeder-api';
import { misApi, MisWorkerFull } from '@/lib/mis-api';
import { formatDateTime } from '@/lib/format';
import { masterDataApi, workerApi, BackendLocation, BackendLookup } from '@/lib/scn-api';
import { getApiErrorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { UploadDropzone } from '@/utils/uploadthing';
import { cn } from '@/lib/utils';

/* -------------------------------------------------------------------------- */
/*  Form model                                                                */
/* -------------------------------------------------------------------------- */

const FIELDS = [
  'name', 'phone', 'email', 'alternatePhone', 'dob', 'gender', 'maritalStatus', 'category',
  'state', 'city', 'locality',
  'isFresher', 'totalExperienceMonths',
  'skills', 'jobRoles', 'industries', 'departments', 'headline', 'summary',
  'expectedSalaryMin', 'expectedSalaryMax', 'jobType', 'availability', 'workingStatus', 'noticePeriodDays', 'jobPreference',
  'note',
] as const;
type FieldKey = (typeof FIELDS)[number];
type FormState = Record<FieldKey, string>;

const EMPTY_FORM = Object.fromEntries(FIELDS.map((f) => [f, ''])) as FormState;
EMPTY_FORM.isFresher = 'false';

const EMPTY_EDU = { qualificationId: '', institute: '', passoutYear: '', score: '' };
const EMPTY_EXP = { companyName: '', jobTitle: '', fromDate: '', toDate: '', isCurrent: false, description: '' };
type EduDraft = typeof EMPTY_EDU;
type ExpDraft = typeof EMPTY_EXP;

interface StepDef { key: string; label: string; fields: readonly FieldKey[] }
const STEPS: StepDef[] = [
  { key: 'personal', label: 'Personal', fields: ['name', 'phone', 'email', 'alternatePhone', 'dob', 'gender', 'maritalStatus', 'category'] },
  { key: 'location', label: 'Location', fields: ['state', 'city', 'locality'] },
  { key: 'education', label: 'Education', fields: [] },
  { key: 'experience', label: 'Experience', fields: ['isFresher', 'totalExperienceMonths'] },
  { key: 'skills', label: 'Skills & Preferences', fields: ['skills', 'jobRoles', 'industries', 'departments', 'headline', 'summary'] },
  { key: 'resume', label: 'Resume', fields: [] },
  { key: 'job', label: 'Job Details', fields: ['expectedSalaryMin', 'expectedSalaryMax', 'jobType', 'availability', 'workingStatus', 'noticePeriodDays', 'jobPreference'] },
];
// Recruiter (MIS) only: a private note that the worker never sees.
const NOTE_STEP: StepDef = { key: 'note', label: 'Note', fields: ['note'] };
const MAX_NOTE = 2000;

/** The same form serves the feeder panel and the recruiter MIS panel. */
export type WorkerFormVariant = 'feeder' | 'recruiter';
const VARIANTS = {
  feeder: {
    api: feederApi,
    base: '/feeder/workers',
    keyPrefix: 'feeder',
    uploader: 'feederResumeUploader',
    steps: STEPS,
  },
  recruiter: {
    api: misApi,
    base: '/recruiter/mis',
    keyPrefix: 'mis',
    uploader: 'recruiterResumeUploader',
    steps: [...STEPS, NOTE_STEP],
  },
} as const;

const csv = (items?: (string | undefined)[]) => (items ?? []).filter(Boolean).join(', ');
const splitCsv = (value: string) =>
  Array.from(new Set(value.split(/[,\n]/).map((v) => v.trim()).filter(Boolean)));

function fromServer(w: MisWorkerFull): FormState {
  return {
    ...EMPTY_FORM,
    name: w.name ?? '',
    phone: w.user?.phone ?? w.phone ?? '',
    email: w.user?.email ?? '',
    alternatePhone: w.alternatePhone ?? '',
    dob: w.dob ? w.dob.slice(0, 10) : '',
    gender: w.gender ?? '',
    maritalStatus: w.maritalStatus ?? '',
    category: w.category ?? '',
    state: w.state ?? '',
    city: w.city ?? '',
    locality: w.currentLocality ?? '',
    isFresher: w.isFresher ? 'true' : 'false',
    totalExperienceMonths: w.totalExperienceMonths ? String(w.totalExperienceMonths) : '',
    skills: csv((w.skills ?? []).map((s) => s.skill?.name)),
    jobRoles: csv((w.preferredJobRoles ?? []).map((s) => s.jobRole?.name)),
    industries: csv((w.preferredIndustries ?? []).map((s) => s.industry?.name)),
    departments: csv((w.preferredDepartments ?? []).map((s) => s.department?.name)),
    headline: w.headline ?? '',
    summary: w.summary ?? '',
    expectedSalaryMin: w.expectedSalaryMin ? String(w.expectedSalaryMin) : '',
    expectedSalaryMax: w.expectedSalaryMax ? String(w.expectedSalaryMax) : '',
    jobType: w.jobType ?? '',
    availability: w.availability ?? '',
    workingStatus: w.workingStatus ?? '',
    noticePeriodDays: w.noticePeriodDays ? String(w.noticePeriodDays) : '',
    jobPreference: w.jobPreference ?? '',
    note: w.recruiterNote?.note ?? '',
  };
}

/** Builds the API payload for one step. Empty fields are simply skipped. */
function buildPayload(step: string, f: FormState): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const put = (key: string, value: unknown) => {
    if (value !== '' && value !== undefined && value !== null && !(typeof value === 'number' && Number.isNaN(value))) out[key] = value;
  };
  switch (step) {
    case 'personal':
      put('name', f.name.trim()); put('phone', f.phone.trim()); put('email', f.email.trim());
      put('alternatePhone', f.alternatePhone.trim()); put('dob', f.dob); put('gender', f.gender);
      put('maritalStatus', f.maritalStatus); put('category', f.category);
      break;
    case 'location':
      put('state', f.state); put('city', f.city); put('locality', f.locality);
      break;
    case 'experience':
      out.isFresher = f.isFresher === 'true';
      put('totalExperienceMonths', f.totalExperienceMonths ? Number(f.totalExperienceMonths) : '');
      break;
    case 'skills':
      out.skillNames = splitCsv(f.skills);
      out.jobRoleNames = splitCsv(f.jobRoles);
      out.industryNames = splitCsv(f.industries);
      out.departmentNames = splitCsv(f.departments);
      put('headline', f.headline.trim()); put('summary', f.summary.trim());
      break;
    case 'job':
      put('expectedSalaryMin', f.expectedSalaryMin ? Number(f.expectedSalaryMin) : '');
      put('expectedSalaryMax', f.expectedSalaryMax ? Number(f.expectedSalaryMax) : '');
      put('jobType', f.jobType); put('availability', f.availability); put('workingStatus', f.workingStatus);
      put('noticePeriodDays', f.noticePeriodDays ? Number(f.noticePeriodDays) : '');
      put('jobPreference', f.jobPreference.trim());
      break;
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Small helpers                                                             */
/* -------------------------------------------------------------------------- */

function Field({ label, children, hint, className }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <div className={cn('space-y-2', className)}>
      <Label>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Choice({ value, onChange, options, placeholder }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; placeholder: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent>
        {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

const GENDERS = [{ value: 'MALE', label: 'Male' }, { value: 'FEMALE', label: 'Female' }, { value: 'OTHER', label: 'Other' }];
const MARITAL = [{ value: 'SINGLE', label: 'Single' }, { value: 'MARRIED', label: 'Married' }, { value: 'DIVORCED', label: 'Divorced' }];
const CATEGORIES = [{ value: 'GEN', label: 'General' }, { value: 'OBC', label: 'OBC' }, { value: 'SC_ST', label: 'SC / ST' }];
const JOB_TYPES = [{ value: 'full_time', label: 'Full time' }, { value: 'part_time', label: 'Part time' }, { value: 'contract', label: 'Contract' }];
const AVAILABILITY = [{ value: 'immediate', label: 'Immediate' }, { value: 'within_15_days', label: 'Within 15 days' }, { value: 'within_30_days', label: 'Within 30 days' }];
const WORKING = [
  { value: 'WORKING', label: 'Currently working' }, { value: 'NOT_WORKING', label: 'Not working' },
  { value: 'SERVING_NOTICE', label: 'Serving notice period' }, { value: 'IMMEDIATE_JOINER', label: 'Immediate joiner' },
];
const LEVEL_ORDER = ['TEN', 'TWELVE', 'DIPLOMA', 'GRADUATE', 'POST_GRADUATE', 'ANY'];
const LEVEL_LABEL: Record<string, string> = { TEN: '10th', TWELVE: '12th', DIPLOMA: 'Diploma', GRADUATE: 'Graduate', POST_GRADUATE: 'Post graduate', ANY: 'Other' };

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

export function WorkerForm({ workerId, variant = 'feeder' }: { workerId?: string; variant?: WorkerFormVariant }) {
  const cfg = VARIANTS[variant];
  const api = cfg.api;
  const STEP_LIST: StepDef[] = [...cfg.steps];
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isNew = !workerId;
  const draftKey = `${cfg.keyPrefix}-draft:${user?.id ?? 'anon'}:${workerId ?? 'new'}`;

  const [stepIndex, setStepIndex] = useState(0);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saved, setSaved] = useState<FormState>(EMPTY_FORM); // last state known to be on the server
  const [eduDraft, setEduDraft] = useState<EduDraft>(EMPTY_EDU);
  const [expDraft, setExpDraft] = useState<ExpDraft>(EMPTY_EXP);
  const [busy, setBusy] = useState(false);
  const [restored, setRestored] = useState(false);
  const [replacingResume, setReplacingResume] = useState(false);
  const hydrated = useRef(false);

  const workerQuery = useQuery<MisWorkerFull>({
    queryKey: [`${cfg.keyPrefix}-worker`, workerId],
    queryFn: () => api.worker(workerId!),
    enabled: !isNew,
  });
  const worker: MisWorkerFull | undefined = workerQuery.data;

  /* ---------- hydrate: server data first, then any unsaved local draft ---------- */
  useEffect(() => {
    if (hydrated.current || !user) return;
    if (!isNew && !worker) return;
    hydrated.current = true;

    const base = worker ? fromServer(worker) : EMPTY_FORM;
    setSaved(base);
    let next = base;
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const draft = JSON.parse(raw) as { form?: Partial<FormState>; edu?: EduDraft; exp?: ExpDraft };
        const merged = { ...base, ...(draft.form ?? {}) } as FormState;
        const changed = FIELDS.some((k) => merged[k] !== base[k]) ||
          Boolean(draft.edu && JSON.stringify(draft.edu) !== JSON.stringify(EMPTY_EDU)) ||
          Boolean(draft.exp && JSON.stringify(draft.exp) !== JSON.stringify(EMPTY_EXP));
        if (changed) {
          next = merged;
          if (draft.edu) setEduDraft(draft.edu);
          if (draft.exp) setExpDraft(draft.exp);
          setRestored(true);
        }
      }
    } catch { /* storage unavailable or corrupt draft: ignore */ }
    setForm(next);
  }, [user, isNew, worker, draftKey]);

  /* ---------- keep everything typed-but-unsaved in the browser ---------- */
  useEffect(() => {
    if (!hydrated.current) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify({ form, edu: eduDraft, exp: expDraft }));
    } catch { /* ignore */ }
  }, [form, eduDraft, expDraft, draftKey]);

  const clearDraft = () => { try { localStorage.removeItem(draftKey); } catch { /* ignore */ } };

  const set = (key: FieldKey, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const dirtyStep = (s: StepDef) => s.fields.some((k) => form[k] !== saved[k]) ||
    (s.key === 'education' && JSON.stringify(eduDraft) !== JSON.stringify(EMPTY_EDU)) ||
    (s.key === 'experience' && JSON.stringify(expDraft) !== JSON.stringify(EMPTY_EXP));
  const anyDirty = STEP_LIST.some(dirtyStep);

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => { if (anyDirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [anyDirty]);

  const discardDraft = () => {
    clearDraft();
    setForm(saved);
    setEduDraft(EMPTY_EDU);
    setExpDraft(EMPTY_EXP);
    setRestored(false);
  };

  /* ---------- master data ---------- */
  const statesQuery = useQuery<string[]>({ queryKey: ['master', 'locations', 'states'], queryFn: () => masterDataApi.getStates() });
  const citiesQuery = useQuery<string[]>({
    queryKey: ['master', 'locations', 'cities', form.state],
    queryFn: () => masterDataApi.getCities(form.state),
    enabled: Boolean(form.state),
  });
  const localitiesQuery = useQuery<BackendLocation[]>({
    queryKey: ['master', 'locations', 'localities', form.city, form.state],
    queryFn: () => masterDataApi.getLocalities(form.city, form.state),
    enabled: Boolean(form.city && form.state),
  });
  const qualQuery = useQuery<Record<string, BackendLookup[]>>({ queryKey: ['master', 'qualifications-grouped'], queryFn: () => workerApi.getQualificationsGrouped() });
  const qualOptions = useMemo(() => {
    const grouped: Record<string, BackendLookup[]> = qualQuery.data ?? {};
    const levels = [...LEVEL_ORDER.filter((l) => grouped[l]), ...Object.keys(grouped).filter((l) => !LEVEL_ORDER.includes(l))];
    return levels.flatMap((level) => (grouped[level] ?? []).map((q) => ({ value: String(q.id), label: `${LEVEL_LABEL[level] ?? level} — ${q.name}` })));
  }, [qualQuery.data]);

  const states: string[] = statesQuery.data ?? [];
  const cities: string[] = citiesQuery.data ?? [];
  const localities: BackendLocation[] = localitiesQuery.data ?? [];

  /* ---------- saving ---------- */
  const refreshWorker = async () => {
    await queryClient.invalidateQueries({ queryKey: [`${cfg.keyPrefix}-worker`, workerId] });
    queryClient.invalidateQueries({ queryKey: [`${cfg.keyPrefix}-workers`] });
    queryClient.invalidateQueries({ queryKey: [`${cfg.keyPrefix}-stats`] });
  };

  const markSaved = (step: StepDef) => setSaved((s) => ({ ...s, ...Object.fromEntries(step.fields.map((k) => [k, form[k]])) } as FormState));

  const saveStep = async (step: StepDef) => {
    // Cross-field checks first, so the feeder gets a clear message.
    if (step.key === 'personal' && isNew && !form.phone.trim() && !form.email.trim()) {
      return toast.error('Enter the worker\'s mobile number or email to create the profile');
    }
    if (step.key === 'location') {
      const filled = [form.state, form.city, form.locality].filter(Boolean).length;
      if (filled === 0) return toast.info('Nothing to save on this page');
      if (filled !== 3) return toast.error('Select state, city and locality together (or leave all three empty)');
    }
    if (step.key === 'job' && form.workingStatus === 'SERVING_NOTICE' && !(Number(form.noticePeriodDays) > 0)) {
      return toast.error('Enter the notice period in days');
    }

    // The recruiter-only note has its own endpoint; an empty note removes it.
    if (step.key === 'note') {
      setBusy(true);
      try {
        const trimmed = form.note.trim();
        await misApi.saveNote(workerId!, trimmed);
        setForm((f) => ({ ...f, note: trimmed }));
        setSaved((s) => ({ ...s, note: trimmed }));
        await refreshWorker();
        toast.success(trimmed ? 'Note saved' : 'Note removed');
      } catch (error) {
        toast.error(getApiErrorMessage(error, 'Could not save note'));
      } finally {
        setBusy(false);
      }
      return;
    }

    setBusy(true);
    try {
      const payload = buildPayload(step.key, form);
      if (isNew) {
        const created = await api.createWorker(payload);
        clearDraft();
        queryClient.invalidateQueries({ queryKey: [`${cfg.keyPrefix}-workers`] });
        queryClient.invalidateQueries({ queryKey: [`${cfg.keyPrefix}-stats`] });
        toast.success(form.email.trim() ? 'Profile created. A welcome email was sent to the worker.' : 'Profile created. Worker can log in with their mobile number (password = mobile number).');
        router.replace(`${cfg.base}/${created.id}`);
        return;
      }
      await api.updateWorker(workerId!, payload);
      markSaved(step);
      await refreshWorker();
      toast.success(`${step.label} saved`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Could not save'));
    } finally {
      setBusy(false);
    }
  };

  const addEducation = async () => {
    if (!eduDraft.qualificationId) return toast.error('Select a qualification');
    setBusy(true);
    try {
      await api.addEducation(workerId!, {
        qualificationId: Number(eduDraft.qualificationId),
        institute: eduDraft.institute.trim() || undefined,
        passoutYear: eduDraft.passoutYear ? Number(eduDraft.passoutYear) : undefined,
        score: eduDraft.score.trim() || undefined,
      });
      setEduDraft(EMPTY_EDU);
      await refreshWorker();
      toast.success('Education added');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Could not add education'));
    } finally { setBusy(false); }
  };

  const addExperience = async () => {
    if (!expDraft.companyName.trim() || !expDraft.jobTitle.trim() || !expDraft.fromDate) {
      return toast.error('Company, job title and start date are needed for an experience entry');
    }
    setBusy(true);
    try {
      await api.addExperience(workerId!, {
        companyName: expDraft.companyName.trim(),
        jobTitle: expDraft.jobTitle.trim(),
        fromDate: expDraft.fromDate,
        toDate: expDraft.isCurrent ? undefined : expDraft.toDate || undefined,
        isCurrent: expDraft.isCurrent,
        description: expDraft.description.trim() || undefined,
      });
      setExpDraft(EMPTY_EXP);
      setForm((f) => ({ ...f, isFresher: 'false' }));
      setSaved((s) => ({ ...s, isFresher: 'false' }));
      await refreshWorker();
      toast.success('Experience added');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Could not add experience'));
    } finally { setBusy(false); }
  };

  const removeResume = async () => {
    setBusy(true);
    try {
      await api.deleteResume(workerId!);
      setReplacingResume(false);
      await refreshWorker();
      toast.success('Resume removed');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Could not remove resume'));
    } finally { setBusy(false); }
  };

  const removeItem = async (kind: 'edu' | 'exp', id: string) => {
    setBusy(true);
    try {
      if (kind === 'edu') await api.deleteEducation(workerId!, id);
      else await api.deleteExperience(workerId!, id);
      await refreshWorker();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Could not delete'));
    } finally { setBusy(false); }
  };

  /* ---------- render ---------- */
  if (!isNew && workerQuery.isLoading) {
    return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }
  if (!isNew && workerQuery.isError) {
    return <Card className="p-8 text-center text-sm text-muted-foreground">Could not load this profile. It may not belong to you. <Link href={cfg.base} className="text-primary underline">Back to list</Link></Card>;
  }

  const step = STEP_LIST[stepIndex];
  const locked = (s: StepDef) => isNew && s.key !== 'personal';
  const SaveButton = ({ label }: { label?: string }) => (
    <Button onClick={() => saveStep(step)} disabled={busy} className="gap-2">
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
      {label ?? (isNew && step.key === 'personal' ? 'Create profile' : step.key === 'note' ? 'Save note' : 'Save')}
    </Button>
  );

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1"><Link href={cfg.base}><ArrowLeft className="h-4 w-4" />{variant === 'recruiter' ? 'MIS profiles' : 'Worker profiles'}</Link></Button>

      <PageHeader
        title={isNew ? 'Add Worker' : form.name || saved.name || 'Edit Worker'}
        description={isNew ? 'Enter the worker\'s mobile number or email, then save to create the profile. You can fill the other pages afterwards — any page can be skipped.' : 'Each page has its own Save button. Anything you type but do not save is kept on this device until you save or discard it.'}
        action={!isNew && <Badge variant="outline" className={cn(worker?.profileComplete ? 'border-success/20 bg-success/5 text-success' : 'border-warning/30 bg-warning/10 text-warning')}>{worker?.profileComplete ? 'Complete' : 'Incomplete'}</Badge>}
      />

      {restored && (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-warning/40 bg-warning/5 p-4 text-sm">
          <span>Unsaved details from your last visit were restored. Review and save them.</span>
          <Button size="sm" variant="outline" className="gap-1" onClick={discardDraft}><Undo2 className="h-3.5 w-3.5" />Discard unsaved</Button>
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        {STEP_LIST.map((s, i) => (
          <Button key={s.key} size="sm" variant={i === stepIndex ? 'default' : 'outline'} disabled={locked(s)} onClick={() => setStepIndex(i)} className="gap-2">
            {locked(s) && <Lock className="h-3 w-3" />}
            {i + 1}. {s.label}
            {dirtyStep(s) && <span className="h-2 w-2 rounded-full bg-warning" title="Unsaved changes" />}
          </Button>
        ))}
      </div>

      <Card className="space-y-6 p-5 sm:p-6">
        {dirtyStep(step) && <p className="text-xs font-medium text-warning">You have unsaved changes on this page.</p>}

        {step.key === 'personal' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name"><Input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Worker's full name" /></Field>
            <Field label="Mobile number" hint="Used as the worker's login username and first password."><Input type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="9876543210" /></Field>
            <Field label="Email" hint="If given, a welcome email with the login details is sent."><Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="worker@example.com" /></Field>
            <Field label="Alternate phone"><Input type="tel" value={form.alternatePhone} onChange={(e) => set('alternatePhone', e.target.value)} /></Field>
            <Field label="Date of birth"><Input type="date" value={form.dob} onChange={(e) => set('dob', e.target.value)} /></Field>
            <Field label="Gender"><Choice value={form.gender} onChange={(v) => set('gender', v)} options={GENDERS} placeholder="Select gender" /></Field>
            <Field label="Marital status"><Choice value={form.maritalStatus} onChange={(v) => set('maritalStatus', v)} options={MARITAL} placeholder="Select status" /></Field>
            <Field label="Category"><Choice value={form.category} onChange={(v) => set('category', v)} options={CATEGORIES} placeholder="Select category" /></Field>
          </div>
        )}

        {step.key === 'location' && (
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="State">
              <Choice value={form.state} onChange={(v) => setForm((f) => ({ ...f, state: v, city: '', locality: '' }))} options={states.map((s) => ({ value: s, label: s }))} placeholder="Select state" />
            </Field>
            <Field label="City">
              <Choice value={form.city} onChange={(v) => setForm((f) => ({ ...f, city: v, locality: '' }))} options={cities.map((c) => ({ value: c, label: c }))} placeholder={form.state ? 'Select city' : 'Select state first'} />
            </Field>
            <Field label="Locality">
              <Choice value={form.locality} onChange={(v) => set('locality', v)} options={Array.from(new Set(localities.map((l) => l.locality))).map((l) => ({ value: l, label: l }))} placeholder={form.city ? 'Select locality' : 'Select city first'} />
            </Field>
          </div>
        )}

        {step.key === 'education' && (
          <div className="space-y-5">
            <div className="space-y-2">
              {(worker?.education ?? []).length === 0 && <p className="text-sm text-muted-foreground">No education added yet.</p>}
              {(worker?.education ?? []).map((e) => (
                <div key={e.id} className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm">
                  <div>
                    <p className="font-medium">{e.qualification?.name ?? 'Qualification'}</p>
                    <p className="text-xs text-muted-foreground">{[e.institute, e.passoutYear, e.score && `Score: ${e.score}`].filter(Boolean).join(' · ') || '—'}</p>
                  </div>
                  <Button size="icon" variant="ghost" className="text-destructive" disabled={busy} onClick={() => removeItem('edu', e.id)} aria-label="Delete education"><Trash2 className="h-4 w-4" /></Button>
                </div>
              ))}
            </div>
            <div className="space-y-4 rounded-lg border border-dashed border-border p-4">
              <p className="text-sm font-medium">Add education</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Qualification"><Choice value={eduDraft.qualificationId} onChange={(v) => setEduDraft({ ...eduDraft, qualificationId: v })} options={qualOptions} placeholder="Select qualification" /></Field>
                <Field label="School / college / institute" hint="Required for Diploma, Graduate and Post graduate."><Input value={eduDraft.institute} onChange={(e) => setEduDraft({ ...eduDraft, institute: e.target.value })} /></Field>
                <Field label="Passing year"><Input type="number" value={eduDraft.passoutYear} onChange={(e) => setEduDraft({ ...eduDraft, passoutYear: e.target.value })} placeholder="2020" /></Field>
                <Field label="Score / percentage"><Input value={eduDraft.score} onChange={(e) => setEduDraft({ ...eduDraft, score: e.target.value })} placeholder="72%" /></Field>
              </div>
              <Button onClick={addEducation} disabled={busy} className="gap-2"><Save className="h-4 w-4" />Save education</Button>
            </div>
          </div>
        )}

        {step.key === 'experience' && (
          <div className="space-y-5">
            <div className="grid items-end gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-3">
                <Switch checked={form.isFresher === 'true'} onCheckedChange={(v) => set('isFresher', v ? 'true' : 'false')} />
                <Label>Fresher (no work experience)</Label>
              </div>
              <Field label="Total experience (months)"><Input type="number" min={0} value={form.totalExperienceMonths} onChange={(e) => set('totalExperienceMonths', e.target.value)} placeholder="e.g. 18" /></Field>
            </div>
            <SaveButton label="Save experience summary" />

            <div className="space-y-2">
              {(worker?.experience ?? []).map((x) => (
                <div key={x.id} className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm">
                  <div>
                    <p className="font-medium">{x.jobTitle} — {x.companyName}</p>
                    <p className="text-xs text-muted-foreground">{x.fromDate.slice(0, 10)} → {x.isCurrent ? 'Present' : x.toDate?.slice(0, 10) ?? '—'}</p>
                  </div>
                  <Button size="icon" variant="ghost" className="text-destructive" disabled={busy} onClick={() => removeItem('exp', x.id)} aria-label="Delete experience"><Trash2 className="h-4 w-4" /></Button>
                </div>
              ))}
            </div>
            <div className="space-y-4 rounded-lg border border-dashed border-border p-4">
              <p className="text-sm font-medium">Add work experience</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Company"><Input value={expDraft.companyName} onChange={(e) => setExpDraft({ ...expDraft, companyName: e.target.value })} /></Field>
                <Field label="Job title"><Input value={expDraft.jobTitle} onChange={(e) => setExpDraft({ ...expDraft, jobTitle: e.target.value })} /></Field>
                <Field label="From"><Input type="date" value={expDraft.fromDate} onChange={(e) => setExpDraft({ ...expDraft, fromDate: e.target.value })} /></Field>
                <Field label="To"><Input type="date" disabled={expDraft.isCurrent} value={expDraft.toDate} onChange={(e) => setExpDraft({ ...expDraft, toDate: e.target.value })} /></Field>
                <div className="flex items-center gap-3 sm:col-span-2"><Switch checked={expDraft.isCurrent} onCheckedChange={(v) => setExpDraft({ ...expDraft, isCurrent: v })} /><Label>Currently working here</Label></div>
                <Field label="Description" className="sm:col-span-2"><Textarea value={expDraft.description} onChange={(e) => setExpDraft({ ...expDraft, description: e.target.value })} rows={3} /></Field>
              </div>
              <Button onClick={addExperience} disabled={busy} className="gap-2"><Save className="h-4 w-4" />Save experience entry</Button>
            </div>
          </div>
        )}

        {step.key === 'resume' && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Scan or photograph the worker&apos;s paper resume and upload it here (PDF or image, up to 4 MB). It is saved immediately — no Save button needed.</p>
            {worker?.resumeUrl && !replacingResume ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-success/30 bg-success/5 p-4">
                <div className="flex items-center gap-3">
                  <FileText className="h-8 w-8 text-success" />
                  <div>
                    <p className="font-medium">Resume uploaded</p>
                    <a href={worker.resumeUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">View file<ExternalLink className="h-3 w-3" /></a>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => setReplacingResume(true)}>Replace</Button>
                  <Button size="sm" variant="outline" className="text-destructive" disabled={busy} onClick={removeResume}>Remove</Button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <UploadDropzone
                  endpoint={cfg.uploader}
                  headers={{
                    Authorization: typeof window !== 'undefined' && localStorage.getItem('auth-token')
                      ? `Bearer ${localStorage.getItem('auth-token')}`
                      : '',
                    'x-worker-profile-id': workerId ?? '',
                  }}
                  onClientUploadComplete={async () => {
                    setReplacingResume(false);
                    await refreshWorker();
                    toast.success('Resume uploaded');
                  }}
                  onUploadError={(error: Error) => { toast.error(`Upload failed: ${error.message}`); }}
                />
                {replacingResume && <Button size="sm" variant="ghost" onClick={() => setReplacingResume(false)}>Cancel</Button>}
              </div>
            )}
          </div>
        )}

        {step.key === 'skills' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Skills" hint="Separate with commas, e.g. Welding, Driving, Tally" className="sm:col-span-2"><Textarea rows={2} value={form.skills} onChange={(e) => set('skills', e.target.value)} /></Field>
            <Field label="Preferred job roles" hint="Separate with commas"><Textarea rows={2} value={form.jobRoles} onChange={(e) => set('jobRoles', e.target.value)} /></Field>
            <Field label="Preferred industries" hint="Separate with commas"><Textarea rows={2} value={form.industries} onChange={(e) => set('industries', e.target.value)} /></Field>
            <Field label="Preferred departments" hint="Separate with commas"><Textarea rows={2} value={form.departments} onChange={(e) => set('departments', e.target.value)} /></Field>
            <Field label="Headline"><Input value={form.headline} onChange={(e) => set('headline', e.target.value)} placeholder="e.g. Experienced CNC operator" /></Field>
            <Field label="Summary" className="sm:col-span-2"><Textarea rows={3} value={form.summary} onChange={(e) => set('summary', e.target.value)} /></Field>
          </div>
        )}

        {step.key === 'job' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Expected salary — minimum (₹ / month)"><Input type="number" min={0} value={form.expectedSalaryMin} onChange={(e) => set('expectedSalaryMin', e.target.value)} /></Field>
            <Field label="Expected salary — maximum (₹ / month)"><Input type="number" min={0} value={form.expectedSalaryMax} onChange={(e) => set('expectedSalaryMax', e.target.value)} /></Field>
            <Field label="Job type"><Choice value={form.jobType} onChange={(v) => set('jobType', v)} options={JOB_TYPES} placeholder="Select job type" /></Field>
            <Field label="Availability"><Choice value={form.availability} onChange={(v) => set('availability', v)} options={AVAILABILITY} placeholder="Select availability" /></Field>
            <Field label="Working status"><Choice value={form.workingStatus} onChange={(v) => set('workingStatus', v)} options={WORKING} placeholder="Select status" /></Field>
            {form.workingStatus === 'SERVING_NOTICE' && (
              <Field label="Notice period (days)"><Input type="number" min={1} value={form.noticePeriodDays} onChange={(e) => set('noticePeriodDays', e.target.value)} /></Field>
            )}
            <Field label="Job preference" className="sm:col-span-2"><Input value={form.jobPreference} onChange={(e) => set('jobPreference', e.target.value)} placeholder="Anything else the worker is looking for" /></Field>
          </div>
        )}

        {step.key === 'note' && (
          <div className="space-y-3">
            <div className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <p>This note is <strong>private</strong>. Only you and the admin can see it — the worker never sees it. You can edit it any time; saving an empty note removes it.</p>
            </div>
            <Field label="Recruiter note" hint={worker?.recruiterNote ? `Last updated ${formatDateTime(worker.recruiterNote.updatedAt)}` : 'No note yet.'}>
              <Textarea rows={7} maxLength={MAX_NOTE} value={form.note} onChange={(e) => set('note', e.target.value)} placeholder="e.g. Met at walk-in drive. Good for CNC roles, wants Noida. Call after 5 PM." />
            </Field>
            <p className="text-right text-xs text-muted-foreground">{form.note.length}/{MAX_NOTE}</p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <Button variant="outline" disabled={stepIndex === 0} onClick={() => setStepIndex((i) => i - 1)}>Previous</Button>
          <div className="flex items-center gap-2">
            {step.key !== 'education' && step.key !== 'resume' && <SaveButton />}
            {stepIndex < STEP_LIST.length - 1 ? (
              <Button variant="outline" disabled={locked(STEP_LIST[stepIndex + 1])} onClick={() => setStepIndex((i) => i + 1)}>{isNew ? 'Skip' : 'Next'}</Button>
            ) : (
              <Button variant="outline" onClick={() => router.push(cfg.base)}>Finish</Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}