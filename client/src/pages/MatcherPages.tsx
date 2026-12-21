import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GitCompare } from 'lucide-react';
import { api } from '@/services/api';
import { Button, Card, DemoBadge, EmptyState, ErrorBanner, Input, Label, PageHeader, Select, Skeleton, Textarea } from '@/components/ui';
import { formatDate } from '@/utils/cn';
import type { JobDescription, JobMatch, ResumeItem } from '@/types';

export function JobMatcherPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: resumes } = useQuery({ queryKey: ['resumes'], queryFn: () => api.get<ResumeItem[]>('/resumes') });
  const { data: jobs } = useQuery({ queryKey: ['jobs-all'], queryFn: () => api.get<JobDescription[]>('/jobs') });
  const { data: matches } = useQuery({ queryKey: ['job-matches'], queryFn: () => api.get<JobMatch[]>('/job-matches') });

  const [resumeId, setResumeId] = useState('');
  const [jobDescriptionId, setJobDescriptionId] = useState('');
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  const matchMut = useMutation({
    mutationFn: () =>
      api.post<JobMatch>('/job-matches', {
        resumeId: resumeId || resumes?.[0]?.id,
        ...(jobDescriptionId ? { jobDescriptionId } : { title, company, description }),
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['job-matches'] });
      navigate(`/matcher/${res.id}`);
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Match failed.'),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    matchMut.mutate();
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Job Description Matcher" description="Compare your selected resume against a saved job or pasted description." />

      <Card>
        <form onSubmit={submit} className="space-y-4">
          {error && <ErrorBanner message={error} />}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="resume">Select Resume</Label>
              <Select id="resume" value={resumeId || resumes?.[0]?.id || ''} onChange={(e) => setResumeId(e.target.value)}>
                {!resumes?.length && <option value="">No resumes uploaded yet</option>}
                {resumes?.map((r) => <option key={r.id} value={r.id}>{r.title} (v{r.version})</option>)}
              </Select>
            </div>
            <div>
              <Label htmlFor="job">Saved / Catalog Job (Optional)</Label>
              <Select id="job" value={jobDescriptionId} onChange={(e) => setJobDescriptionId(e.target.value)}>
                <option value="">Or paste a custom job description below</option>
                {jobs?.map((j) => <option key={j.id} value={j.id}>{j.title} — {j.company}</option>)}
              </Select>
            </div>
          </div>

          {!jobDescriptionId && (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="title">Target Role Title</Label>
                  <Input id="title" required={!jobDescriptionId} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Full-Stack Engineer" />
                </div>
                <div>
                  <Label htmlFor="company">Company</Label>
                  <Input id="company" required={!jobDescriptionId} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Acme Corp" />
                </div>
              </div>
              <div>
                <Label htmlFor="desc">Job Description</Label>
                <Textarea id="desc" rows={5} required={!jobDescriptionId} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Paste the full job requirements and responsibilities..." />
              </div>
            </>
          )}

          <Button type="submit" disabled={matchMut.isPending || !resumes?.length}>
            <GitCompare className="h-4 w-4" /> {matchMut.isPending ? 'Comparing...' : 'Run Match Analysis'}
          </Button>
        </form>
      </Card>

      <Card>
        <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-white">Match History</h2>
        {!matches?.length ? (
          <EmptyState title="No matches yet" description="Run your first comparison above to see skill alignment and missing keywords." />
        ) : (
          <div className="space-y-2.5">
            {matches.map((m) => (
              <Link key={m.id} to={`/matcher/${m.id}`} className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5 hover:border-violet-400 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-900 dark:text-white">{m.jobDescription?.title} · {m.jobDescription?.company}</span>
                    {m.isDemoMode && <DemoBadge />}
                  </div>
                  <p className="text-xs text-slate-500">Resume: {m.resume?.title} · {formatDate(m.createdAt)}</p>
                </div>
                <span className="text-lg font-bold text-violet-600">{m.compatibilityScore}%</span>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export function JobMatchResultsPage() {
  const { id } = useParams<{ id: string }>();
  const { data: m, isLoading, error } = useQuery({
    queryKey: ['job-match', id],
    queryFn: () => api.get<JobMatch>(`/job-matches/${id}`),
    enabled: Boolean(id),
  });

  if (isLoading) return <Skeleton className="h-80" />;
  if (error || !m) return <ErrorBanner message={error instanceof Error ? error.message : 'Match result not found.'} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Match: ${m.jobDescription?.title} @ ${m.jobDescription?.company}`}
        description={`Compared against "${m.resume?.title}" · ${formatDate(m.createdAt)}`}
        actions={
          <div className="flex items-center gap-2">
            {m.isDemoMode && <DemoBadge />}
            <Link to="/matcher"><Button variant="outline" size="sm">New Match</Button></Link>
          </div>
        }
      />

      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
        {m.disclaimer}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="text-center">
          <p className="text-xs font-semibold uppercase text-slate-500">Compatibility Estimate</p>
          <p className="mt-2 text-5xl font-extrabold text-violet-600">{m.compatibilityScore}%</p>
        </Card>
        <Card className="text-center">
          <p className="text-xs font-semibold uppercase text-slate-500">Keyword Coverage</p>
          <p className="mt-2 text-5xl font-extrabold text-indigo-600">{m.keywordCoverage}%</p>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <h3 className="mb-3 font-semibold text-emerald-600">Matched Skills ({m.matchedSkills.length})</h3>
          <div className="flex flex-wrap gap-1.5">
            {m.matchedSkills.map((s) => <span key={s} className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">{s}</span>)}
          </div>
        </Card>
        <Card>
          <h3 className="mb-3 font-semibold text-amber-600">Partial Matches ({m.partialSkills.length})</h3>
          <div className="flex flex-wrap gap-1.5">
            {m.partialSkills.length ? m.partialSkills.map((s) => <span key={s} className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 dark:bg-amber-950 dark:text-amber-300">{s}</span>) : <span className="text-xs text-slate-500">None</span>}
          </div>
        </Card>
        <Card>
          <h3 className="mb-3 font-semibold text-rose-600">Missing Skills ({m.missingSkills.length})</h3>
          <div className="flex flex-wrap gap-1.5">
            {m.missingSkills.length ? m.missingSkills.map((s) => <span key={s} className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 dark:bg-rose-950 dark:text-rose-300">{s}</span>) : <span className="text-xs text-slate-500">None detected</span>}
          </div>
        </Card>
      </div>

      <Card>
        <h3 className="mb-3 font-semibold text-slate-900 dark:text-white">Recommendations & Experience Gaps</h3>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
          {m.experienceGaps.map((g) => <li key={g}>{g}</li>)}
          {m.recommendations.map((r) => <li key={r}>{r}</li>)}
        </ul>
      </Card>
    </div>
  );
}
