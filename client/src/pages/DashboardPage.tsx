import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Briefcase, Calendar, FileText, GitCompare, Plus, Sparkles, TrendingUp, Upload } from 'lucide-react';
import { api } from '@/services/api';
import { Button, Card, DemoBadge, EmptyState, ErrorBanner, PageHeader, Skeleton, StatusBadge } from '@/components/ui';
import { formatDate, humanizeStatus } from '@/utils/cn';
import type { Interview, JobApplication } from '@/types';

interface DashboardData {
  stats: {
    totalApplications: number;
    activeApplications: number;
    interviewsScheduled: number;
    offersReceived: number;
    rejectedApplications: number;
    savedJobs: number;
    resumeScore: number | null;
    resumeScoreIsDemo: boolean;
    conversionRate: number;
    skillProgress: number;
  };
  statusBreakdown: Array<{ status: string; count: number }>;
  recentApplications: JobApplication[];
  upcomingInterviews: Interview[];
}

export function DashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get<DashboardData>('/analytics/dashboard'),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
        <Skeleton className="h-72" />
      </div>
    );
  }

  if (error || !data) {
    return <ErrorBanner message={error instanceof Error ? error.message : 'Could not load dashboard metrics.'} />;
  }

  const s = data.stats;
  const kpis = [
    { label: 'Total Applications', value: s.totalApplications, icon: Briefcase, sub: `${s.activeApplications} active` },
    { label: 'Interviews Scheduled', value: s.interviewsScheduled, icon: Calendar, sub: `${s.conversionRate}% conversion` },
    { label: 'Offers Received', value: s.offersReceived, icon: TrendingUp, sub: `${s.rejectedApplications} rejected` },
    { label: 'Resume Score', value: s.resumeScore !== null ? `${s.resumeScore}/100` : '—', icon: Sparkles, sub: `${s.savedJobs} saved jobs`, demo: s.resumeScoreIsDemo },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Live overview calculated from your CareerLens workspace records."
        actions={
          <>
            <Link to="/resumes/upload"><Button variant="outline" size="sm"><Upload className="h-4 w-4" /> Upload Resume</Button></Link>
            <Link to="/matcher"><Button variant="outline" size="sm"><GitCompare className="h-4 w-4" /> Match Job</Button></Link>
            <Link to="/applications"><Button size="sm"><Plus className="h-4 w-4" /> Add Application</Button></Link>
          </>
        }
      />

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Card key={k.label}>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{k.label}</p>
                <Icon className="h-4 w-4 text-violet-600" />
              </div>
              <div className="mt-2 flex items-center gap-2">
                <p className="text-3xl font-bold text-slate-900 dark:text-white">{k.value}</p>
                {k.demo && <DemoBadge />}
              </div>
              <p className="mt-1 text-xs text-slate-500">{k.sub}</p>
            </Card>
          );
        })}
      </div>

      {/* Charts + Upcoming */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-white">Applications by Stage</h2>
          {data.statusBreakdown.length === 0 ? (
            <EmptyState
              title="No applications yet"
              description="Add your first job application to visualize your hiring pipeline."
              action={<Link to="/applications"><Button size="sm">Open Tracker</Button></Link>}
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.statusBreakdown.map((d) => ({ ...d, label: humanizeStatus(d.status) }))}>
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#7c3aed" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Skill Progress</h2>
            <span className="text-sm font-bold text-violet-600">{s.skillProgress}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800">
            <div className="h-2.5 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 transition-all" style={{ width: `${s.skillProgress}%` }} />
          </div>
          <div className="mt-6">
            <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">Upcoming Interviews</h3>
            {data.upcomingInterviews.length === 0 ? (
              <p className="text-xs text-slate-500">No upcoming interviews scheduled yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {data.upcomingInterviews.map((int) => (
                  <li key={int.id} className="rounded-lg border border-slate-200 p-2.5 text-sm dark:border-slate-800">
                    <Link to={`/interviews/${int.id}/mock`} className="font-medium text-slate-900 hover:text-violet-600 dark:text-white">
                      {int.title}
                    </Link>
                    <p className="text-xs text-slate-500">{int.company || 'Practice'} · {formatDate(int.scheduledAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>

      {/* Recent Applications */}
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Recent Applications</h2>
          <Link to="/applications" className="text-xs font-medium text-violet-600 hover:underline">View all</Link>
        </div>
        {data.recentApplications.length === 0 ? (
          <EmptyState
            title="Start tracking your job search"
            description="Keep companies, roles, notes, and status history organized in one place."
            action={<Link to="/applications"><Button size="sm"><FileText className="h-4 w-4" /> Add Application</Button></Link>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
                <tr>
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 pr-4">Company</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {data.recentApplications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">
                      <Link to={`/applications/${app.id}`} className="hover:text-violet-600">{app.role}</Link>
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">{app.company}</td>
                    <td className="py-3 pr-4"><StatusBadge status={app.status} /></td>
                    <td className="py-3 text-slate-500">{formatDate(app.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
