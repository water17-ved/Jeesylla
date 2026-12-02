import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { createDefaultChecklistItems } from '../data/defaultSyllabus';
import {
  ChecklistItem,
  ChecklistUnit,
  SubjectKey,
  SubjectStats,
} from '../types/checklist';

const STORAGE_KEY_ITEMS = 'pcm-study-checklist.items.v1';
const STORAGE_KEY_TAB = 'pcm-study-checklist.activeSubject.v1';
const STORAGE_KEY_EXPANDED = 'pcm-study-checklist.expandedUnits.v1';

const SUBJECT_ORDER: SubjectKey[] = ['physics', 'chemistry', 'maths'];

function isValidChecklistItem(item: unknown): item is ChecklistItem {
  if (!item || typeof item !== 'object') return false;
  const value = item as Partial<ChecklistItem>;
  return (
    (value.subject === 'physics' || value.subject === 'chemistry' || value.subject === 'maths') &&
    typeof value.id === 'string' &&
    typeof value.unitCode === 'string' &&
    typeof value.unitTitle === 'string' &&
    typeof value.subsection === 'string' &&
    typeof value.title === 'string' &&
    typeof value.completed === 'boolean' &&
    (value.priority === undefined || value.priority === 'high' || value.priority === 'medium' || value.priority === 'low') &&
    (value.lastReviewedAt === undefined || typeof value.lastReviewedAt === 'string') &&
    (value.nextReviewAt === undefined || typeof value.nextReviewAt === 'string') &&
    (value.reviewCount === undefined || (typeof value.reviewCount === 'number' && Number.isFinite(value.reviewCount) && value.reviewCount >= 0))
  );
}

function loadInitialItems(): ChecklistItem[] {
  let primaryRaw: string | null = null;
  let primaryValid: ChecklistItem[] = [];
  try {
    primaryRaw = window.localStorage.getItem(STORAGE_KEY_ITEMS);
    if (primaryRaw) {
      const parsed: unknown = JSON.parse(primaryRaw);
      if (Array.isArray(parsed)) {
        primaryValid = parsed.filter(isValidChecklistItem);
        if (parsed.length > 0 && primaryValid.length === parsed.length) return primaryValid;
      }
    }
  } catch {
    // Preserve the damaged primary value and try the recovery copy below.
  }

  if (primaryRaw) {
    try {
      window.localStorage.setItem(`${STORAGE_KEY_ITEMS}.corrupt`, primaryRaw);
    } catch {
      // Recovery should still proceed if storage is full or unavailable.
    }
  }

  try {
    const backupRaw = window.localStorage.getItem(`${STORAGE_KEY_ITEMS}.backup`);
    if (backupRaw) {
      const parsed: unknown = JSON.parse(backupRaw);
      if (Array.isArray(parsed)) {
        const backupItems = parsed.filter(isValidChecklistItem);
        if (backupItems.length > 0 && backupItems.length === parsed.length) return backupItems;
      }
    }
  } catch {
    // Fall through to any valid records in the primary value or the default syllabus.
  }

  if (primaryValid.length > 0) return primaryValid;
  return createDefaultChecklistItems();
}

function loadInitialSubject(): SubjectKey {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_TAB);
    if (raw === 'physics' || raw === 'chemistry' || raw === 'maths') {
      return raw;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'physics';
}

function loadInitialExpanded(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_EXPANDED);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return Object.fromEntries(
          Object.entries(parsed).filter((entry): entry is [string, boolean] => typeof entry[1] === 'boolean')
        );
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return { P1: true, C1: true, M1: true };
}

function computeStats(items: ChecklistItem[]): SubjectStats {
  const total = items.length;
  const completed = items.filter((item) => item.completed).length;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { completed, total, percentage };
}

