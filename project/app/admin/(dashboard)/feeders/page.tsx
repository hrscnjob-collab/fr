'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Mail, Phone, Plus, Search, Trash2, User, Lock, Eye, EyeOff, KeyRound, BarChart3 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { getInitials } from '@/lib/format';
import { adminFeederApi, AdminFeeder } from '@/lib/feeder-api';
import { getApiErrorMessage } from '@/lib/api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const emptyForm = { name: '', email: '', phone: '', password: '' };

export default function AdminFeedersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [showPassword, setShowPassword] = useState(false);
  const [toDelete, setToDelete] = useState<AdminFeeder | null>(null);
  const [resetTarget, setResetTarget] = useState<AdminFeeder | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [showReset, setShowReset] = useState(false);

  const feedersQuery = useQuery<AdminFeeder[]>({ queryKey: ['admin-feeders'], queryFn: adminFeederApi.list });
  const feeders = useMemo<AdminFeeder[]>(() => feedersQuery.data ?? [], [feedersQuery.data]);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin-feeders'] });

  const closeForm = () => {
    setShowForm(false);
    setEditId(null);
    setForm(emptyForm);
  };

  const saveMutation = useMutation({
    mutationFn: () =>
      editId
        ? adminFeederApi.update(editId, { name: form.name, email: form.email, phone: form.phone })
        : adminFeederApi.create({ name: form.name, email: form.email, phone: form.phone || undefined, password: form.password }),
    onSuccess: () => {
      toast.success(editId ? 'Feeder updated' : 'Feeder created');
      closeForm();
      refresh();
    },
    onError: (error) => toast.error(getApiErrorMessage(error, 'Could not save feeder')),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => adminFeederApi.setActive(id, active),
    onSuccess: () => {
      toast.success('Feeder status updated');
      refresh();
    },
    onError: (error) => toast.error(getApiErrorMessage(error, 'Could not update status')),
  });

  const resetMutation = useMutation({
    mutationFn: () => adminFeederApi.resetPassword(resetTarget!.id, newPassword),
    onSuccess: () => {
      toast.success(`Password reset for ${resetTarget?.name}`);
      setResetTarget(null);
      setNewPassword('');
    },
    onError: (error) => toast.error(getApiErrorMessage(error, 'Could not reset password')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminFeederApi.remove(id),
    onSuccess: () => {
      toast.success('Feeder deleted');
      setToDelete(null);
      refresh();
    },
    onError: (error) => toast.error(getApiErrorMessage(error, 'Could not delete feeder')),
  });

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return feeders.filter((f) => f.name.toLowerCase().includes(q) || (f.user?.email ?? f.email).toLowerCase().includes(q) || (f.user?.phone ?? '').includes(q));
  }, [feeders, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Feeder Management"
        description="Create feeders who enter worker profiles from offline resumes, manage their accounts and track their work"
        action={<Button onClick={() => { setEditId(null); setForm(emptyForm); setShowForm(true); }}><Plus className="mr-2 h-4 w-4" />Add Feeder</Button>}
      />

      <div className="flex w-full max-w-xl items-center gap-3 rounded-2xl border border-border bg-card px-4 py-2.5 shadow-soft focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/15">
        <Search className="h-4 w-4 text-muted-foreground" />
        <Input aria-label="Search feeders" placeholder="Search by name, email or phone" value={search} onChange={(e) => setSearch(e.target.value)} className="h-10 border-0 bg-transparent px-0 text-base shadow-none focus-visible:ring-0" />
      </div>

      {!feedersQuery.isLoading && filtered.length === 0 && (
        <EmptyState icon={User} title="No feeders yet" description="Add a feeder to start entering worker profiles from paper resumes." />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((feeder) => (
          <Card key={feeder.id} className="p-5">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <Avatar className="h-12 w-12"><AvatarFallback>{getInitials(feeder.name)}</AvatarFallback></Avatar>
                <div>
                  <h3 className="font-semibold">{feeder.name}</h3>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={cn('mt-1', feeder.isActive ? 'border-success/20 bg-success/5 text-success' : 'bg-muted text-muted-foreground')}>
                      {feeder.isActive ? 'active' : 'disabled'}
                    </Badge>
                    <Button variant="link" className="mt-1 h-6 px-0 text-xs" onClick={() => {
                      setEditId(feeder.id);
                      setForm({ name: feeder.name, email: feeder.user?.email ?? feeder.email, phone: feeder.user?.phone ?? '', password: '' });
                      setShowForm(true);
                    }}>Edit</Button>
                  </div>
                </div>
              </div>
              <Switch checked={feeder.isActive} onCheckedChange={(active) => statusMutation.mutate({ id: feeder.id, active })} />
            </div>

            <div className="mt-4 space-y-2 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground"><Mail className="h-3.5 w-3.5" /><span className="truncate">{feeder.user?.email ?? feeder.email}</span></div>
              <div className="flex items-center gap-2 text-muted-foreground"><Phone className="h-3.5 w-3.5" /><span>{feeder.user?.phone || 'Not provided'}</span></div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-4 text-center">
              <div><p className="text-xs text-muted-foreground">Profiles</p><p className="text-lg font-semibold">{feeder.stats?.total ?? feeder._count.workers}</p></div>
              <div><p className="text-xs text-muted-foreground">Complete</p><p className="text-lg font-semibold text-success">{feeder.stats?.complete ?? 0}</p></div>
              <div><p className="text-xs text-muted-foreground">Incomplete</p><p className="text-lg font-semibold text-warning">{feeder.stats?.incomplete ?? 0}</p></div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <Button asChild variant="outline" size="sm" className="gap-1 text-xs">
                <Link href={`/admin/feeders/${feeder.id}`}><BarChart3 className="h-3.5 w-3.5" />Stats & Profiles</Link>
              </Button>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => { setResetTarget(feeder); setNewPassword(''); }}>
                  <KeyRound className="h-3.5 w-3.5" />Reset
                </Button>
                <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setToDelete(feeder)} aria-label={`Delete ${feeder.name}`}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Dialog open={showForm} onOpenChange={(open) => !open && closeForm()}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editId ? 'Edit Feeder' : 'Create New Feeder'}</DialogTitle></DialogHeader>
          <DialogDescription className="sr-only">Feeder account details</DialogDescription>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Full Name <span className="text-destructive">*</span></Label>
              <div className="relative"><User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="pl-10" placeholder="Full name" /></div>
            </div>
            <div className="space-y-2">
              <Label>Login Email <span className="text-destructive">*</span></Label>
              <div className="relative"><Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="pl-10" placeholder="feeder@company.com" /></div>
            </div>
            <div className="space-y-2">
              <Label>Phone Number</Label>
              <div className="relative"><Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="pl-10" placeholder="9876543210" /></div>
            </div>
            {!editId && (
              <div className="space-y-2">
                <Label>Temporary Password <span className="text-destructive">*</span></Label>
                <div className="relative"><Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input type={showPassword ? 'text' : 'password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="pl-10 pr-10" placeholder="Minimum 6 characters" />
                  <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button></div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeForm}>Cancel</Button>
            <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || !form.name || !form.email || (!editId && form.password.length < 6)}>
              {saveMutation.isPending ? 'Saving...' : editId ? 'Update Feeder' : 'Create Feeder'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(resetTarget)} onOpenChange={(open) => !open && setResetTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><KeyRound className="h-5 w-5 text-primary" />Reset Feeder Password</DialogTitle>
            <DialogDescription>Set a new login password for <strong>{resetTarget?.name}</strong>. The old password is not required.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label>New Password</Label>
            <div className="relative"><Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input type={showReset ? 'text' : 'password'} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="pl-10 pr-10" placeholder="Minimum 6 characters" />
              <button type="button" onClick={() => setShowReset((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                {showReset ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetTarget(null)}>Cancel</Button>
            <Button onClick={() => resetMutation.mutate()} disabled={resetMutation.isPending || newPassword.length < 6}>{resetMutation.isPending ? 'Resetting...' : 'Reset Password'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete feeder?</AlertDialogTitle>
            <AlertDialogDescription>This permanently removes {toDelete?.name}&apos;s account. Feeders who have already created worker profiles cannot be deleted — disable them instead.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => toDelete && deleteMutation.mutate(toDelete.id)}>
              {deleteMutation.isPending ? 'Deleting...' : 'Delete Feeder'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}