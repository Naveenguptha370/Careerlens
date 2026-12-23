import { useState } from 'react';
import { Button, Card } from './ui';
import { careerToolsApi, RankedOfferItem } from '@/services/careerToolsApi';
import { formatSalaryCurrency } from '@/utils/formatters';

export function OfferComparisonCard() {
  const [companyA, setCompanyA] = useState('Acme Corp');
  const [baseA, setBaseA] = useState(130000);
  const [companyB, setCompanyB] = useState('Beta Remote');
  const [baseB, setBaseB] = useState(128000);
  const [ranked, setRanked] = useState<RankedOfferItem[] | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleCompare(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await careerToolsApi.compareOffers([
        { id: 'offer-a', company: companyA, baseSalaryUsd: baseA, isRemote: false },
        { id: 'offer-b', company: companyB, baseSalaryUsd: baseB, isRemote: true },
      ]);
      setRanked(data);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="p-5">
      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Offer Comparison Calculator</h2>
      <form onSubmit={handleCompare} className="mt-4 grid gap-3 sm:grid-cols-2">
        <input
          value={companyA}
          onChange={(e) => setCompanyA(e.target.value)}
          placeholder="Offer A Company"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
        <input
          type="number"
          value={baseA}
          onChange={(e) => setBaseA(Number(e.target.value) || 0)}
          placeholder="Offer A Base USD"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
        <input
          value={companyB}
          onChange={(e) => setCompanyB(e.target.value)}
          placeholder="Offer B Company (Remote)"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
        <input
          type="number"
          value={baseB}
          onChange={(e) => setBaseB(Number(e.target.value) || 0)}
          placeholder="Offer B Base USD"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
        <div className="sm:col-span-2">
          <Button type="submit" disabled={loading}>
            {loading ? 'Comparing…' : 'Compare Offers'}
          </Button>
        </div>
      </form>
      {ranked && (
        <div className="mt-4 space-y-2">
          {ranked.map((item, idx) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-800"
            >
              <span>
                #{idx + 1} <strong>{item.company}</strong>
              </span>
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                {formatSalaryCurrency(item.effectiveValueUsd)} effective/yr
              </span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
