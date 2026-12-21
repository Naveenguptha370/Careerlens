import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LayoutGrid, List, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '@/services/api';
import { Button, Card, EmptyState, ErrorBanner, Input, Label, PageHeader, Select, Skeleton, StatusBadge } from '@/components/ui';
import { formatDate, humanizeStatus } from '@/utils/cn';
import type { JobApplication } from '@/types';

const STATUSES = ['WISHLIST', 'APPLIED', 'UNDER_REVIEW', 'ASSESSMENT', 'INTERVIEW', 'OFFER', 'REJECTED', 'WITHDRAWN'] as const;

export function ApplicationsPage() {
  const qc = useQueryClient();
  const [view, setView] = useState<'table' | 'kanban'>('kanban');
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [location, setLocation] = useState('');
  const [status, setStatus] = useState('APPLIED');

  const { data: apps, isLoading } = useQuery({
    queryKey: ['applications', search],
    queryFn: () => api.get<JobApplication[]>(`/applications${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  });

  const addMut = useMutation({
    mutationFn: () => api.post('/applications', { company, role, location: location || undefined, status }),
    onSuccess: () => {
      setCompany(''); setRole(''); setLocation(''); setShowAdd(false);
      qc.invalidateQueries({ queryKey: ['applications'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const moveMut = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: string }) => api.patch(`/applications/${id}`, { status: nextStatus }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['applications'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => api.delete(`/applications/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['applications'] }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Application Tracker"
        description="Manage applications across Kanban stages or searchable table view."
        actions={
          <>
            <div className="flex rounded-lg border border-slate-300 dark:border-slate-700 p-0.5">
              <button onClick={() => setView('kanban')} className={`rounded-md p-1.5 cursor-pointer ${view === 'kanban' ? 'bg-violet-600 text-white' : 'text-slate-500'}`} aria-label="Kanban view">
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button onClick={() => setView('table')} className={`rounded-md p-1.5 cursor-pointer ${view === 'table' ? 'bg-violet-600 text-white' : 'text-slate-500'}`} aria-label="Table view">
                <List className="h-4 w-4" />
              </button>
            </div>
            <Button size="sm" onClick={() => setShowAdd(!showAdd)}><Plus className="h-4 w-4" /> Add Application</Button>
          </>
        }
      />

      {showAdd && (
        <Card>
          <form onSubmit={(e) => { e.preventDefault(); addMut.mutate(); }} className="grid gap-3 md:grid-cols-5 items-end">
            <div><Label>Company</Label><Input required value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Acme Corp" /></div>
            <div><Label>Role</Label><Input required value={role} onChange={(e) => setRole(e.target.value)} placeholder="Software Engineer" /></div>
            <div><Label>Location</Label><Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Remote" /></div>
            <div>
              <Label>Status</Label>
              <Select value={status} onChange={(e) => setStatus(e.target.value)}>
                {STATUSES.map((s) => <option key={s} value={s}>{humanizeStatus(s)}</option>)}
              </Select>
            </div>
            <Button type="submit" disabled={addMut.isPending}>Save</Button>
          </form>
        </Card>
      )}

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search company, role, or location..." className="pl-9" />
      </div>

      {isLoading ? <Skeleton className="h-64" /> : !apps?.length ? (
        <EmptyState title="No applications found" description="Add your first application or convert a saved job from Job Discovery." action={<Button onClick={() => setShowAdd(true)}>Add Application</Button>} />
      ) : view === 'kanban' ? (
        <div className="grid gap-4 overflow-x-auto md:grid-cols-2 xl:grid-cols-4">
          {STATUSES.slice(0, 6).map((col) => {
            const colApps = apps.filter((a) => a.status === col);
            return (
              <div key={col} className="rounded-xl border border-slate-200 bg-slate-100/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">{humanizeStatus(col)}</span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold dark:bg-slate-800">{colApps.length}</span>
                </div>
                <div className="space-y-2.5">
                  {colApps.map((app) => (
                    <Card key={app.id} className="p-3.5 space-y-2">
                      <Link to={`/applications/${app.id}`} className="block font-semibold text-sm text-slate-900 hover:text-violet-600 dark:text-white">{app.role}</Link>
                      <p className="text-xs text-slate-500">{app.company}{app.location ? ` · ${app.location}` : ''}</p>
                      <Select
                        value={app.status}
                        onChange={(e) => moveMut.mutate({ id: app.id, nextStatus: e.target.value })}
                        className="text-xs py-1"
                      >
                        {STATUSES.map((s) => <option key={s} value={s}>{humanizeStatus(s)}</option>)}
                      </Select>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
              <tr><th className="py-2 pr-4">Role</th><th className="py-2 pr-4">Company</th><th className="py-2 pr-4">Status</th><th className="py-2 pr-4">Updated</th><th className="py-2" /></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {apps.map((app) => (
                <tr key={app.id}>
                  <td className="py-3 pr-4 font-medium"><Link to={`/applications/${app.id}`} className="hover:text-violet-600">{app.role}</Link></td>
                  <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">{app.company}</td>
                  <td className="py-3 pr-4"><StatusBadge status={app.status} /></td>
                  <td className="py-3 pr-4 text-slate-500">{formatDate(app.updatedAt)}</td>
                  <td className="py-3 text-right">
                    <button onClick={() => deleteMut.mutate(app.id)} className="text-rose-500 hover:bg-rose-50 p-1 rounded cursor-pointer" aria-label="Delete application">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

export function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: app, isLoading, error } = useQuery({
    queryKey: ['application', id],
    queryFn: () => api.get<JobApplication>(`/applications/${id}`),
    enabled: Boolean(id),
  });

  const [notes, setNotes] = useState('');

  const updateMut = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.patch(`/applications/${id}`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['application', id] }),
  });

  const deleteMut = useMutation({
    mutationFn: () => api.delete(`/applications/${id}`),
    onSuccess: () => navigate('/applications'),
  });

  if (isLoading) return <Skeleton className="h-72" />;
  if (error || !app) return <ErrorBanner message={error instanceof Error ? error.message : 'Application not found.'} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${app.role} — ${app.company}`}
        description={`Current status: ${humanizeStatus(app.status)} · Applied ${formatDate(app.appliedDate)}`}
        actions={
          <>
            <Link to={`/applications/${app.id}/timeline`}><Button variant="outline" size="sm">View Full Timeline</Button></Link>
            <Button variant="danger" size="sm" onClick={() => deleteMut.mutate()}>Delete</Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Update Stage</Label>
              <Select value={app.status} onChange={(e) => updateMut.mutate({ status: e.target.value })}>
                {STATUSES.map((s) => <option key={s} value={s}>{humanizeStatus(s)}</option>)}
              </Select>
            </div>
            <div>
              <Label>Location</Label>
              <p className="py-2 text-sm text-slate-700 dark:text-slate-300">{app.location || 'Not specified'}</p>
            </div>
          </div>
          <div>
            <Label>Notes</Label>
            <textarea
              rows={4}
              defaultValue={app.notes || ''}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            <Button size="sm" className="mt-2" onClick={() => updateMut.mutate({ notes })}>Save Notes</Button>
          </div>
        </Card>

        <Card>
          <h3 className="mb-3 font-semibold text-slate-900 dark:text-white">Recent Status History</h3>
          <ol className="space-y-3 border-l-2 border-violet-200 pl-4 dark:border-violet-900">
            {(app.statusHistory || []).slice(0, 6).map((h) => (
              <li key={h.id} className="text-sm">
                <p className="font-medium text-slate-900 dark:text-white">{humanizeStatus(h.toStatus)}</p>
                <p className="text-xs text-slate-500">{formatDate(h.changedAt)}</p>
                {h.note && <p className="text-xs text-slate-600 dark:text-slate-400">{h.note}</p>}
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}

export function ApplicationTimelinePage() {
  const { id } = useParams<{ id: string }>();
  const { data: app, isLoading } = useQuery({
    queryKey: ['application', id],
    queryFn: () => api.get<JobApplication>(`/applications/${id}`),
    enabled: Boolean(id),
  });

  if (isLoading) return <Skeleton className="h-64" />;
  if (!app) return <ErrorBanner message="Application not found." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Timeline: ${app.role}`}
        description={app.company}
        actions={<Link to={`/applications/${app.id}`}><Button variant="outline" size="sm">Back to Details</Button></Link>}
      />
      <Card>
        <ol className="space-y-5 border-l-2 border-violet-300 pl-6 dark:border-violet-800">
          {(app.statusHistory || []).map((h) => (
            <li key={h.id} className="relative">
              <span className="absolute -left-[31px] top-1 h-3 w-3 rounded-full bg-violet-600" />
              <div className="flex items-center gap-2">
                <StatusBadge status={h.toStatus} />
                <span className="text-xs text-slate-500">{formatDate(h.changedAt)}</span>
              </div>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{h.note || 'Status updated.'}</p>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
