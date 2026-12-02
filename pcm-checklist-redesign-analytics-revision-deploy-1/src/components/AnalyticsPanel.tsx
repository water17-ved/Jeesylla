import { useMemo } from 'react';
import { BarChart3, CheckCircle2, CircleDashed, Flag } from 'lucide-react';
import { ChecklistItem, SubjectKey, SubjectStats } from '../types/checklist';

const SUBJECTS: { key: SubjectKey; label: string }[] = [
  { key: 'physics', label: 'Physics' },
  { key: 'chemistry', label: 'Chemistry' },
  { key: 'maths', label: 'Mathematics' },
];

interface AnalyticsPanelProps {
  items: ChecklistItem[];
  subjectStats: Record<SubjectKey, SubjectStats>;
  overallStats: SubjectStats;
}

export function AnalyticsPanel({ items, subjectStats, overallStats }: AnalyticsPanelProps) {
  const priorities = useMemo(() => {
    const remaining = items.filter((item) => !item.completed);
    return {
      high: remaining.filter((item) => item.priority === 'high').length,
      medium: remaining.filter((item) => (item.priority ?? 'medium') === 'medium').length,
      low: remaining.filter((item) => item.priority === 'low').length,
    };
  }, [items]);
  const reviewed = useMemo(() => items.filter((item) => (item.reviewCount ?? 0) > 0).length, [items]);
  const remaining = overallStats.total - overallStats.completed;

  return (
    <section className="rounded-2xl border border-[#DFD5C5] dark:border-[#2B3B32] bg-[#FAF6F0] dark:bg-[#1A251F] p-4 sm:p-5 space-y-5" aria-labelledby="analytics-heading">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2"><BarChart3 className="w-5 h-5 text-[#556B4F] dark:text-[#8FA993]" aria-hidden="true" /><h2 id="analytics-heading" className="text-base font-semibold">Progress analytics</h2></div>
          <p className="mt-1 text-xs text-[#6B645B] dark:text-[#A8B5AA]">A live view of your PCM syllabus completion.</p>
        </div>
        <div className="text-right"><div className="font-mono text-2xl font-semibold text-[#556B4F] dark:text-[#8FA993]">{overallStats.percentage}%</div><div className="text-[10px] text-[#6B645B] dark:text-[#A8B5AA]">overall complete</div></div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-[#F5EFE6] dark:bg-[#131B17] p-3"><CheckCircle2 className="w-4 h-4 text-[#556B4F] dark:text-[#8FA993]" /><div className="mt-2 text-xl font-semibold font-mono">{overallStats.completed}</div><div className="text-[10px] text-[#6B645B] dark:text-[#A8B5AA]">Completed</div></div>
        <div className="rounded-xl bg-[#F5EFE6] dark:bg-[#131B17] p-3"><CircleDashed className="w-4 h-4 text-[#8A8277]" /><div className="mt-2 text-xl font-semibold font-mono">{remaining}</div><div className="text-[10px] text-[#6B645B] dark:text-[#A8B5AA]">Remaining</div></div>
        <div className="rounded-xl bg-[#F5EFE6] dark:bg-[#131B17] p-3"><BookIcon /><div className="mt-2 text-xl font-semibold font-mono">{reviewed}</div><div className="text-[10px] text-[#6B645B] dark:text-[#A8B5AA]">Revised topics</div></div>
      </div>

      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6B645B] dark:text-[#A8B5AA]">Subject breakdown</h3>
        {SUBJECTS.map(({ key, label }) => {
          const stats = subjectStats[key];
          return <div key={key} className="space-y-1.5"><div className="flex justify-between gap-3 text-xs"><span className="font-medium">{label}</span><span className="font-mono text-[#6B645B] dark:text-[#A8B5AA]">{stats.completed}/{stats.total} · {stats.percentage}%</span></div><div className="h-2 rounded-full bg-[#EAE1D3] dark:bg-[#223028] overflow-hidden"><div className="h-full rounded-full bg-[#556B4F] dark:bg-[#8FA993] transition-[width] duration-300" style={{ width: `${stats.percentage}%` }} /></div></div>;
        })}
      </div>

      <div className="border-t border-[#EAE1D3] dark:border-[#2B3B32] pt-4 space-y-2.5">
        <div className="flex items-center gap-2"><Flag className="w-4 h-4 text-[#556B4F] dark:text-[#8FA993]" /><h3 className="text-xs font-semibold uppercase tracking-wide text-[#6B645B] dark:text-[#A8B5AA]">Remaining topics by priority</h3></div>
        <div className="flex h-2.5 overflow-hidden rounded-full bg-[#EAE1D3] dark:bg-[#223028]" aria-label={`High priority ${priorities.high}, medium priority ${priorities.medium}, low priority ${priorities.low}`}>
          {(['high', 'medium', 'low'] as const).map((priority) => <div key={priority} style={{ width: `${remaining ? priorities[priority] / remaining * 100 : 0}%` }} className={priority === 'high' ? 'bg-[#A85C4C]' : priority === 'medium' ? 'bg-[#B69A59]' : 'bg-[#7F9479]'} />)}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#6B645B] dark:text-[#A8B5AA]"><span>High: {priorities.high}</span><span>Medium: {priorities.medium}</span><span>Low: {priorities.low}</span></div>
      </div>
    </section>
  );
}

function BookIcon() {
  return <span aria-hidden="true" className="inline-flex w-4 h-4 items-center justify-center text-[#556B4F] dark:text-[#8FA993]">↻</span>;
}
