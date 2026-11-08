import { useState } from 'react';
import { CalendarDays, Calendar, ChevronDown, ChevronLeft, ChevronRight, Clock, CheckCircle2 } from 'lucide-react';
import { OTHER_YEAR, currentAcademicYear, parseSpan } from '../utils/academicYear';
import { Sheet } from './Sheet';

export interface SemesterItem {
  key: string;
  label: string;
  /** e.g. "Jun – Dec 2026" */
  dates: string;
  subjects: number;
}

interface SemesterSwitcherProps {
  /** Semesters, newest first */
  items: SemesterItem[];
  /** Every semester together, offered last in the list */
  allItem: SemesterItem;
  scope: string;
  onChange: (key: string) => void;
  /** Line under the sheet title while choosing the year */
  subtitle?: string;
}

/** The academic year a semester key belongs to ("2026-27 Odd" -> "2026-27"; an unlabelled one -> OTHER_YEAR). */
function yearOf(key: string): string {
  return parseSpan(key)?.year ?? OTHER_YEAR;
}

/** "Odd semester", "Even semester", or "Whole year" for a label with no term. */
function termTitle(key: string): string {
  const parsed = parseSpan(key);
  if (!parsed) return 'Other subjects';
  return parsed.term ? `${parsed.term} semester` : 'Whole year';
}

const yearTitle = (year: string) => (year === OTHER_YEAR ? 'Other subjects' : year);

/**
 * A card showing the semester being viewed, with arrows to step through them.
 * Tapping it opens a sheet that asks for the academic year first, then the semester inside it.
 */
