'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Briefcase, Users, StickyNote, X } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/page-header';
import { formatDateTime } from '@/lib/format';
import { recruiterReportApi, RecruiterReportOverview } from '@/lib/mis-api';

export default function AdminRecruiterReportsPage() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const invalidRange = Boolean(from && to && from > to);

  const query = useQuery<RecruiterReportOverview>({
    queryKey: ['admin-recruiter-reports', from, to],
    queryFn: () => recruiterReportApi.overview({ from: from || undefined, to: to || undefined }),
    enabled: !invalidRange,
  });
  const data: RecruiterReportOverview | undefined = query.data;
  const ranged = Boolean(from || to);
  const suffix = ranged ? 'in range' : 'total';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recruiter Reports"
        description="What every recruiter is doing: jobs posted and worker profiles created through MIS, with their notes. Dates are India time."
      />

      <Card className="flex flex-wrap items-end gap-4 p-4">
        <div className="space-y-1.5"><Label htmlFor="from">From</Label><Input id="from" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></div>
        <div className="space-y-1.5"><Label htmlFor="to">To</Label><Input id="to" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></div>
        {ranged && <Button variant="ghost" size="sm" className="gap-1" onClick={() => { setFrom(''); setTo(''); }}><X className="h-4 w-4" />Clear dates</Button>}
        {invalidRange && <p className="text-sm font-medium text-destructive">&quot;From&quot; must be on or before &quot;To&quot;.</p>}
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5"><p className="text-xs text-muted-foreground">Recruiters</p><p className="text-2xl font-bold">{data?.totals.recruiters ?? '—'}</p></Card>
        <Card className="flex items-center gap-4 p-5"><Briefcase className="h-8 w-8 text-primary" /><div><p className="text-xs text-muted-foreground">Jobs posted ({suffix})</p><p className="text-2xl font-bold">{data?.totals.jobsInRange ?? '—'}</p></div></Card>
        <Card className="flex items-center gap-4 p-5"><Users className="h-8 w-8 text-primary" /><div><p className="text-xs text-muted-foreground">Profiles created ({suffix})</p><p className="text-2xl font-bold">{data?.totals.profilesInRange ?? '—'}</p></div></Card>
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-3">Recruiter</th>
              <th className="px-4 py-3">Jobs posted{ranged ? ' (range)' : ''}</th>
              <th className="px-4 py-3">Profiles created{ranged ? ' (range)' : ''}</th>
              <th className="px-4 py-3"><span className="inline-flex items-center gap-1"><StickyNote className="h-3.5 w-3.5" />Notes</span></th>
              <th className="px-4 py-3">Last activity</th>
              <th className="px-4 py-3 text-right">Report</th>
            </tr>
          </thead>
          <tbody>
            {(data?.recruiters ?? []).map((r) => (
              <tr key={r.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2 font-medium">{r.name}{!r.isActive && <Badge variant="outline" className="text-xs">disabled</Badge>}</div>
                  <div className="text-xs text-muted-foreground">{r.email}{r.phone ? ` · ${r.phone}` : ''}</div>
                </td>
                <td className="px-4 py-3"><span className="font-semibold">{r.jobsInRange}</span>{ranged && <span className="ml-1 text-xs text-muted-foreground">/ {r.jobsTotal} all-time</span>}</td>
                <td className="px-4 py-3"><span className="font-semibold">{r.profilesInRange}</span>{ranged && <span className="ml-1 text-xs text-muted-foreground">/ {r.profilesTotal} all-time</span>}</td>
                <td className="px-4 py-3">{r.notesTotal}</td>
                <td className="px-4 py-3 text-muted-foreground">{r.lastActivityAt ? formatDateTime(r.lastActivityAt) : 'No activity yet'}</td>
                <td className="px-4 py-3 text-right"><Button asChild size="sm" variant="outline"><Link href={`/admin/recruiter-reports/${r.id}${ranged ? `?${new URLSearchParams({ ...(from ? { from } : {}), ...(to ? { to } : {}) }).toString()}` : ''}`}>View details</Link></Button></td>
              </tr>
            ))}
            {data && data.recruiters.length === 0 && (
              <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No recruiters yet.</td></tr>
            )}
            {!data && (
              <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">{query.isError ? 'Could not load the report.' : 'Loading…'}</td></tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}