import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Check, Download, Trash2 } from 'lucide-react';
import { api, getAccessToken } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Button, Card, EmptyState, Input, Label, PageHeader, Select, Skeleton, Textarea } from '@/components/ui';
import { formatDate } from '@/utils/cn';
import type { NotificationItem, User } from '@/types';

export function NotificationsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get<{ items: NotificationItem[]; unreadCount: number }>('/notifications'),
  });

  const readMut = useMutation({
    mutationFn: (id: string) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: ['notifications-badge'] });
    },
  });

  const readAllMut = useMutation({
    mutationFn: () => api.patch('/notifications/read-all'),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: ['notifications-badge'] });
    },
  });

  const delMut = useMutation({
    mutationFn: (id: string) => api.delete(`/notifications/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Application updates, interview alerts, and resume analysis completions."
        actions={
          <Button variant="outline" size="sm" onClick={() => readAllMut.mutate()} disabled={!data?.unreadCount}>
            <Check className="h-4 w-4" /> Mark All Read
          </Button>
        }
      />

      {isLoading ? <Skeleton className="h-48" /> : !data?.items.length ? (
        <EmptyState title="All caught up" description="You have no notifications right now." />
      ) : (
        <div className="space-y-2.5">
          {data.items.map((n) => (
            <Card key={n.id} className={`flex items-start justify-between gap-4 ${n.isRead ? 'opacity-75' : 'border-violet-300 dark:border-violet-800'}`}>
              <div className="flex items-start gap-3">
                <Bell className={`mt-0.5 h-4 w-4 shrink-0 ${n.isRead ? 'text-slate-400' : 'text-violet-600'}`} />
                <div>
                  <p className="font-semibold text-sm text-slate-900 dark:text-white">{n.title}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{n.message}</p>
                  <p className="mt-1 text-xs text-slate-400">{formatDate(n.createdAt)}</p>
                </div>
              </div>
              <div className="flex gap-1">
                {!n.isRead && (
                  <Button variant="ghost" size="sm" onClick={() => readMut.mutate(n.id)}>Mark Read</Button>
                )}
                <button onClick={() => delMut.mutate(n.id)} className="rounded p-1.5 text-rose-500 hover:bg-rose-50 cursor-pointer" aria-label="Delete notification">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProfilePage() {
  const { refreshUser } = useAuth();
  const { data, isLoading } = useQuery({ queryKey: ['profile'], queryFn: () => api.get<User>('/profile') });
  const [form, setForm] = useState({ fullName: '', headline: '', bio: '', location: '', currentTitle: '', targetRole: '', experienceYears: '' });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data) {
      setForm({
        fullName: data.fullName || '',
        headline: data.profile?.headline || '',
        bio: data.profile?.bio || '',
        location: data.profile?.location || '',
        currentTitle: data.profile?.currentTitle || '',
        targetRole: data.profile?.targetRole || '',
        experienceYears: data.profile?.experienceYears?.toString() || '',
      });
    }
  }, [data]);

  const saveMut = useMutation({
    mutationFn: () =>
      api.patch('/profile', {
        ...form,
        experienceYears: form.experienceYears ? Number(form.experienceYears) : null,
      }),
    onSuccess: () => {
      setSaved(true);
      refreshUser();
      setTimeout(() => setSaved(false), 3000);
    },
  });

  if (isLoading) return <Skeleton className="h-72" />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="User Profile" description="Manage your career headline, target role, and profile details." />
      <Card>
        <form onSubmit={(e) => { e.preventDefault(); saveMut.mutate(); }} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label>Full Name</Label><Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
            <div><Label>Location</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
            <div><Label>Current Title</Label><Input value={form.currentTitle} onChange={(e) => setForm({ ...form, currentTitle: e.target.value })} /></div>
            <div><Label>Target Role</Label><Input value={form.targetRole} onChange={(e) => setForm({ ...form, targetRole: e.target.value })} /></div>
            <div><Label>Years of Experience</Label><Input type="number" min={0} max={60} value={form.experienceYears} onChange={(e) => setForm({ ...form, experienceYears: e.target.value })} /></div>
            <div><Label>Headline</Label><Input value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} /></div>
          </div>
          <div><Label>Bio</Label><Textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></div>
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={saveMut.isPending}>{saveMut.isPending ? 'Saving...' : 'Save Profile'}</Button>
            {saved && <span className="text-xs font-medium text-emerald-600">Profile saved successfully.</span>}
          </div>
        </form>
      </Card>
    </div>
  );
}

export function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { logout } = useAuth();
  const navigate = useNavigate();

  const exportData = async () => {
    const token = getAccessToken();
    const res = await fetch('/api/profile/export', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'careerlens-data-export.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const deleteAccount = async () => {
    if (!window.confirm('Permanently delete your account and all stored CareerLens data?')) return;
    await api.delete('/profile');
    await logout();
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="User Settings" description="Appearance, privacy exports, and account management." />
      <Card className="space-y-3">
        <h2 className="font-semibold text-slate-900 dark:text-white">Appearance</h2>
        <div className="max-w-xs">
          <Label>Theme Mode</Label>
          <Select value={theme} onChange={(e) => setTheme(e.target.value as 'light' | 'dark' | 'system')}>
            <option value="light">Light Mode</option>
            <option value="dark">Dark Mode</option>
            <option value="system">System Default</option>
          </Select>
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold text-slate-900 dark:text-white">Data Privacy & Export</h2>
        <p className="text-sm text-slate-500">Download a JSON copy of all your profile, resume metadata, applications, skills, and interviews.</p>
        <Button variant="outline" size="sm" onClick={exportData}><Download className="h-4 w-4" /> Export My Data (JSON)</Button>
      </Card>

      <Card className="space-y-3 border-rose-200 dark:border-rose-900/60">
        <h2 className="font-semibold text-rose-600">Danger Zone</h2>
        <p className="text-sm text-slate-500">Permanently remove your account and cascade-delete your personal records.</p>
        <Button variant="danger" size="sm" onClick={deleteAccount}>Delete Account</Button>
      </Card>
    </div>
  );
}