export function useChecklistStore() {
  const [items, setItems] = useState<ChecklistItem[]>(loadInitialItems);
  const [activeSubject, setActiveSubject] = useState<SubjectKey>(loadInitialSubject);
  const [expandedUnits, setExpandedUnits] =
    useState<Record<string, boolean>>(loadInitialExpanded);

  useLayoutEffect(() => {
    const serialized = JSON.stringify(items);
    try {
      const current = window.localStorage.getItem(STORAGE_KEY_ITEMS);
      if (current && current !== serialized) {
        try {
          const previous = JSON.parse(current);
          if (Array.isArray(previous) && previous.length > 0 && previous.every(isValidChecklistItem)) {
            try {
              window.localStorage.setItem(`${STORAGE_KEY_ITEMS}.backup`, current);
            } catch {
              // A full storage quota should not prevent the primary save attempt.
            }
          }
        } catch {
          // Keep the last valid backup; malformed data is preserved as .corrupt on recovery.
        }
      }
      window.localStorage.setItem(STORAGE_KEY_ITEMS, serialized);
    } catch {
      // Storage may be disabled or full; the app remains usable for this session.
    }
  }, [items]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_TAB, activeSubject);
    } catch {
      // Ignore storage errors
    }
  }, [activeSubject]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY_EXPANDED,
        JSON.stringify(expandedUnits)
      );
    } catch {
      // Ignore storage errors
    }
  }, [expandedUnits]);

  const subjectStats = useMemo<Record<SubjectKey, SubjectStats>>(() => {
    return {
      physics: computeStats(items.filter((i) => i.subject === 'physics')),
      chemistry: computeStats(items.filter((i) => i.subject === 'chemistry')),
      maths: computeStats(items.filter((i) => i.subject === 'maths')),
    };
  }, [items]);

  const overallStats = useMemo<SubjectStats>(() => computeStats(items), [items]);

  const unitsBySubject = useMemo<Record<SubjectKey, ChecklistUnit[]>>(() => {
    const grouped: Record<SubjectKey, ChecklistUnit[]> = {
      physics: [],
      chemistry: [],
      maths: [],
    };

    for (const subject of SUBJECT_ORDER) {
      const unitMap = new Map<string, ChecklistUnit>();
      for (const item of items) {
        if (item.subject !== subject) continue;
        let unit = unitMap.get(item.unitCode);
        if (!unit) {
          unit = {
            code: item.unitCode,
            subject,
            title: item.unitTitle,
            branch: item.branch,
            items: [],
          };
          unitMap.set(item.unitCode, unit);
          grouped[subject].push(unit);
        }
        unit.items.push(item);
      }
    }

    return grouped;
  }, [items]);

  const toggleItem = useCallback((id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      )
    );
  }, []);

  const toggleUnitCompletion = useCallback(
    (subject: SubjectKey, unitCode: string) => {
      setItems((prev) => {
        const unitItems = prev.filter(
          (item) => item.subject === subject && item.unitCode === unitCode
        );
        const allDone =
          unitItems.length > 0 && unitItems.every((item) => item.completed);
        return prev.map((item) =>
          item.subject === subject && item.unitCode === unitCode
            ? { ...item, completed: !allDone }
            : item
        );
      });
    },
    []
  );

  const addCustomTopic = useCallback(
    (subject: SubjectKey, unitCode: string, title: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;

      setItems((prev) => {
        const existingUnit = prev.find(
          (i) => i.subject === subject && i.unitCode === unitCode
        );
        const unitTitle = existingUnit ? existingUnit.unitTitle : 'Custom Topics';
        const branch = existingUnit?.branch;

        const newItem: ChecklistItem = {
          id: `custom-${subject}-${unitCode}-${Date.now()}-${Math.random()
            .toString(36)
            .slice(2, 7)}`,
          subject,
          unitCode,
          unitTitle,
          branch,
          subsection: 'Personal Topics',
          title: trimmed,
          completed: false,
          isCustom: true,
        };

        // Insert before Practice & Revision items of that unit if present
        const lastUnitIdx = prev.reduce((acc, item, idx) => {
          if (item.subject === subject && item.unitCode === unitCode) {
            return idx;
          }
          return acc;
        }, -1);

        if (lastUnitIdx === -1) {
          return [...prev, newItem];
        }

        const next = [...prev];
        next.splice(lastUnitIdx + 1, 0, newItem);
        return next;
      });
    },
    []
  );

  const setItemPriority = useCallback((id: string, priority: 'high' | 'medium' | 'low') => {
    setItems((prev) => prev.map((item) => item.id === id ? { ...item, priority } : item));
  }, []);

  const markItemReviewed = useCallback((id: string) => {
    setItems((prev) => prev.map((item) => {
      if (item.id !== id) return item;
      const reviewCount = (item.reviewCount ?? 0) + 1;
      const intervals = [1, 3, 7, 14, 30];
      const days = intervals[Math.min(reviewCount - 1, intervals.length - 1)];
      const next = new Date();
      next.setDate(next.getDate() + days);
      return { ...item, reviewCount, lastReviewedAt: new Date().toISOString(), nextReviewAt: next.toISOString() };
    }));
  }, []);

  const removeCustomTopic = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toggleUnitExpanded = useCallback((unitCode: string) => {
    setExpandedUnits((prev) => ({
      ...prev,
      [unitCode]: !prev[unitCode],
    }));
  }, []);

  const setAllUnitsExpanded = useCallback(
    (subject: SubjectKey, expanded: boolean) => {
      const codes = unitsBySubject[subject].map((u) => u.code);
      setExpandedUnits((prev) => {
        const next = { ...prev };
        for (const code of codes) {
          next[code] = expanded;
        }
        return next;
      });
    },
    [unitsBySubject]
  );

  const importItems = useCallback(
    (newItems: ChecklistItem[], mode: 'replace' | 'merge') => {
      if (mode === 'replace') {
        setItems(newItems);
        const firstBySubject: Record<string, boolean> = {};
        for (const s of SUBJECT_ORDER) {
          const first = newItems.find((i) => i.subject === s);
          if (first) firstBySubject[first.unitCode] = true;
        }
        setExpandedUnits(firstBySubject);
        return;
      }

      setItems((prev) => {
        const existingKeys = new Set(
          prev.map(
            (i) =>
              `${i.subject}::${i.unitCode}::${i.title.trim().toLowerCase()}`
          )
        );
        const toAppend = newItems.filter(
          (i) =>
            !existingKeys.has(
              `${i.subject}::${i.unitCode}::${i.title.trim().toLowerCase()}`
            )
        );
        return [...prev, ...toAppend];
      });
    },
    []
  );

  const resetSubjectProgress = useCallback((subject: SubjectKey) => {
    setItems((prev) =>
      prev.map((item) =>
        item.subject === subject ? { ...item, completed: false, lastReviewedAt: undefined, nextReviewAt: undefined, reviewCount: 0 } : item
      )
    );
  }, []);

  const resetAllProgress = useCallback(() => {
    setItems((prev) => prev.map((item) => ({ ...item, completed: false, lastReviewedAt: undefined, nextReviewAt: undefined, reviewCount: 0 })));
  }, []);

  const restoreDefaultSyllabus = useCallback(() => {
    setItems(createDefaultChecklistItems());
    setExpandedUnits({ P1: true, C1: true, M1: true });
  }, []);

  const applySavePayload = useCallback(
    (payload: {
      items: ChecklistItem[];
      activeSubject?: SubjectKey;
      expandedUnits?: Record<string, boolean>;
    }) => {
      const validItems = payload.items.filter(isValidChecklistItem);
      if (validItems.length > 0) {
        setItems(validItems);
      }
      if (
        payload.activeSubject === 'physics' ||
        payload.activeSubject === 'chemistry' ||
        payload.activeSubject === 'maths'
      ) {
        setActiveSubject(payload.activeSubject);
      }
      if (payload.expandedUnits && typeof payload.expandedUnits === 'object' && !Array.isArray(payload.expandedUnits)) {
        setExpandedUnits(
          Object.fromEntries(
            Object.entries(payload.expandedUnits).filter((entry): entry is [string, boolean] => typeof entry[1] === 'boolean')
          )
        );
      }
    },
    []
  );

  const exportMarkdown = useCallback((): string => {
    const lines: string[] = ['# PCM Study Checklist', ''];
    const labels: Record<SubjectKey, string> = {
      physics: 'PHYSICS',
      chemistry: 'CHEMISTRY',
      maths: 'MATHEMATICS',
    };

    for (const subject of SUBJECT_ORDER) {
      const units = unitsBySubject[subject];
      if (units.length === 0) continue;
      lines.push(`# ${labels[subject]}`, '');
      for (const unit of units) {
        lines.push(`## ${unit.code}: ${unit.title}`, '');
        let lastSub = '';
        for (const item of unit.items) {
          if (item.subsection !== lastSub) {
            lastSub = item.subsection;
            lines.push(`**${lastSub}**`);
          }
          lines.push(`  - [${item.completed ? 'x' : ' '}] ${item.title}`);
        }
        lines.push('');
      }
    }
    return lines.join('\n');
  }, [unitsBySubject]);

  return {
    items,
    activeSubject,
    setActiveSubject,
    expandedUnits,
    subjectStats,
    overallStats,
    unitsBySubject,
    toggleItem,
    setItemPriority,
    markItemReviewed,
    toggleUnitCompletion,
    addCustomTopic,
    removeCustomTopic,
    toggleUnitExpanded,
    setAllUnitsExpanded,
    importItems,
    resetSubjectProgress,
    resetAllProgress,
    restoreDefaultSyllabus,
    applySavePayload,
    exportMarkdown,
  };
}
