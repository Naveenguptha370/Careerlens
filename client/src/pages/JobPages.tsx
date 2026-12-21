import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark, BookmarkCheck, Briefcase, Plus, Search } from 'lucide-react';
import { api } from '@/services/api';
import { Button, Card, EmptyState, Input, Label, PageHeader, Select, Skeleton, Textarea } from '@/components/ui';
import type { JobDescription } from '@/types';

export function JobDiscoveryPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');

  const { data: jobs, isLoading } = useQuery({
    queryKey: ['jobs', search, workMode],
    queryFn: () => {
      const p = new URLSearchParams();
      if (search) p.set('search', search);
      if (workMode) p.set('workMode', workMode);
      return api.get<JobDescription[]>(`/jobs?${p.toString()}`);
    },
  });

  const saveMut = useMutation({
    mutationFn: (job: JobDescription) => (job.isSaved ? api.delete(`/jobs/saved/${job.id}`) : api.post('/jobs/saved', { jobDescriptionId: job.id })),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['jobs'] });
      qc.invalidateQueries({ queryKey: ['saved-jobs'] });
    },
  });

  const addMut = useMutation({
    mutationFn: () => api.post('/jobs', { title, company, location: location || undefined, description }),
    onSuccess: () => {
      setTitle(''); setCompany(''); setLocation(''); setDescription(''); setShowAdd(false);
      qc.invalidateQueries({ queryKey: ['jobs'] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Discovery"
        description="Search curated catalog roles or save your own target job descriptions."
        actions={
          <>
            <Link to="/jobs/saved"><Button variant="outline" size="sm"><Bookmark className="h-4 w-4" /> Saved Jobs</Button></Link>
            <Button size="sm" onClick={() => setShowAdd(!showAdd)}><Plus className="h-4 w-4" /> Add Job</Button>
          </>
        }
      />

      {showAdd && (
        <Card>
          <form onSubmit={(e) => { e.preventDefault(); addMut.mutate(); }} className="space-y-3">
            <div className="grid gap-3 md:grid-cols-3">
              <div><Label>Role Title</Label><Input required value={title} onChange={(e) => setTitle(e.target.value)} /></div>
              <div><Label>Company</Label><Input required value={company} onChange={(e) => setCompany(e.target.value)} /></div>
              <div><Label>Location</Label><Input value={location} onChange={(e) => setLocation(e.target.value)} /></div>
            </div>
            <div><Label>Description</Label><Textarea rows={4} required minLength={20} value={description} onChange={(e) => setDescription(e.target.value)} /></div>
            <Button type="submit" disabled={addMut.isPending}>Save Listing</Button>
          </form>
        </Card>
      )}

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search role, company, or skill..." className="pl-9" />
        </div>
        <Select value={workMode} onChange={(e) => setWorkMode(e.target.value)} className="w-40">
          <option value="">All Modes</option>
          <option value="REMOTE">Remote</option>
          <option value="HYBRID">Hybrid</option>
          <option value="ONSITE">Onsite</option>
        </Select>
      </div>

      {isLoading ? <Skeleton className="h-64" /> : !jobs?.length ? (
        <EmptyState title="No jobs matched your filters" description="Try clearing filters or add a job listing manually." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {jobs.map((j) => (
            <Card key={j.id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">{j.title}</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{j.company}{j.location ? ` · ${j.location}` : ''}</p>
                    {j.salaryRange && <p className="mt-1 text-xs font-medium text-emerald-600">{j.salaryRange}</p>}
                  </div>
                  <button onClick={() => saveMut.mutate(j)} className="rounded-lg p-2 text-violet-600 hover:bg-violet-50 cursor-pointer" aria-label={j.isSaved ? 'Unsave job' : 'Save job'}>
                    {j.isSaved ? <BookmarkCheck className="h-5 w-5" /> : <Bookmark className="h-5 w-5" />}
                  </button>
                </div>
                <p className="mt-2 line-clamp-3 text-sm text-slate-500">{j.description}</p>
                {j.requiredSkills.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {j.requiredSkills.slice(0, 6).map((s) => (
                      <span key={s} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] dark:bg-slate-800">{s}</span>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <Link to="/matcher"><Button variant="outline" size="sm">Match Resume</Button></Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function SavedJobsPage() {
  const qc = useQueryClient();
  const { data: saved, isLoading } = useQuery({
    queryKey: ['saved-jobs'],
    queryFn: () => api.get<Array<{ id: string; savedAt: string; job: JobDescription }>>('/jobs/saved'),
  });

  const applyMut = useMutation({
    mutationFn: (id: string) => api.post(`/jobs/saved/${id}/apply`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['applications'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const removeMut = useMutation({
    mutationFn: (id: string) => api.delete(`/jobs/saved/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['saved-jobs'] }),
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Saved Jobs" description="Convert saved job listings directly into tracked applications." />
      {isLoading ? <Skeleton className="h-48" /> : !saved?.length ? (
        <EmptyState title="No saved jobs yet" description="Bookmark jobs from Job Discovery to keep them handy." action={<Link to="/jobs"><Button size="sm">Explore Jobs</Button></Link>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {saved.map((item) => (
            <Card key={item.id} className="space-y-3">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">{item.job.title}</h3>
                <p className="text-sm text-slate-500">{item.job.company}{item.job.location ? ` · ${item.job.location}` : ''}</p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => applyMut.mutate(item.id)} disabled={applyMut.isPending}>
                  <Briefcase className="h-3.5 w-3.5" /> Convert to Application
                </Button>
                <Button variant="outline" size="sm" onClick={() => removeMut.mutate(item.id)}>Remove</Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
