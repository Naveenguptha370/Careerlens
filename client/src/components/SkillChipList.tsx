import { cn } from '@/utils/cn';

interface SkillChipListProps {
  skills: string[];
  variant?: 'matched' | 'missing' | 'neutral';
  maxVisible?: number;
}

/**
 * Render a compact list of skill chips with matched/missing visual styling.
 */
export function SkillChipList({ skills, variant = 'neutral', maxVisible = 12 }: SkillChipListProps) {
  const styles = {
    matched: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
    missing: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
    neutral: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  };

  const visible = skills.slice(0, maxVisible);
  const overflow = skills.length - visible.length;

  return (
    <div className="flex flex-wrap gap-1.5">
      {visible.map((skill) => (
        <span
          key={skill}
          className={cn('inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium', styles[variant])}
        >
          {skill}
        </span>
      ))}
      {overflow > 0 && (
        <span className="inline-flex items-center rounded-md border border-dashed border-slate-300 px-2 py-0.5 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
          +{overflow} more
        </span>
      )}
    </div>
  );
}
