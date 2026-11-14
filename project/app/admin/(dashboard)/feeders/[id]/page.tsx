'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CalendarDays, CheckCircle2, Clock, Users, Eye, X } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/page-header';
import { FeederWorkerTable } from '@/components/feeder/worker-table';
import { CandidateProfileDrawer } from '@/components/candidate-profile-drawer';
import { adminFeederApi, AdminFeederStats, FeederWorkerRow } from '@/lib/feeder-api';
import { adminApi, WorkerWithMeta } from '@/lib/scn-api';
import { cn } from '@/lib/utils';

const formatDay = (iso: string) =>
  new Date(`${iso}T00:00:00+05:30`).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

export default function AdminFeederDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [date, setDate] = useState<string | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);

  const statsQuery = useQuery<AdminFeederStats>({ queryKey: ['admin-feeder-stats', id], queryFn: () => adminFeederApi.stats(id) });
  const workersQuery = useQuery<FeederWorkerRow[]>({
    queryKey: ['admin-feeder-workers', id, date],
    queryFn: () => adminFeederApi.workers(id, date ?? undefined),
  });
  const viewQuery = useQuery<WorkerWithMeta>({
    queryKey: ['admin-worker-full', viewId],
    queryFn: () => adminApi.getWorkerFull(viewId!),
    enabled: Boolean(viewId),
  });

  const stats: AdminFeederStats | undefined = statsQuery.data;

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1">
        <Link href="/admin/feeders"><ArrowLeft className="h-4 w-4" />All feeders</Link>
      </Button>

      <PageHeader
        title={stats?.feeder.name ?? 'Feeder'}
        description={stats ? `${stats.feeder.user?.email ?? stats.feeder.email}${stats.feeder.user?.phone ? ' · ' + stats.feeder.user.phone : ''}` : undefined}
        action={stats && <Badge variant="outline">{stats.feeder.isActive ? 'active' : 'disabled'}</Badge>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-4 p-5"><Users className="h-8 w-8 text-primary" /><div><p className="text-xs text-muted-foreground">Total profiles created</p><p className="text-2xl font-bold">{stats?.total ?? '—'}</p></div></Card>
        <Card className="flex items-center gap-4 p-5"><CheckCircle2 className="h-8 w-8 text-success" /><div><p className="text-xs text-muted-foreground">Complete</p><p className="text-2xl font-bold">{stats?.complete ?? '—'}</p></div></Card>
        <Card className="flex items-center gap-4 p-5"><Clock className="h-8 w-8 text-warning" /><div><p className="text-xs text-muted-foreground">Incomplete</p><p className="text-2xl font-bold">{stats?.incomplete ?? '—'}</p></div></Card>
      </div>

      <div>
        <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><CalendarDays className="h-5 w-5" />Profiles created per day</h2>
        <Card className="max-h-80 overflow-y-auto">
          {stats && stats.byDate.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">No profiles created yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead><tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground"><th className="px-4 py-3">Date</th><th className="px-4 py-3">Profiles</th><th className="px-4 py-3 text-right">Show</th></tr></thead>
              <tbody>
                {stats?.byDate.map((row) => (
                  <tr key={row.date} className={cn('border-b border-border last:border-0', date === row.date && 'bg-primary/5')}>
                    <td className="px-4 py-3">{formatDay(row.date)}</td>
                    <td className="px-4 py-3 font-semibold">{row.count}</td>
                    <td className="px-4 py-3 text-right"><Button size="sm" variant={date === row.date ? 'default' : 'outline'} onClick={() => setDate(date === row.date ? null : row.date)}>{date === row.date ? 'Selected' : 'View profiles'}</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{date ? `Profiles created on ${formatDay(date)}` : 'All profiles created by this feeder'}</h2>
          {date && <Button size="sm" variant="ghost" className="gap-1" onClick={() => setDate(null)}><X className="h-4 w-4" />Clear date</Button>}
        </div>
        <FeederWorkerTable
          rows={workersQuery.data ?? []}
          actions={(row) => <Button size="sm" variant="outline" className="gap-1" onClick={() => setViewId(row.id)}><Eye className="h-3.5 w-3.5" />View</Button>}
        />
      </div>

      <CandidateProfileDrawer worker={viewQuery.data ?? null} open={Boolean(viewId) && Boolean(viewQuery.data)} onOpenChange={(open) => !open && setViewId(null)} />
    </div>
  );
}