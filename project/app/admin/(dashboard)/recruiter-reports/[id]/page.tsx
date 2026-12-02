'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Briefcase, CalendarDays, Eye, StickyNote, Users, X } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/page-header';
import { CandidateProfileDrawer } from '@/components/candidate-profile-drawer';
import { formatExperienceRange } from '@/lib/format';
import { recruiterReportApi, RecruiterActivity } from '@/lib/mis-api';
import { adminApi, WorkerWithMeta } from '@/lib/scn-api';
import { cn } from '@/lib/utils';

const formatDay = (iso: string) =>
  new Date(`${iso}T00:00:00+05:30`).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' });

const STATUS_STYLE: Record<string, string> = {
  active: 'border-success/20 bg-success/5 text-success',
  draft: 'border-warning/30 bg-warning/10 text-warning',
  closed: 'border-border bg-muted text-muted-foreground',
};

function ReportBody() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const [from, setFrom] = useState(search.get('from') ?? '');
  const [to, setTo] = useState(search.get('to') ?? '');
  const [viewId, setViewId] = useState<string | null>(null);
  const invalidRange = Boolean(from && to && from > to);
  const ranged = Boolean(from || to);

  const query = useQuery<RecruiterActivity>({
    queryKey: ['admin-recruiter-activity', id, from, to],
    queryFn: () => recruiterReportApi.activity(id, { from: from || undefined, to: to || undefined }),
    enabled: !invalidRange,
  });
  const viewQuery = useQuery<WorkerWithMeta>({
    queryKey: ['admin-worker-full', viewId],
    queryFn: () => adminApi.getWorkerFull(viewId!),
    enabled: Boolean(viewId),
  });

  const data: RecruiterActivity | undefined = query.data;
  const suffix = ranged ? 'in range' : 'total';

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1">
        <Link href="/admin/recruiter-reports"><ArrowLeft className="h-4 w-4" />All recruiters</Link>
      </Button>

      <PageHeader
        title={data?.recruiter.name ?? 'Recruiter'}
        description={data ? `${data.recruiter.email}${data.recruiter.phone ? ' · ' + data.recruiter.phone : ''}` : undefined}
        action={data && <Badge variant="outline">{data.recruiter.isActive ? 'active' : 'disabled'}</Badge>}
      />

      <Card className="flex flex-wrap items-end gap-4 p-4">
        <div className="space-y-1.5"><Label htmlFor="from">From</Label><Input id="from" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></div>
        <div className="space-y-1.5"><Label htmlFor="to">To</Label><Input id="to" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></div>
        {ranged && <Button variant="ghost" size="sm" className="gap-1" onClick={() => { setFrom(''); setTo(''); }}><X className="h-4 w-4" />Clear dates</Button>}
        {invalidRange && <p className="text-sm font-medium text-destructive">&quot;From&quot; must be on or before &quot;To&quot;.</p>}
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-4 p-5"><Briefcase className="h-8 w-8 text-primary" /><div><p className="text-xs text-muted-foreground">Jobs posted ({suffix})</p><p className="text-2xl font-bold">{data?.totals.jobsInRange ?? '—'}</p>{ranged && data && <p className="text-xs text-muted-foreground">{data.totals.jobsTotal} all-time</p>}</div></Card>
        <Card className="flex items-center gap-4 p-5"><Users className="h-8 w-8 text-primary" /><div><p className="text-xs text-muted-foreground">Profiles created ({suffix})</p><p className="text-2xl font-bold">{data?.totals.profilesInRange ?? '—'}</p>{ranged && data && <p className="text-xs text-muted-foreground">{data.totals.profilesTotal} all-time</p>}</div></Card>
        <Card className="flex items-center gap-4 p-5"><StickyNote className="h-8 w-8 text-primary" /><div><p className="text-xs text-muted-foreground">Profiles with a note ({suffix})</p><p className="text-2xl font-bold">{data?.totals.notesInRange ?? '—'}</p></div></Card>
      </div>

      {!data && <Card className="p-8 text-center text-sm text-muted-foreground">{query.isError ? 'Could not load this recruiter’s report.' : 'Loading…'}</Card>}
      {data && data.days.length === 0 && <Card className="p-8 text-center text-sm text-muted-foreground">No activity{ranged ? ' in this date range' : ' yet'}.</Card>}

      {data?.days.map((day) => (
        <section key={day.date} className="space-y-3">
          <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold">
            <CalendarDays className="h-5 w-5" />{formatDay(day.date)}
            <span className="text-sm font-normal text-muted-foreground">· {day.jobs.length} {day.jobs.length === 1 ? 'job' : 'jobs'} · {day.profiles.length} {day.profiles.length === 1 ? 'profile' : 'profiles'}</span>
          </h2>

          {day.jobs.length > 0 && (
            <Card className="overflow-x-auto">
              <p className="border-b border-border px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Jobs posted</p>
              <table className="w-full min-w-[760px] text-sm">
                <thead><tr className="border-b border-border text-left text-xs text-muted-foreground"><th className="px-4 py-2">Job</th><th className="px-4 py-2">Location</th><th className="px-4 py-2">Experience</th><th className="px-4 py-2">Openings</th><th className="px-4 py-2">Applications</th><th className="px-4 py-2">Status</th><th className="px-4 py-2">Time</th></tr></thead>
                <tbody>
                  {day.jobs.map((j) => (
                    <tr key={j.id} className="border-b border-border last:border-0">
                      <td className="px-4 py-2"><div className="font-medium">{j.title}</div><div className="text-xs text-muted-foreground">{j.industry ?? ''}</div></td>
                      <td className="px-4 py-2 text-muted-foreground">{j.location ?? '—'}</td>
                      <td className="px-4 py-2 text-muted-foreground">{formatExperienceRange(j.minExperienceMonths, j.maxExperienceMonths, j.freshersOnly)}</td>
                      <td className="px-4 py-2 text-muted-foreground">{j.headcountFilled}/{j.headcountRequired} filled</td>
                      <td className="px-4 py-2">{j.applications}</td>
                      <td className="px-4 py-2"><Badge variant="outline" className={cn('capitalize', STATUS_STYLE[j.status])}>{j.status}</Badge></td>
                      <td className="px-4 py-2 text-muted-foreground">{formatTime(j.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}

          {day.profiles.length > 0 && (
            <Card className="overflow-x-auto">
              <p className="border-b border-border px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Worker profiles created (MIS)</p>
              <table className="w-full min-w-[820px] text-sm">
                <thead><tr className="border-b border-border text-left text-xs text-muted-foreground"><th className="px-4 py-2">Name</th><th className="px-4 py-2">Mobile / Email</th><th className="px-4 py-2">Location</th><th className="px-4 py-2">Status</th><th className="px-4 py-2">Recruiter note</th><th className="px-4 py-2">Time</th><th className="px-4 py-2 text-right">View</th></tr></thead>
                <tbody>
                  {day.profiles.map((p) => (
                    <tr key={p.id} className="border-b border-border align-top last:border-0">
                      <td className="px-4 py-2 font-medium">{p.name || <span className="text-muted-foreground">(no name)</span>}</td>
                      <td className="px-4 py-2 text-muted-foreground"><div>{p.phone || '—'}</div><div className="text-xs">{p.email ?? ''}</div></td>
                      <td className="px-4 py-2 text-muted-foreground">{[p.city, p.state].filter(Boolean).join(', ') || '—'}</td>
                      <td className="px-4 py-2"><Badge variant="outline" className={cn(p.profileComplete ? 'border-success/20 bg-success/5 text-success' : 'border-warning/30 bg-warning/10 text-warning')}>{p.profileComplete ? 'Complete' : 'Incomplete'}</Badge></td>
                      <td className="max-w-[280px] px-4 py-2">{p.note ? <p className="whitespace-pre-wrap break-words text-xs">{p.note}</p> : <span className="text-muted-foreground">—</span>}</td>
                      <td className="px-4 py-2 text-muted-foreground">{formatTime(p.createdAt)}</td>
                      <td className="px-4 py-2 text-right"><Button size="sm" variant="outline" className="gap-1" onClick={() => setViewId(p.id)}><Eye className="h-3.5 w-3.5" />View</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </section>
      ))}

      <CandidateProfileDrawer worker={viewQuery.data ?? null} open={Boolean(viewId) && Boolean(viewQuery.data)} onOpenChange={(open) => !open && setViewId(null)} />
    </div>
  );
}

export default function AdminRecruiterReportDetailPage() {
  return (
    <Suspense fallback={<Card className="p-8 text-center text-sm text-muted-foreground">Loading…</Card>}>
      <ReportBody />
    </Suspense>
  );
}