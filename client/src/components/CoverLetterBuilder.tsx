import { useState } from 'react';
import { Button, Card } from './ui';
import { careerIntelligenceApi, CoverLetterResult } from '@/services/careerIntelligenceApi';
import { copyTextToClipboard } from '@/utils/clipboard';

export function CoverLetterBuilder() {
  const [candidateName, setCandidateName] = useState('Alex Rivera');
  const [targetRole, setTargetRole] = useState('Full-Stack Engineer');
  const [companyName, setCompanyName] = useState('Acme Corp');
  const [skillsInput, setSkillsInput] = useState('TypeScript, React, Node.js, SQL');
  const [tone, setTone] = useState<'professional' | 'enthusiastic' | 'concise'>('professional');
  const [result, setResult] = useState<CoverLetterResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setCopied(false);
    try {
      const highlightedSkills = skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const data = await careerIntelligenceApi.generateCoverLetter({
        candidateName,
        targetRole,
        companyName,
        highlightedSkills,
        tone,
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate cover letter');
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!result) return;
    const ok = await copyTextToClipboard(`${result.subject}\n\n${result.body}`);
    setCopied(ok);
  }

  return (
    <Card className="p-5">
      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Cover Letter Draft Builder</h2>
      <form onSubmit={handleGenerate} className="mt-4 grid gap-3 sm:grid-cols-2">
        <input
          value={candidateName}
          onChange={(e) => setCandidateName(e.target.value)}
          placeholder="Your name"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          required
        />
        <input
          value={targetRole}
          onChange={(e) => setTargetRole(e.target.value)}
          placeholder="Target role"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          required
        />
        <input
          value={companyName}
          onChange={(e) => setCompanyName(e.target.value)}
          placeholder="Company name"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          required
        />
        <select
          value={tone}
          onChange={(e) => setTone(e.target.value as 'professional' | 'enthusiastic' | 'concise')}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        >
          <option value="professional">Professional Tone</option>
          <option value="enthusiastic">Enthusiastic Tone</option>
          <option value="concise">Concise Tone</option>
        </select>
        <input
          value={skillsInput}
          onChange={(e) => setSkillsInput(e.target.value)}
          placeholder="Highlighted skills (comma-separated)"
          className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
        <div className="sm:col-span-2 flex items-center gap-2">
          <Button type="submit" disabled={loading}>
            {loading ? 'Generating…' : 'Generate Draft'}
          </Button>
          {result && (
            <Button type="button" variant="outline" onClick={handleCopy}>
              {copied ? 'Copied!' : 'Copy Draft'}
            </Button>
          )}
        </div>
      </form>
      {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
      {result && (
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-950">
          <p className="font-semibold text-slate-900 dark:text-slate-100">{result.subject}</p>
          <pre className="mt-2 whitespace-pre-wrap font-sans text-slate-700 dark:text-slate-300">
            {result.body}
          </pre>
        </div>
      )}
    </Card>
  );
}
