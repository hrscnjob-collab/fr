'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Pencil, Plus, Search, StickyNote } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/page-header';
import { FeederWorkerTable } from '@/components/feeder/worker-table';
import { misApi, MisStats, MisWorkerRow } from '@/lib/mis-api';

type Filter = 'all' | 'incomplete' | 'complete';

export default function RecruiterMisPage() {
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');

  const statsQuery = useQuery<MisStats>({ queryKey: ['mis-stats'], queryFn: misApi.stats });
  const listQuery = useQuery<MisWorkerRow[]>({
    queryKey: ['mis-workers', filter, search],
    queryFn: () => misApi.workers({ status: filter === 'all' ? undefined : filter, q: search.trim() || undefined }),
  });
  const stats = statsQuery.data;

  const tabs: { key: Filter; label: string; count?: number }[] = [
    { key: 'all', label: 'All', count: stats?.total },
    { key: 'incomplete', label: 'Incomplete', count: stats?.incomplete },
    { key: 'complete', label: 'Complete', count: stats?.complete },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="MIS"
        description="Add worker profiles yourself and keep a private note on each one. Only you and the admin can see your notes."
        action={<Button asChild><Link href="/recruiter/mis/new"><Plus className="mr-2 h-4 w-4" />Add Worker</Link></Button>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5"><p className="text-xs text-muted-foreground">Profiles you created</p><p className="text-2xl font-bold">{stats?.total ?? '—'}</p></Card>
        <Card className="p-5"><p className="text-xs text-muted-foreground">Complete / Incomplete</p><p className="text-2xl font-bold">{stats ? `${stats.complete} / ${stats.incomplete}` : '—'}</p></Card>
        <Card className="flex items-center gap-3 p-5"><StickyNote className="h-6 w-6 text-primary" /><div><p className="text-xs text-muted-foreground">Profiles with a note</p><p className="text-2xl font-bold">{stats?.withNotes ?? '—'}</p></div></Card>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          {tabs.map((tab) => (
            <Button key={tab.key} size="sm" variant={filter === tab.key ? 'default' : 'outline'} onClick={() => setFilter(tab.key)} className="gap-2">
              {tab.label}{tab.count !== undefined && <span className="rounded-full bg-background/20 px-1.5 text-xs">{tab.count}</span>}
            </Button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search name, mobile, email, note" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
      </div>

      <FeederWorkerTable
        rows={listQuery.data ?? []}
        showNote
        emptyText="You have not added any worker profiles yet."
        actions={(row) => <Button asChild size="sm" variant="outline" className="gap-1"><Link href={`/recruiter/mis/${row.id}`}><Pencil className="h-3.5 w-3.5" />Edit</Link></Button>}
      />
    </div>
  );
}