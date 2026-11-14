'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Eye, EyeOff, KeyRound, Lock } from 'lucide-react';
import { AuthLayout } from '@/components/auth-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/lib/auth-context';
import { authApi } from '@/lib/scn-api';
import { getApiErrorMessage } from '@/lib/api';
import { useRouter } from 'next/navigation';

export default function ChangePasswordPage() {
  const { user, isLoading, updateUser } = useAuth();
  const router = useRouter();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) router.replace('/login');
  }, [isLoading, user, router]);

  const home = user ? (user.role === 'admin' ? '/admin/dashboard' : `/${user.role}/dashboard`) : '/login';
  const forced = Boolean(user?.mustChangePassword);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (next.length < 6) return toast.error('New password must be at least 6 characters');
    if (next !== confirm) return toast.error('Passwords do not match');
    setSaving(true);
    try {
      await authApi.changePassword(current, next);
      updateUser({ mustChangePassword: false });
      toast.success('Password changed');
      router.replace(home);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Could not change password'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AuthLayout
      title="Change your password"
      subtitle={
        forced
          ? 'Your account was created with a default password (the same as your username). Please set a new one to continue.'
          : 'Enter your current password and choose a new one.'
      }
      backLink={home}
      backLabel="Back"
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="current">Current password</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="current" type={show ? 'text' : 'password'} value={current} onChange={(e) => setCurrent(e.target.value)} className="pl-10" autoComplete="current-password" />
          </div>
          {forced && <p className="text-xs text-muted-foreground">Your current password is the same as your username (mobile number or email).</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="new">New password</Label>
          <div className="relative">
            <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="new" type={show ? 'text' : 'password'} value={next} onChange={(e) => setNext(e.target.value)} className="pl-10 pr-10" placeholder="Minimum 6 characters" autoComplete="new-password" />
            <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label={show ? 'Hide passwords' : 'Show passwords'}>
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">Confirm new password</Label>
          <Input id="confirm" type={show ? 'text' : 'password'} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
        </div>
        <Button type="submit" className="w-full" size="lg" disabled={saving || !current || !next || !confirm}>
          {saving ? 'Saving...' : 'Change password'}
        </Button>
      </form>
    </AuthLayout>
  );
}