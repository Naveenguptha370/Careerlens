import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { Button, Card, ErrorBanner, PageHeader, Skeleton, StatusBadge } from '@/components/ui';
import { formatDate } from '@/utils/cn';

interface AdminOverview {
  metrics: {
    totalUsers: number;
    activeUsers: number;
    totalResumes: number;
    totalAnalyses: number;
    totalMatches: number;
    totalApplications: number;
    totalAiTokens: number;
    estimatedAiCostUsd: number;
  };
  recentActivity: Array<{ id: string; action: string; entityType?: string | null; createdAt: string }>;
}

export function AdminDashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => api.get<AdminOverview>('/admin/overview'),
  });

  if (isLoading) return <Skeleton className="h-72" />;
  if (error || !data) return <ErrorBanner message={error instanceof Error ? error.message : 'Admin access required.'} />;

  const m = data.metrics;
  const items = [
    ['Total Users', m.totalUsers],
    ['Active Users', m.activeUsers],
    ['Resumes Stored', m.totalResumes],
    ['AI Analyses', m.totalAnalyses],
    ['Job Matches', m.totalMatches],
    ['Applications', m.totalApplications],
    ['AI Tokens', m.totalAiTokens.toLocaleString()],
    ['Est. AI Cost', `$${m.estimatedAiCostUsd.toFixed(4)}`],
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Dashboard"
        description="Platform-level metrics and audit activity (no private resume contents exposed)."
        actions={
          <>
            <Link to="/admin/users"><Button variant="outline" size="sm">Manage Users</Button></Link>
            <Link to="/admin/analytics"><Button size="sm">Platform Analytics</Button></Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map(([label, val]) => (
          <Card key={String(label)}>
            <p className="text-xs font-semibold uppercase text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{val}</p>
          </Card>
        ))}
      </div>

      <Card>
        <h2 className="mb-3 font-semibold text-slate-900 dark:text-white">Recent Platform Activity</h2>
        <div className="space-y-2 text-sm">
          {data.recentActivity.map((a) => (
            <div key={a.id} className="flex items-center justify-between border-b border-slate-100 py-2 last:border-0 dark:border-slate-800">
              <span className="font-mono text-xs text-slate-700 dark:text-slate-300">{a.action}</span>
              <span className="text-xs text-slate-400">{formatDate(a.createdAt)}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function AdminUsersPage() {
  const qc = useQueryClient();
  const { data: users, isLoading, error } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () =>
      api.get<Array<{ id: string; email: string; fullName: string; role: string; status: string; createdAt: string; _count: { resumes: number; jobApplications: number } }>>('/admin/users'),
  });

  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'ACTIVE' | 'SUSPENDED' }) => api.patch(`/admin/users/${id}/status`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  if (isLoading) return <Skeleton className="h-72" />;
  if (error) return <ErrorBanner message="Unable to load user directory." />;

  return (
    <div className="space-y-6">
      <PageHeader title="Admin User Management" description="Review registered accounts and suspend or reactivate access." />
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
            <tr><th className="py-2 pr-4">User</th><th className="py-2 pr-4">Role</th><th className="py-2 pr-4">Status</th><th className="py-2 pr-4">Activity</th><th className="py-2 text-right">Action</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {users?.map((u) => (
              <tr key={u.id}>
                <td className="py-3 pr-4">
                  <p className="font-medium text-slate-900 dark:text-white">{u.fullName}</p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </td>
                <td className="py-3 pr-4 text-xs font-semibold">{u.role}</td>
                <td className="py-3 pr-4"><StatusBadge status={u.status} /></td>
                <td className="py-3 pr-4 text-xs text-slate-500">{u._count.resumes} resumes · {u._count.jobApplications} apps</td>
                <td className="py-3 text-right">
                  {u.role !== 'ADMIN' && (
                    <Button
                      variant={u.status === 'ACTIVE' ? 'outline' : 'primary'}
                      size="sm"
                      onClick={() => statusMut.mutate({ id: u.id, status: u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' })}
                    >
                      {u.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

export function AdminAnalyticsPage() {
  return <AdminDashboardPage />;
}
