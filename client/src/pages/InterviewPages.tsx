import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Plus, Sparkles } from 'lucide-react';
import { api } from '@/services/api';
import { Button, Card, DemoBadge, EmptyState, ErrorBanner, Input, Label, PageHeader, Select, Skeleton, StatusBadge, Textarea } from '@/components/ui';
import { formatDate } from '@/utils/cn';
import type { Interview } from '@/types';

export function InterviewsPage() {
  const qc = useQueryClient();
  const { data: interviews, isLoading } = useQuery({ queryKey: ['interviews'], queryFn: () => api.get<Interview[]>('/interviews') });
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [type, setType] = useState('MIXED');

  const createMut = useMutation({
    mutationFn: () => api.post<Interview>('/interviews', { title, company: company || undefined, role: role || undefined, type }),
    onSuccess: () => {
      setTitle(''); setCompany(''); setRole('');
      qc.invalidateQueries({ queryKey: ['interviews'] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Interview Preparation" description="Generate role-specific questions and practice mock interview sessions." />
      <Card>
        <form onSubmit={(e) => { e.preventDefault(); createMut.mutate(); }} className="grid gap-3 md:grid-cols-5 items-end">
          <div><Label>Session Title</Label><Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Frontend Technical Round" /></div>
          <div><Label>Company</Label><Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Northstar" /></div>
          <div><Label>Role</Label><Input value={role} onChange={(e) => setRole(e.target.value)} placeholder="React Engineer" /></div>
          <div>
            <Label>Focus</Label>
            <Select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="MIXED">Mixed</option>
              <option value="TECHNICAL">Technical</option>
              <option value="BEHAVIORAL">Behavioral</option>
              <option value="HR">HR</option>
              <option value="SCENARIO">Scenario</option>
              <option value="PROBLEM_SOLVING">Problem Solving</option>
            </Select>
          </div>
          <Button type="submit" disabled={createMut.isPending}><Plus className="h-4 w-4" /> Create</Button>
        </form>
      </Card>

      {isLoading ? <Skeleton className="h-48" /> : !interviews?.length ? (
        <EmptyState title="No interview sessions yet" description="Create a preparation session above to generate tailored questions." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {interviews.map((int) => (
            <Card key={int.id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">{int.title}</h3>
                    <p className="text-xs text-slate-500">{int.company || 'Practice'} · {int.type} · {formatDate(int.scheduledAt)}</p>
                  </div>
                  <StatusBadge status={int.status} />
                </div>
                <p className="mt-2 text-xs text-slate-500">{int._count?.questions ?? 0} questions generated</p>
              </div>
              <Link to={`/interviews/${int.id}/mock`}>
                <Button size="sm" className="w-full"><MessageSquare className="h-4 w-4" /> Open Mock Interview</Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function MockInterviewPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const { data: interview, isLoading, error } = useQuery({
    queryKey: ['interview', id],
    queryFn: () => api.get<Interview>(`/interviews/${id}`),
    enabled: Boolean(id),
  });

  const genMut = useMutation({
    mutationFn: () => api.post(`/interviews/${id}/questions`, { count: 6 }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interview', id] }),
  });

  const answerMut = useMutation({
    mutationFn: ({ questionId, answerText }: { questionId: string; answerText: string }) =>
      api.post(`/interviews/${id}/answers`, { questionId, answerText }),
    onSuccess: (_data, vars) => {
      setDrafts((prev) => ({ ...prev, [vars.questionId]: '' }));
      qc.invalidateQueries({ queryKey: ['interview', id] });
    },
  });

  if (isLoading) return <Skeleton className="h-80" />;
  if (error || !interview) return <ErrorBanner message={error instanceof Error ? error.message : 'Interview not found.'} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={interview.title}
        description={`${interview.company || 'Practice'} · ${interview.type} Mock Interview`}
        actions={
          <Button size="sm" onClick={() => genMut.mutate()} disabled={genMut.isPending}>
            <Sparkles className="h-4 w-4" /> {genMut.isPending ? 'Generating...' : 'Generate Questions'}
          </Button>
        }
      />

      {!interview.questions?.length ? (
        <EmptyState
          title="No questions generated yet"
          description="Click Generate Questions to create technical, behavioral, and scenario prompts."
          action={<Button onClick={() => genMut.mutate()} disabled={genMut.isPending}>Generate 6 Questions</Button>}
        />
      ) : (
        <div className="space-y-4">
          {interview.questions.map((q, idx) => (
            <Card key={q.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase text-violet-600">Q{idx + 1} · {q.category} · {q.difficulty}</span>
              </div>
              <p className="font-semibold text-slate-900 dark:text-white">{q.question}</p>
              {q.sampleGuidance && <p className="text-xs text-slate-500">Guidance: {q.sampleGuidance}</p>}

              <div className="space-y-2 pt-2">
                <Textarea
                  rows={3}
                  value={drafts[q.id] || ''}
                  onChange={(e) => setDrafts((p) => ({ ...p, [q.id]: e.target.value }))}
                  placeholder="Write your practice answer (at least 10 characters)..."
                />
                <Button
                  size="sm"
                  disabled={answerMut.isPending || (drafts[q.id] || '').trim().length < 10}
                  onClick={() => answerMut.mutate({ questionId: q.id, answerText: drafts[q.id] })}
                >
                  Submit Answer & Get Feedback
                </Button>
              </div>

              {q.answers?.map((a) => (
                <div key={a.id} className="rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-800/60 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">Clarity Estimate: {a.clarityScore}/100</span>
                    {a.isDemoMode && <DemoBadge />}
                  </div>
                  <p className="text-slate-700 dark:text-slate-200">{a.feedback}</p>
                </div>
              ))}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
