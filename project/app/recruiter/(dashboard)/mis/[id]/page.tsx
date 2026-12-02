'use client';

import { useParams } from 'next/navigation';
import { WorkerForm } from '@/components/feeder/worker-form';

export default function MisEditWorkerPage() {
  const { id } = useParams<{ id: string }>();
  return <WorkerForm workerId={id} variant="recruiter" />;
}