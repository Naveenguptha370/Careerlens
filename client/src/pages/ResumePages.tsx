import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, FileText, Sparkles, Star, Trash2, Upload } from 'lucide-react';
import { api, getAccessToken } from '@/services/api';
import { Button, Card, DemoBadge, EmptyState, ErrorBanner, Input, Label, PageHeader, Skeleton, StatusBadge } from '@/components/ui';
import { formatDate, formatFileSize } from '@/utils/cn';
import type { ResumeAnalysis, ResumeItem } from '@/types';

export function ResumesPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: resumes, isLoading, error } = useQuery({
    queryKey: ['resumes'],
    queryFn: () => api.get<ResumeItem[]>('/resumes'),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => api.delete(`/resumes/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['resumes'] }),
  });

  const primaryMut = useMutation({
    mutationFn: (id: string) => api.patch(`/resumes/${id}`, { isPrimary: true }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['resumes'] }),
  });

  const analyzeMut = useMutation({
    mutationFn: (id: string) => api.post<ResumeAnalysis>(`/analysis/${id}`),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['resumes'] });
      navigate(`/analyzer/${res.resumeId}`);
    },
  });

  const downloadResume = async (r: ResumeItem) => {
    const token = getAccessToken();
    const res = await fetch(`/api/resumes/${r.id}/download`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = r.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resume Management"
        description="Upload PDF or DOCX resume versions, inspect parsed sections, and run quality analysis."
        actions={<Link to="/resumes/upload"><Button><Upload className="h-4 w-4" /> Upload Resume</Button></Link>}
      />

      {error && <ErrorBanner message={error instanceof Error ? error.message : 'Failed to load resumes.'} />}

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-40" /><Skeleton className="h-40" /></div>
      ) : !resumes?.length ? (
        <EmptyState
          title="No resumes uploaded yet"
          description="Upload a PDF or DOCX resume to extract skills and run your first quality estimate."
          action={<Link to="/resumes/upload"><Button><Upload className="h-4 w-4" /> Upload First Resume</Button></Link>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {resumes.map((r) => (
            <Card key={r.id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-violet-50 p-2.5 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-slate-900 dark:text-white">{r.title}</h3>
                        {r.isPrimary && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-medium text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                            <Star className="h-3 w-3" /> Primary
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">{r.fileName} · v{r.version} · {formatFileSize(r.fileSize)}</p>
                      <p className="mt-1 text-xs text-slate-400">Uploaded {formatDate(r.createdAt)}</p>
                    </div>
                  </div>
                  {r.latestScore !== null && (
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-sm font-bold text-slate-900 dark:bg-slate-800 dark:text-white">
                      {r.latestScore}/100
                    </span>
                  )}
                </div>

                {r.parsedData?.skills?.length ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {r.parsedData.skills.slice(0, 8).map((s) => (
                      <span key={s} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {s}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <Button size="sm" onClick={() => analyzeMut.mutate(r.id)} disabled={analyzeMut.isPending}>
                  <Sparkles className="h-3.5 w-3.5" /> {analyzeMut.isPending ? 'Analyzing...' : 'Analyze'}
                </Button>
                {r.latestScore !== null && (
                  <Link to={`/analyzer/${r.id}`}><Button variant="outline" size="sm">View Report</Button></Link>
                )}
                {!r.isPrimary && (
                  <Button variant="ghost" size="sm" onClick={() => primaryMut.mutate(r.id)}>Set Primary</Button>
                )}
                <Button variant="ghost" size="sm" onClick={() => downloadResume(r)} aria-label="Download resume">
                  <Download className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => deleteMut.mutate(r.id)} aria-label="Delete resume" className="ml-auto text-rose-600 hover:bg-rose-50">
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function ResumeUploadPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF or DOCX file.');
      return;
    }
    setError('');
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      if (title.trim()) form.append('title', title.trim());
      await api.post<ResumeItem>('/resumes/upload', form);
      qc.invalidateQueries({ queryKey: ['resumes'] });
      navigate('/resumes');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="Upload Resume" description="Accepted formats: PDF, DOC, DOCX (max 5 MB). Files are stored privately." />
      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <ErrorBanner message={error} />}
          <div>
            <Label htmlFor="title">Resume Label (Optional)</Label>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Full-Stack Engineer 2026" />
          </div>
          <div>
            <Label htmlFor="file">Resume File</Label>
            <input
              id="file"
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-violet-600 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-violet-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            />
          </div>
          <div className="flex gap-2 pt-2">
            <Button type="submit" disabled={uploading}>{uploading ? 'Uploading & Parsing...' : 'Upload Resume'}</Button>
            <Link to="/resumes"><Button type="button" variant="outline">Cancel</Button></Link>
          </div>
        </form>
      </Card>
    </div>
  );
}

export function ResumeAnalyzerPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: resumes } = useQuery({ queryKey: ['resumes'], queryFn: () => api.get<ResumeItem[]>('/resumes') });
  const { data: history, isLoading } = useQuery({ queryKey: ['analysis-history'], queryFn: () => api.get<ResumeAnalysis[]>('/analysis/history') });

  const runAnalysis = useMutation({
    mutationFn: (resumeId: string) => api.post<ResumeAnalysis>(`/analysis/${resumeId}`),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['analysis-history'] });
      qc.invalidateQueries({ queryKey: ['resumes'] });
      navigate(`/analyzer/${res.resumeId}`);
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="AI Resume Analyzer" description="Platform-generated quality estimates across structure, clarity, keywords, and impact." />

      <Card>
        <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">Run a New Analysis</h2>
        {!resumes?.length ? (
          <p className="text-sm text-slate-500">
            Upload a resume first to run analysis. <Link to="/resumes/upload" className="font-medium text-violet-600 underline">Upload Resume</Link>
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {resumes.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                <div className="min-w-0 pr-2">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{r.title}</p>
                  <p className="text-xs text-slate-500">v{r.version}</p>
                </div>
                <Button size="sm" onClick={() => runAnalysis.mutate(r.id)} disabled={runAnalysis.isPending}>
                  <Sparkles className="h-3.5 w-3.5" /> Analyze
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-white">Analysis History</h2>
        {isLoading ? <Skeleton className="h-32" /> : !history?.length ? (
          <EmptyState title="No analyses yet" description="Select a resume above to generate your first structured report." />
        ) : (
          <div className="space-y-2.5">
            {history.map((h) => (
              <Link key={h.id} to={`/analyzer/${h.resumeId}`} className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5 hover:border-violet-400 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-900 dark:text-white">{h.resume?.title || 'Resume'}</span>
                    {h.isDemoMode && <DemoBadge />}
                  </div>
                  <p className="text-xs text-slate-500">{formatDate(h.createdAt)}</p>
                </div>
                <span className="text-lg font-bold text-violet-600">{h.overallScore}/100</span>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export function ResumeAnalysisResultsPage() {
  const { resumeId } = useParams<{ resumeId: string }>();
  const { data, isLoading, error } = useQuery({
    queryKey: ['analysis', resumeId],
    queryFn: () => api.get<{ latest: ResumeAnalysis; history: ResumeAnalysis[] }>(`/analysis/${resumeId}`),
    enabled: Boolean(resumeId),
  });

  if (isLoading) return <Skeleton className="h-96" />;
  if (error || !data) return <ErrorBanner message={error instanceof Error ? error.message : 'Analysis not found.'} />;

  const a = data.latest;
  const chartData = Object.entries(a.scores).map(([k, v]) => ({ section: k.charAt(0).toUpperCase() + k.slice(1), score: v }));

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Analysis: ${a.resume?.title || 'Resume'}`}
        description={`Generated ${formatDate(a.createdAt)} · Estimated Quality Score`}
        actions={
          <div className="flex items-center gap-2">
            {a.isDemoMode && <DemoBadge />}
            <Link to="/analyzer"><Button variant="outline" size="sm">Back to Analyzer</Button></Link>
          </div>
        }
      />

      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
        {a.disclaimer}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="flex flex-col items-center justify-center text-center">
          <p className="text-xs font-semibold uppercase text-slate-500">Overall Quality Estimate</p>
          <p className="mt-2 text-6xl font-extrabold text-violet-600">{a.overallScore}</p>
          <p className="text-sm text-slate-500">out of 100</p>
        </Card>
        <Card className="lg:col-span-2">
          <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">Section-wise Scores</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="section" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="score" fill="#7c3aed" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <h3 className="mb-3 font-semibold text-emerald-600">Strengths</h3>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
            {a.strengths.map((s) => <li key={s}>{s}</li>)}
          </ul>
        </Card>
        <Card>
          <h3 className="mb-3 font-semibold text-rose-600">Weaknesses & Gaps</h3>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
            {a.weaknesses.map((w) => <li key={w}>{w}</li>)}
            {a.missingSections.map((m) => <li key={m}>Missing section: <strong>{m}</strong></li>)}
          </ul>
        </Card>
      </div>

      <Card>
        <h3 className="mb-3 font-semibold text-slate-900 dark:text-white">Actionable Suggestions</h3>
        <div className="space-y-2.5">
          {a.suggestions.map((s, i) => (
            <div key={i} className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">{s.section}</p>
                <p className="text-sm text-slate-700 dark:text-slate-300">{s.advice}</p>
              </div>
              <StatusBadge status={s.priority} />
            </div>
          ))}
        </div>
      </Card>

      {a.bulletImprovements.length > 0 && (
        <Card>
          <h3 className="mb-3 font-semibold text-slate-900 dark:text-white">Suggested Bullet Improvements (Review Before Using)</h3>
          <div className="space-y-3">
            {a.bulletImprovements.map((b, i) => (
              <div key={i} className="rounded-lg bg-slate-50 p-3.5 text-sm dark:bg-slate-800/60">
                <p className="text-xs text-slate-500">Original:</p>
                <p className="text-slate-700 dark:text-slate-300">{b.original}</p>
                <p className="mt-2 text-xs font-semibold text-violet-600">Suggested Revision:</p>
                <p className="font-medium text-slate-900 dark:text-white">{b.suggested}</p>
                <p className="mt-1 text-xs text-slate-500">Why: {b.reason}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
