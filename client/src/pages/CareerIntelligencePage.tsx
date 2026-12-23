import { CoverLetterBuilder } from '@/components/CoverLetterBuilder';
import { LearningRoadmapPanel } from '@/components/LearningRoadmapPanel';
import { OfferComparisonCard } from '@/components/OfferComparisonCard';
import { SkillGapMatrixCard } from '@/components/SkillGapMatrixCard';

export function CareerIntelligencePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Career Intelligence Hub</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Analyze skill readiness, generate tailored cover letter drafts, and plan your weekly learning roadmap.
        </p>
      </div>
      <SkillGapMatrixCard />
      <div className="grid gap-6 lg:grid-cols-2">
        <CoverLetterBuilder />
        <LearningRoadmapPanel />
      </div>
      <OfferComparisonCard />
    </div>
  );
}
