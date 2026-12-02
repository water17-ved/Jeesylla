import { useMemo } from 'react';
import { ChecklistItem, SubjectKey, TopicPriority } from '../types/checklist';

interface PriorityTableProps {
  items: ChecklistItem[];
  onChangePriority: (id: string, priority: TopicPriority) => void;
}

const subjectLabel: Record<SubjectKey, string> = { physics: 'Physics', chemistry: 'Chemistry', maths: 'Maths' };
const priorityRank: Record<TopicPriority, number> = { high: 0, medium: 1, low: 2 };

export function PriorityTable({ items, onChangePriority }: PriorityTableProps) {
  const pending = useMemo(() => items
    .filter((item) => !item.completed)
    .slice()
    .sort((a, b) => priorityRank[a.priority ?? 'medium'] - priorityRank[b.priority ?? 'medium'] || subjectLabel[a.subject].localeCompare(subjectLabel[b.subject]) || a.title.localeCompare(b.title)), [items]);
  const visible = pending.slice(0, 30);

  return (
    <section className="bg-[#FAF6F0] dark:bg-[#1A251F] border border-[#DFD5C5] dark:border-[#2B3B32] rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Priority table</h2>
          <p className="text-xs text-[#6B645B] dark:text-[#A8B5AA] mt-1">Set what to study next. High priority appears first.</p>
        </div>
        <span className="font-mono text-xs text-[#6B645B] dark:text-[#A8B5AA]">{pending.length} left</span>
      </div>
      {pending.length === 0 ? (
        <p className="text-sm text-[#6B645B] dark:text-[#A8B5AA] py-3">All topics are complete. Great work.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-[11px] uppercase tracking-wide text-[#6B645B] dark:text-[#A8B5AA] border-b border-[#EAE1D3] dark:border-[#2B3B32]">
              <tr><th className="py-2 pr-3 font-medium">Topic</th><th className="py-2 pr-3 font-medium">Subject</th><th className="py-2 font-medium">Priority</th></tr>
            </thead>
            <tbody className="divide-y divide-[#EAE1D3] dark:divide-[#2B3B32]">
              {visible.map((item) => (
                <tr key={item.id}>
                  <td className="py-3 pr-3 min-w-[150px]"><div className="font-medium">{item.title}</div><div className="text-[11px] text-[#6B645B] dark:text-[#A8B5AA]">{item.unitCode} · {item.unitTitle}</div></td>
                  <td className="py-3 pr-3 text-xs text-[#6B645B] dark:text-[#A8B5AA]">{subjectLabel[item.subject]}</td>
                  <td className="py-3"><select aria-label={`Priority for ${item.title}`} value={item.priority ?? 'medium'} onChange={(event) => onChangePriority(item.id, event.target.value as TopicPriority)} className="min-h-10 rounded-lg border border-[#DFD5C5] dark:border-[#405247] bg-[#F5EFE6] dark:bg-[#131B17] px-2 text-xs"><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pending.length > visible.length && <p className="text-[11px] text-[#6B645B] dark:text-[#A8B5AA]">Showing the first {visible.length} of {pending.length} remaining topics, ordered by priority.</p>}
    </section>
  );
}
