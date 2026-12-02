import { useMemo } from 'react';
import { BookOpenCheck, CalendarClock, CheckCircle2, Clock3 } from 'lucide-react';
import { ChecklistItem, SubjectKey } from '../types/checklist';

const SUBJECT_LABELS: Record<SubjectKey, string> = {
  physics: 'Physics',
  chemistry: 'Chemistry',
  maths: 'Maths',
};

function dayLabel(value?: string): string {
  if (!value) return 'Not scheduled';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not scheduled';
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

interface RevisionPlannerProps {
  items: ChecklistItem[];
  onReview: (id: string) => void;
}

export function RevisionPlanner({ items, onReview }: RevisionPlannerProps) {
  const now = Date.now();
  const stats = useMemo(() => {
    const scheduled = items.filter((item) => Boolean(item.nextReviewAt));
    const due = scheduled.filter((item) => {
      const time = new Date(item.nextReviewAt as string).getTime();
      return Number.isFinite(time) && time <= now;
    });
    const upcoming = scheduled.filter((item) => {
      const time = new Date(item.nextReviewAt as string).getTime();
      return Number.isFinite(time) && time > now;
    });
    return { scheduled: scheduled.length, due: due.length, upcoming: upcoming.length };
  }, [items, now]);

  const queue = useMemo(() => {
    return [...items]
      .filter((item) => !item.nextReviewAt || new Date(item.nextReviewAt).getTime() <= now)
      .sort((a, b) => {
        const aTime = a.nextReviewAt ? new Date(a.nextReviewAt).getTime() : 0;
        const bTime = b.nextReviewAt ? new Date(b.nextReviewAt).getTime() : 0;
        return aTime - bTime;
      })
      .slice(0, 8);
  }, [items, now]);

  return (
    <section className="rounded-2xl border border-[#DFD5C5] dark:border-[#2B3B32] bg-[#FAF6F0] dark:bg-[#1A251F] p-4 sm:p-5 space-y-4" aria-labelledby="revision-heading">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <BookOpenCheck className="w-5 h-5 text-[#556B4F] dark:text-[#8FA993]" aria-hidden="true" />
            <h2 id="revision-heading" className="text-base font-semibold">Revision planner</h2>
          </div>
          <p className="mt-1 text-xs text-[#6B645B] dark:text-[#A8B5AA]">Use spaced reviews to revisit topics over time.</p>
        </div>
        <span className="rounded-full px-2.5 py-1 text-xs font-semibold bg-[#E3EAD9] dark:bg-[#223228] text-[#465941] dark:text-[#B5C9B0]">{stats.due} due</span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-[#F5EFE6] dark:bg-[#131B17] p-3"><div className="text-[11px] text-[#6B645B] dark:text-[#A8B5AA]">Due now</div><div className="mt-1 text-xl font-semibold font-mono">{stats.due}</div></div>
        <div className="rounded-xl bg-[#F5EFE6] dark:bg-[#131B17] p-3"><div className="text-[11px] text-[#6B645B] dark:text-[#A8B5AA]">Upcoming</div><div className="mt-1 text-xl font-semibold font-mono">{stats.upcoming}</div></div>
        <div className="rounded-xl bg-[#F5EFE6] dark:bg-[#131B17] p-3"><div className="text-[11px] text-[#6B645B] dark:text-[#A8B5AA]">Scheduled</div><div className="mt-1 text-xl font-semibold font-mono">{stats.scheduled}</div></div>
      </div>

      {queue.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CFC4B3] dark:border-[#405447] p-4 text-sm text-[#6B645B] dark:text-[#A8B5AA]">
          No revision topics are due right now. Your next scheduled review will appear here when it is due.
        </div>
      ) : (
        <div className="divide-y divide-[#EAE1D3] dark:divide-[#2B3B32]">
          {queue.map((item) => {
            const due = item.nextReviewAt && new Date(item.nextReviewAt).getTime() <= now;
            return (
              <div key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium leading-snug">{item.title}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-[#6B645B] dark:text-[#A8B5AA]">
                    <span>{SUBJECT_LABELS[item.subject]}</span><span>·</span><span>{item.unitCode}</span><span>·</span><span>{item.reviewCount ?? 0} reviews</span><span>·</span>
                    <span className="inline-flex items-center gap-1"><CalendarClock className="w-3 h-3" />{item.nextReviewAt ? `${due ? 'Due' : 'Next'} ${dayLabel(item.nextReviewAt)}` : 'Start schedule'}</span>
                  </div>
                </div>
                <button type="button" onClick={() => onReview(item.id)} className="min-h-[40px] px-3 rounded-lg bg-[#556B4F] dark:bg-[#8FA993] text-white dark:text-[#131B17] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#556B4F]">
                  {item.nextReviewAt ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock3 className="w-3.5 h-3.5" />}
                  {item.nextReviewAt ? 'Reviewed' : 'Start'}
                </button>
              </div>
            );
          })}
        </div>
      )}
      <p className="text-[10px] leading-relaxed text-[#8A8277] dark:text-[#78877B]">Each review schedules the next one after 1, 3, 7, 14, then 30 days. This schedule is a reminder aid, not a measure of mastery.</p>
    </section>
  );
}
