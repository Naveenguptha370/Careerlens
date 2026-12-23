import { cn } from '@/utils/cn';

interface MatchScoreBadgeProps {
  score: number;
  label?: string;
  className?: string;
}

/**
 * Display a color-coded compatibility percentage badge.
 */
export function MatchScoreBadge({ score, label = 'Match', className }: MatchScoreBadgeProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(score)));
  const tone =
    clamped >= 75
      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
      : clamped >= 50
        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
        : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold',
        tone,
        className
      )}
    >
      <span>{clamped}%</span>
      <span className="font-normal opacity-80">{label}</span>
    </span>
  );
}