export function SemesterSwitcher({ items, allItem, scope, onChange, subtitle }: SemesterSwitcherProps) {
  const [open, setOpen] = useState(false);
  // The year whose semesters are being shown in the sheet; null = still choosing the year
  const [pickedYear, setPickedYear] = useState<string | null>(null);

  const isAll = scope === allItem.key;
  const index = items.findIndex((i) => i.key === scope);
  const current = isAll ? allItem : (items[index] ?? items[0]);
  if (!current) return null;

  // Items are newest first, so "previous" is the older semester
  const older = !isAll && index >= 0 && index < items.length - 1 ? items[index + 1] : null;
  const newer = !isAll && index > 0 ? items[index - 1] : null;
  const choosable = items.length > 1;

  // The semesters grouped by academic year, newest year first
  const yearGroups: { year: string; items: SemesterItem[] }[] = [];
  for (const item of items) {
    const year = yearOf(item.key);
    let group = yearGroups.find((g) => g.year === year);
    if (!group) {
      group = { year, items: [] };
      yearGroups.push(group);
    }
    group.items.push(item);
  }
  const currentYear = isAll ? null : yearOf(current.key);
  const pickedGroup = pickedYear ? (yearGroups.find((g) => g.year === pickedYear) ?? null) : null;

  const closeSheet = () => {
    setOpen(false);
    setPickedYear(null);
  };
  const choose = (key: string) => {
    onChange(key);
    closeSheet();
  };
  // A year with a single semester has nothing more to ask, so it is chosen straight away
  const pickYear = (group: { year: string; items: SemesterItem[] }) => {
    if (group.items.length === 1) choose(group.items[0].key);
    else setPickedYear(group.year);
  };

  const Arrow = ({ target, back, label }: { target: SemesterItem | null; back?: boolean; label: string }) => (
    <button
      type="button"
      onClick={() => target && onChange(target.key)}
      disabled={!target}
      aria-label={target ? `${label}: ${target.label}` : `${label}, none`}
      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${target ? 'bg-light-primaryBg text-primary' : 'text-light-border'}`}
    >
      {back ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
    </button>
  );

  const Row = ({
    selected,
    icon: Icon,
    title,
    detail,
    onClick,
    trailing,
    badge,
  }: {
    selected: boolean;
    icon: typeof Calendar;
    title: string;
    detail: string;
    onClick: () => void;
    trailing?: 'chevron' | 'check' | null;
    badge?: boolean;
  }) => (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`tap w-full mb-2 flex items-center rounded-2xl border px-4 py-3 text-left ${
        selected ? 'bg-light-primaryBg border-primary' : 'bg-light-card border-light-border'
      }`}
    >
      <span className={`w-11 h-11 rounded-2xl bg-light flex items-center justify-center shrink-0 ${selected ? 'text-primary' : 'text-light-muted'}`}>
        <Icon size={20} />
      </span>
      <span className="flex-1 min-w-0 ml-3">
        <span className="flex items-center">
          <span className={`font-bold text-[15px] ${selected ? 'text-primary' : 'text-light-text'}`}>{title}</span>
          {badge && <span className="ml-2 bg-light-primaryBg text-primary px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide">CURRENT</span>}
        </span>
        <span className="block text-light-muted text-xs font-medium mt-0.5 truncate">{detail}</span>
      </span>
      {trailing === 'chevron' ? (
        <ChevronRight size={18} className="text-light-subtle shrink-0" />
      ) : trailing === 'check' ? (
        <CheckCircle2 size={20} className="text-primary shrink-0" />
      ) : null}
    </button>
  );

  const count = (n: number) => `${n} ${n === 1 ? 'subject' : 'subjects'}`;

  return (
    <div className="mb-3">
      <div className="bg-light-card rounded-2xl border border-light-border shadow-card px-2 py-2 flex items-center">
        {choosable ? <Arrow target={older} back label="Older semester" /> : <span className="w-2" />}

        <button
          type="button"
          onClick={() => choosable && setOpen(true)}
          disabled={!choosable}
          aria-label={`Semester ${current.label}.${choosable ? ' Tap to choose another' : ''}`}
          className="flex-1 min-w-0 flex flex-col items-center px-2"
        >
          <span className="flex items-center text-light-text text-[17px] font-extrabold">
            {current.label}
            {choosable && <ChevronDown size={15} className="text-primary ml-1" />}
          </span>
          <span className="text-light-muted text-[11px] font-medium">{current.dates}</span>
          {choosable && (
            <span className="flex items-center mt-1">
              {[...items].reverse().map((i) => {
                const active = i.key === current.key;
                return (
                  <span
                    key={i.key}
                    className={`h-1.5 rounded-full mx-0.5 ${active ? 'w-[18px] bg-primary' : 'w-1.5 bg-light-border'}`}
                  />
                );
              })}
            </span>
          )}
        </button>

        {choosable ? <Arrow target={newer} label="Newer semester" /> : <span className="w-2" />}
      </div>

      <Sheet
        open={open}
        onClose={closeSheet}
        title={pickedGroup ? yearTitle(pickedGroup.year) : 'Choose year'}
        subtitle={pickedGroup ? 'Now choose the semester.' : (subtitle ?? 'Choose the academic year first.')}
      >
        {pickedGroup ? (
          <>
            <button
              type="button"
              onClick={() => setPickedYear(null)}
              aria-label="Back to all academic years"
              className="flex items-center -ml-1 pr-3 h-9 mb-2 text-primary font-bold text-sm"
            >
              <ChevronLeft size={18} />
              All years
            </button>
            {pickedGroup.items.map((item) => {
              const selected = item.key === current.key && !isAll;
              return (
                <Row
                  key={item.key}
                  selected={selected}
                  icon={Calendar}
                  title={termTitle(item.key)}
                  detail={`${item.dates} · ${count(item.subjects)}`}
                  onClick={() => choose(item.key)}
                  trailing={selected ? 'check' : null}
                />
              );
            })}
          </>
        ) : (
          <>
            {yearGroups.map((group) => {
              const selected = group.year === currentYear;
              const total = group.items.reduce((sum, i) => sum + i.subjects, 0);
              const terms = group.items
                .map((i) => {
                  const term = parseSpan(i.key)?.term;
                  return term ? `${term} ${i.subjects}` : '';
                })
                .filter(Boolean)
                .join(' · ');
              return (
                <Row
                  key={group.year}
                  selected={selected}
                  icon={CalendarDays}
                  title={yearTitle(group.year)}
                  badge={group.year === currentAcademicYear()}
                  detail={`${count(total)}${terms ? ` · ${terms}` : ''}`}
                  onClick={() => pickYear(group)}
                  trailing={group.items.length > 1 ? 'chevron' : selected ? 'check' : null}
                />
              );
            })}
            <Row
              selected={isAll}
              icon={Clock}
              title={allItem.label}
              detail={`${allItem.dates} · ${count(allItem.subjects)}`}
              onClick={() => choose(allItem.key)}
              trailing={isAll ? 'check' : null}
            />
          </>
        )}
      </Sheet>
    </div>
  );
}

