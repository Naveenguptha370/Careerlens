import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckSquare, Plus, Square, Trash2 } from 'lucide-react';
import { api } from '@/services/api';
import { Button, Card, EmptyState, Input, Label, PageHeader, Select, Skeleton, StatusBadge } from '@/components/ui';
import type { LearningGoal, UserSkill } from '@/types';

export function SkillsPage() {
  const qc = useQueryClient();
  const { data: skills, isLoading } = useQuery({ queryKey: ['skills'], queryFn: () => api.get<UserSkill[]>('/skills') });
  const [name, setName] = useState('');
  const [category, setCategory] = useState<'TECHNICAL' | 'SOFT' | 'DOMAIN' | 'TOOL'>('TECHNICAL');
  const [status, setStatus] = useState<'NOT_STARTED' | 'LEARNING' | 'FAMILIAR' | 'PROFICIENT'>('LEARNING');
  const [proficiency, setProficiency] = useState(40);

  const addMut = useMutation({
    mutationFn: () => api.post('/skills', { name, category, status, proficiency }),
    onSuccess: () => {
      setName('');
      qc.invalidateQueries({ queryKey: ['skills'] });
    },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, nextStatus, nextProf }: { id: string; nextStatus: string; nextProf: number }) =>
      api.patch(`/skills/${id}`, { status: nextStatus, proficiency: nextProf }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['skills'] }),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => api.delete(`/skills/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['skills'] }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Skill Management"
        description="Track technical, tool, domain, and soft skill proficiency manually."
        actions={<Link to="/skills/gap"><Button variant="outline" size="sm">View Skill Gaps</Button></Link>}
      />

      <Card>
        <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) addMut.mutate(); }} className="grid gap-3 md:grid-cols-5 items-end">
          <div className="md:col-span-2">
            <Label htmlFor="skillName">Skill Name</Label>
            <Input id="skillName" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Kubernetes" />
          </div>
          <div>
            <Label htmlFor="cat">Category</Label>
            <Select id="cat" value={category} onChange={(e) => setCategory(e.target.value as typeof category)}>
              <option value="TECHNICAL">Technical</option>
              <option value="TOOL">Tool</option>
              <option value="DOMAIN">Domain</option>
              <option value="SOFT">Soft Skill</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="stat">Status ({proficiency}%)</Label>
            <Select id="stat" value={status} onChange={(e) => {
              const v = e.target.value as typeof status;
              setStatus(v);
              setProficiency(v === 'PROFICIENT' ? 90 : v === 'FAMILIAR' ? 65 : v === 'LEARNING' ? 35 : 0);
            }}>
              <option value="NOT_STARTED">Not Started</option>
              <option value="LEARNING">Learning</option>
              <option value="FAMILIAR">Familiar</option>
              <option value="PROFICIENT">Proficient</option>
            </Select>
          </div>
          <Button type="submit" disabled={addMut.isPending}><Plus className="h-4 w-4" /> Save Skill</Button>
        </form>
      </Card>

      {isLoading ? <Skeleton className="h-48" /> : !skills?.length ? (
        <EmptyState title="No skills tracked yet" description="Add your core stack and skills you want to improve." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map((s) => (
            <Card key={s.id} className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">{s.skill.name}</h3>
                  <p className="text-xs text-slate-500">{s.skill.category}</p>
                </div>
                <StatusBadge status={s.status} />
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800">
                <div className="h-2 rounded-full bg-violet-600 transition-all" style={{ width: `${s.proficiency}%` }} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <Select
                  value={s.status}
                  onChange={(e) => {
                    const nextStatus = e.target.value;
                    const nextProf = nextStatus === 'PROFICIENT' ? 90 : nextStatus === 'FAMILIAR' ? 65 : nextStatus === 'LEARNING' ? 35 : 0;
                    updateMut.mutate({ id: s.id, nextStatus, nextProf });
                  }}
                  className="text-xs py-1"
                >
                  <option value="NOT_STARTED">Not Started</option>
                  <option value="LEARNING">Learning</option>
                  <option value="FAMILIAR">Familiar</option>
                  <option value="PROFICIENT">Proficient</option>
                </Select>
                <button onClick={() => deleteMut.mutate(s.id)} className="rounded p-1.5 text-rose-500 hover:bg-rose-50 cursor-pointer" aria-label="Remove skill">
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

export function SkillGapPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['skill-gaps'],
    queryFn: () =>
      api.get<{
        totalMatchesAnalyzed: number;
        totalTrackedSkills: number;
        proficientCount: number;
        sourceNote: string;
        gaps: Array<{ name: string; count: number; currentStatus: string; proficiency: number }>;
      }>('/skills/gap-analysis'),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Skill Gap Analyzer"
        description="Missing skills aggregated from your actual job match history."
        actions={<Link to="/matcher"><Button size="sm">Run Job Match</Button></Link>}
      />
      {isLoading ? <Skeleton className="h-64" /> : data && (
        <>
          <p className="text-xs text-slate-500">{data.sourceNote}</p>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card><p className="text-xs text-slate-500 uppercase font-semibold">Matches Analyzed</p><p className="mt-1 text-3xl font-bold">{data.totalMatchesAnalyzed}</p></Card>
            <Card><p className="text-xs text-slate-500 uppercase font-semibold">Tracked Skills</p><p className="mt-1 text-3xl font-bold">{data.totalTrackedSkills}</p></Card>
            <Card><p className="text-xs text-slate-500 uppercase font-semibold">Proficient</p><p className="mt-1 text-3xl font-bold text-emerald-600">{data.proficientCount}</p></Card>
          </div>
          {!data.gaps.length ? (
            <EmptyState
              title="No recurring skill gaps found"
              description="Compare a resume with target job descriptions to uncover prioritized skill gaps."
              action={<Link to="/matcher"><Button size="sm">Open Job Matcher</Button></Link>}
            />
          ) : (
            <Card>
              <div className="space-y-3">
                {data.gaps.map((g) => (
                  <div key={g.name} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">{g.name}</p>
                      <p className="text-xs text-slate-500">Missing in {g.count} job match{g.count > 1 ? 'es' : ''}</p>
                    </div>
                    <StatusBadge status={g.currentStatus} />
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

export function LearningGoalsPage() {
  const qc = useQueryClient();
  const { data: goals, isLoading } = useQuery({ queryKey: ['learning-goals'], queryFn: () => api.get<LearningGoal[]>('/learning-goals') });
  const [title, setTitle] = useState('');
  const [skillName, setSkillName] = useState('');
  const [milestonesText, setMilestonesText] = useState('');

  const addMut = useMutation({
    mutationFn: () =>
      api.post('/learning-goals', {
        title,
        skillName: skillName || undefined,
        milestones: milestonesText.split('\n').map((l) => l.trim()).filter(Boolean),
      }),
    onSuccess: () => {
      setTitle('');
      setSkillName('');
      setMilestonesText('');
      qc.invalidateQueries({ queryKey: ['learning-goals'] });
    },
  });

  const toggleMut = useMutation({
    mutationFn: ({ goalId, milestoneId, isCompleted }: { goalId: string; milestoneId: string; isCompleted: boolean }) =>
      api.patch(`/learning-goals/${goalId}/milestones/${milestoneId}`, { isCompleted }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['learning-goals'] }),
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Learning Goals" description="Turn skill gaps into concrete milestones with progress tracking." />
      <Card>
        <form onSubmit={(e) => { e.preventDefault(); if (title.trim()) addMut.mutate(); }} className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <Label htmlFor="gTitle">Goal Title</Label>
              <Input id="gTitle" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Learn System Design Fundamentals" />
            </div>
            <div>
              <Label htmlFor="gSkill">Related Skill</Label>
              <Input id="gSkill" value={skillName} onChange={(e) => setSkillName(e.target.value)} placeholder="System Design" />
            </div>
          </div>
          <div>
            <Label htmlFor="gMiles">Milestones (one per line)</Label>
            <textarea
              id="gMiles"
              rows={3}
              value={milestonesText}
              onChange={(e) => setMilestonesText(e.target.value)}
              placeholder={"Read caching & load balancing basics\nDesign a URL shortener end-to-end"}
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <Button type="submit" disabled={addMut.isPending}><Plus className="h-4 w-4" /> Create Goal</Button>
        </form>
      </Card>

      {isLoading ? <Skeleton className="h-48" /> : !goals?.length ? (
        <EmptyState title="No learning goals yet" description="Create a goal above to track your growth milestones." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {goals.map((g) => (
            <Card key={g.id} className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">{g.title}</h3>
                  {g.skillName && <p className="text-xs text-slate-500">Skill: {g.skillName}</p>}
                </div>
                <StatusBadge status={g.status} />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-500">
                  <span>Progress</span><span className="font-semibold">{g.progress}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800">
                  <div className="h-2 rounded-full bg-violet-600 transition-all" style={{ width: `${g.progress}%` }} />
                </div>
              </div>
              <ul className="space-y-1.5">
                {g.milestones.map((m) => (
                  <li key={m.id}>
                    <button
                      onClick={() => toggleMut.mutate({ goalId: g.id, milestoneId: m.id, isCompleted: !m.isCompleted })}
                      className="flex w-full items-center gap-2 rounded-md p-1.5 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {m.isCompleted ? <CheckSquare className="h-4 w-4 text-emerald-600 shrink-0" /> : <Square className="h-4 w-4 text-slate-400 shrink-0" />}
                      <span className={m.isCompleted ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-200'}>{m.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
