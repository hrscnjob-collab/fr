'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Clock, Plus, Users } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/page-header';
import { FeederWorkerTable } from '@/components/feeder/worker-table';
import { feederApi, FeederStats, FeederWorkerRow } from '@/lib/feeder-api';
import { useAuth } from '@/lib/auth-context';

export default function FeederDashboardPage() {
  const { user } = useAuth();
  const statsQuery = useQuery<FeederStats>({ queryKey: ['feeder-stats'], queryFn: feederApi.stats });
  const incompleteQuery = useQuery<FeederWorkerRow[]>({
    queryKey: ['feeder-workers', 'incomplete-top'],
    queryFn: () => feederApi.workers({ status: 'incomplete' }),
  });
  const stats = statsQuery.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome${user?.name ? ', ' + user.name : ''}`}
        description="Create worker profiles from offline resumes and track your work"
        action={<Button asChild><Link href="/feeder/workers/new"><Plus className="mr-2 h-4 w-4" />Add Worker</Link></Button>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-4 p-5"><Users className="h-8 w-8 text-primary" /><div><p className="text-xs text-muted-foreground">Total profiles created</p><p className="text-3xl font-bold">{stats?.total ?? '—'}</p></div></Card>
        <Card className="flex items-center gap-4 p-5"><CheckCircle2 className="h-8 w-8 text-success" /><div><p className="text-xs text-muted-foreground">Complete</p><p className="text-3xl font-bold">{stats?.complete ?? '—'}</p></div></Card>
        <Card className="flex items-center gap-4 p-5"><Clock className="h-8 w-8 text-warning" /><div><p className="text-xs text-muted-foreground">Incomplete</p><p className="text-3xl font-bold">{stats?.incomplete ?? '—'}</p></div></Card>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Incomplete profiles</h2>
          <Button asChild variant="link" className="px-0"><Link href="/feeder/workers">View all profiles</Link></Button>
        </div>
        <FeederWorkerTable
          rows={(incompleteQuery.data ?? []).slice(0, 8)}
          emptyText="No incomplete profiles. Nice work!"
          actions={(row) => <Button asChild size="sm" variant="outline"><Link href={`/feeder/workers/${row.id}`}>Continue</Link></Button>}
        />
      </div>
    </div>
  );
}