import { useState } from 'react';
import { Button, Card } from './ui';
import { MatchScoreBadge } from './MatchScoreBadge';
import { SkillChipList } from './SkillChipList';
import { careerIntelligenceApi, SkillGapResult } from '@/services/careerIntelligenceApi';

export function SkillGapMatrixCard() {
  const [ownedInput, setOwnedInput] = useState('TypeScript, React, Node.js, Git');
  const [requiredInput, setRequiredInput] = useState('TypeScript, React, Docker, PostgreSQL');
  const [report, setReport] = useState<SkillGapResult | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const userSkills = ownedInput.split(',').map((s) => s.trim()).filter(Boolean);
      const requirements = requiredInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((name) => ({ name, required: true }));
      const data = await careerIntelligenceApi.computeSkillGap(userSkills, requirements);
      setReport(data);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Skill Gap Readiness Matrix</h2>
        {report && <MatchScoreBadge score={report.readinessPct} label="Readiness" />}
      </div>
      <form onSubmit={handleAnalyze} className="mt-4 grid gap-3 sm:grid-cols-2">
        <input
          value={ownedInput}
          onChange={(e) => setOwnedInput(e.target.value)}
          placeholder="Your skills (comma-separated)"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
        <input
          value={requiredInput}
          onChange={(e) => setRequiredInput(e.target.value)}
          placeholder="Target role skills (comma-separated)"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
        <div className="sm:col-span-2">
          <Button type="submit" disabled={loading}>
            {loading ? 'Analyzing…' : 'Analyze Readiness'}
          </Button>
        </div>
      </form>
      {report && (
        <div className="mt-4 space-y-3">
          <div>
            <p className="mb-1 text-xs font-medium text-slate-500">Matched Skills</p>
            <SkillChipList skills={report.matchedSkills} variant="matched" />
          </div>
          <div>
            <p className="mb-1 text-xs font-medium text-slate-500">Missing Required Skills</p>
            <SkillChipList skills={report.missingRequiredSkills} variant="missing" />
          </div>
        </div>
      )}
    </Card>
  );
}
