import { useState } from 'react';
import { Button, Card } from './ui';
import { careerIntelligenceApi, LearningRoadmapResult } from '@/services/careerIntelligenceApi';

export function LearningRoadmapPanel() {
  const [skillsInput, setSkillsInput] = useState('Docker, Kubernetes, GraphQL');
  const [weeklyHours, setWeeklyHours] = useState(8);
  const [roadmap, setRoadmap] = useState<LearningRoadmapResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleBuild(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const missingSkills = skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const data = await careerIntelligenceApi.buildLearningRoadmap(missingSkills, weeklyHours);
      setRoadmap(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to build roadmap');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="p-5">
      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Phased Learning Roadmap</h2>
      <form onSubmit={handleBuild} className="mt-4 flex flex-col gap-3 sm:flex-row">
        <input
          value={skillsInput}
          onChange={(e) => setSkillsInput(e.target.value)}
          placeholder="Missing skills (comma-separated)"
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          required
        />
        <input
          type="number"
          min={2}
          max={40}
          value={weeklyHours}
          onChange={(e) => setWeeklyHours(Number(e.target.value) || 8)}
          className="w-28 rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
        <Button type="submit" disabled={loading}>
          {loading ? 'Building…' : 'Build Plan'}
        </Button>
      </form>
      {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
      {roadmap && (
        <div className="mt-4 space-y-2">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Estimated total: <strong>{roadmap.totalEstimatedHours} hrs</strong> across{' '}
            <strong>{roadmap.totalWeeks} weeks</strong>
          </p>
          {roadmap.steps.map((step) => (
            <div
              key={step.phase}
              className="rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-800"
            >
              <div className="flex items-center justify-between font-medium">
                <span>
                  Phase {step.phase}: {step.skill}
                </span>
                <span className="text-xs text-violet-600 dark:text-violet-400">
                  Weeks {step.targetWeekStart}–{step.targetWeekEnd} ({step.estimatedHours}h)
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{step.milestone}</p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
