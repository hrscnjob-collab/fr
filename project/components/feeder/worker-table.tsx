'use client';

import { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { formatDateTime } from '@/lib/format';
import { FeederWorkerRow } from '@/lib/feeder-api';
import { cn } from '@/lib/utils';

interface Props {
  rows: FeederWorkerRow[];
  /** Renders the action buttons (Edit / View) for a row. */
  actions?: (row: FeederWorkerRow) => ReactNode;
  emptyText?: string;
}

export function FeederWorkerTable({ rows, actions, emptyText = 'No worker profiles found.' }: Props) {
  if (rows.length === 0) {
    return <Card className="p-8 text-center text-sm text-muted-foreground">{emptyText}</Card>;
  }
  return (
    <Card className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <th className="px-4 py-3">Name</th>
            <th className="px-4 py-3">Mobile / Email</th>
            <th className="px-4 py-3">Location</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Created</th>
            {actions && <th className="px-4 py-3 text-right">Action</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-border last:border-0">
              <td className="px-4 py-3 font-medium">{row.name || <span className="text-muted-foreground">(no name)</span>}</td>
              <td className="px-4 py-3 text-muted-foreground">
                <div>{row.user?.phone || row.phone || '—'}</div>
                <div className="text-xs">{row.user?.email || ''}</div>
              </td>
              <td className="px-4 py-3 text-muted-foreground">{[row.city, row.state].filter(Boolean).join(', ') || '—'}</td>
              <td className="px-4 py-3">
                <Badge variant="outline" className={cn(row.profileComplete ? 'border-success/20 bg-success/5 text-success' : 'border-warning/30 bg-warning/10 text-warning')}>
                  {row.profileComplete ? 'Complete' : 'Incomplete'}
                </Badge>
              </td>
              <td className="px-4 py-3 text-muted-foreground">{formatDateTime(row.createdAt)}</td>
              {actions && <td className="px-4 py-3 text-right">{actions(row)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}