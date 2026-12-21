import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '@/services/api';
import { Card, EmptyState, PageHeader, Skeleton } from '@/components/ui';

export function AnalyticsPage() {
  const { data: appStats, isLoading: l1 } = useQuery({
    queryKey: ['analytics-apps'],
    queryFn: () =>
      api.get<{
        monthlyTrend: Array<{ month: string; applications: number; interviews: number; offers: number }>;
        rates: { rejectionRate: number; interviewConversionRate: number; offerConversionRate: number };
        resumeScoreHistory: Array<{ date: string; score: number }>;
      }>('/analytics/applications'),
  });

  const { data: skillStats, isLoading: l2 } = useQuery({
    queryKey: ['analytics-skills'],
    queryFn: () =>
      api.get<{
        topRequestedSkills: Array<{ skill: string; count: number }>;
        skillStatusBreakdown: Array<{ status: string; count: number }>;
      }>('/analytics/skills'),
  });

  if (l1 || l2) return <Skeleton className="h-96" />;

  return (
    <div className="space-y-6">
      <PageHeader title="Career Analytics" description="All charts and conversion metrics are calculated from real stored database records." />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card><p className="text-xs font-semibold uppercase text-slate-500">Interview Conversion</p><p className="mt-1 text-3xl font-bold text-violet-600">{appStats?.rates.interviewConversionRate ?? 0}%</p></Card>
        <Card><p className="text-xs font-semibold uppercase text-slate-500">Offer Conversion</p><p className="mt-1 text-3xl font-bold text-emerald-600">{appStats?.rates.offerConversionRate ?? 0}%</p></Card>
        <Card><p className="text-xs font-semibold uppercase text-slate-500">Rejection Rate</p><p className="mt-1 text-3xl font-bold text-rose-600">{appStats?.rates.rejectionRate ?? 0}%</p></Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-white">Monthly Application Activity</h2>
          {!appStats?.monthlyTrend.length ? (
            <EmptyState title="No trend data yet" description="Add job applications to see monthly activity trends." />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={appStats.monthlyTrend}>
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="applications" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="interviews" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-white">Resume Quality Score History</h2>
          {!appStats?.resumeScoreHistory.length ? (
            <EmptyState title="No resume analyses yet" description="Analyze a resume to track score progression over time." />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={appStats.resumeScoreHistory}>
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="score" stroke="#7c3aed" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <Card>
        <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-white">Most Frequently Requested Skills</h2>
        {!skillStats?.topRequestedSkills.length ? (
          <EmptyState title="No skill demand data yet" description="Run job matches to discover the most requested skills across your target roles." />
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={skillStats.topRequestedSkills} layout="vertical">
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="skill" width={110} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#6366f1" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    </div>
  );
}
