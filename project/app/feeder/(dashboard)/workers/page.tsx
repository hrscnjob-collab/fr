'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Pencil, Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/page-header';
import { FeederWorkerTable } from '@/components/feeder/worker-table';
import { feederApi, FeederStats, FeederWorkerRow } from '@/lib/feeder-api';
import { cn } from '@/lib/utils';

type Filter = 'all' | 'incomplete' | 'complete';

export default function FeederWorkersPage() {
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');

  const statsQuery = useQuery<FeederStats>({ queryKey: ['feeder-stats'], queryFn: feederApi.stats });
  const listQuery = useQuery<FeederWorkerRow[]>({
    queryKey: ['feeder-workers', filter, search],
    queryFn: () => feederApi.workers({ status: filter === 'all' ? undefined : filter, q: search.trim() || undefined }),
  });
  const stats: FeederStats | undefined = statsQuery.data;

  const tabs: { key: Filter; label: string; count?: number }[] = [
    { key: 'all', label: 'All', count: stats?.total },
    { key: 'incomplete', label: 'Incomplete', count: stats?.incomplete },
    { key: 'complete', label: 'Complete', count: stats?.complete },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Worker Profiles"
        description="Profiles you have created. Open any profile to edit or finish it."
        action={<Button asChild><Link href="/feeder/workers/new"><Plus className="mr-2 h-4 w-4" />Add Worker</Link></Button>}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          {tabs.map((tab) => (
            <Button key={tab.key} size="sm" variant={filter === tab.key ? 'default' : 'outline'} onClick={() => setFilter(tab.key)} className={cn('gap-2')}>
              {tab.label}{tab.count !== undefined && <span className="rounded-full bg-background/20 px-1.5 text-xs">{tab.count}</span>}
            </Button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search name, mobile, email" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
      </div>

      <FeederWorkerTable
        rows={listQuery.data ?? []}
        actions={(row) => <Button asChild size="sm" variant="outline" className="gap-1"><Link href={`/feeder/workers/${row.id}`}><Pencil className="h-3.5 w-3.5" />Edit</Link></Button>}
      />
    </div>
  );
}