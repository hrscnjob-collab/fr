'use client';

import { ReactNode } from 'react';
import { DashboardLayout } from '@/components/dashboard-layout';
import { feederNavItems } from '@/lib/nav-config';

export default function FeederLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardLayout items={feederNavItems} role="feeder" title="Feeder Panel">
      {children}
    </DashboardLayout>
  );
}