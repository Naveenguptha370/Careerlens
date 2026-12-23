import React from 'react';
import { cn } from '@/utils/cn';

interface StatTrendCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  deltaLabel?: string;
  deltaPositive?: boolean;
  icon?: React.ReactNode;
}

/**
 * Compact KPI card with optional trend pill and icon slot.
 */
export function StatTrendCard({
  title,
  value,
  subtitle,
  deltaLabel,
  deltaPositive = true,
  icon,
}: StatTrendCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {title}
        </span>
        {icon && <span className="text-violet-600 dark:text-violet-400">{icon}</span>}
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">{value}</span>
        {deltaLabel && (
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-xs font-medium',
              deltaPositive
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
            )}
          >
            {deltaLabel}
          </span>
        )}
      </div>
      {subtitle && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
    </div>
  );
}
