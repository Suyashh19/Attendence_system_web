import { currentAcademicYear, currentTerm, parseSpan } from './academicYear';

// Which academic year and semester a page is about (the Reports semester switcher)

export const ALL_TIME = 'all';
const OTHER = 'other';

export interface ScopeOption {
  key: string;
  label: string;
  year: string;
  term: string;
}

function scopeOf(span?: string | null): ScopeOption {
  const parsed = parseSpan(span);
  if (!parsed) return { key: OTHER, label: 'Other', year: '', term: '' };
  if (!parsed.term) return { key: parsed.year, label: parsed.year, year: parsed.year, term: '' };
  return {
    key: `${parsed.year} ${parsed.term}`,
    label: `${parsed.year} · ${parsed.term}`,
    year: parsed.year,
    term: parsed.term,
  };
}

// Newest first: within a year the Even semester (January to May) comes after the Odd one
const TERM_RANK: Record<string, number> = { Even: 0, Odd: 1, '': 2 };

/** The semesters the faculty has subjects in, newest first, with "Other" last. */
export function scopeOptions<T extends { id: number }>(
  subjects: T[],
  spanById: Map<number, string | null | undefined>
): ScopeOption[] {
  const found = new Map<string, ScopeOption>();
  for (const subject of subjects) {
    const option = scopeOf(spanById.get(subject.id));
    found.set(option.key, option);
  }

  return [...found.values()].sort((a, b) => {
    if (!a.year && b.year) return 1;
    if (a.year && !b.year) return -1;
    if (a.year !== b.year) return b.year.localeCompare(a.year);
    return (TERM_RANK[a.term] ?? 2) - (TERM_RANK[b.term] ?? 2);
  });
}

/** The running semester when there are subjects in it, else the newest one, else all time. */
export function defaultScope(options: ScopeOption[], now: Date = new Date()): string {
  const running = `${currentAcademicYear(now)} ${currentTerm(now)}`;
  if (options.some((o) => o.key === running)) return running;
  return options[0]?.key ?? ALL_TIME;
}

export function inScope<T extends { id: number }>(
  subjects: T[],
  scope: string,
  spanById: Map<number, string | null | undefined>
): T[] {
  if (scope === ALL_TIME) return subjects;
  return subjects.filter((s) => scopeOf(spanById.get(s.id)).key === scope);
}
