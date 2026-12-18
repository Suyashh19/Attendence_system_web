import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Calendar, ChevronRight, BookOpen, Download, Library, Clock, CloudOff, RefreshCw } from 'lucide-react';
import { getMySubjects, getRecentSessions, exportAttendanceData } from '../lib/attendance';
import { getErrorMessage } from '../lib/api';
import { TabHeader } from '../components/Layout';
import { Button, Card, EmptyState, SectionLabel, SegmentedControl } from '../components/ui';
import { ListSkeleton } from '../components/Skeleton';
import { ExportSheet } from '../components/SubjectSheets';
import { ClassFilterSheet } from '../components/ClassFilterSheet';
import { SearchFilterBar } from '../components/SearchFilterBar';
import { toast } from '../components/Dialog';
import {
  NO_FILTERS,
  activeFilterCount,
  applyClassFilters,
  buildClassList,
  filterSummary,
  yearChoices,
  type ClassFilters,
} from '../utils/classesView';
import { ALL_TIME, defaultScope, inScope, scopeOptions } from '../utils/semesterScope';
import { semesterSpanLabel } from '../utils/academicYear';
import { useSettingsStore } from '../store/settingsStore';
import { SemesterSwitcher, type SemesterItem } from '../components/SemesterSwitcher';
import { applyRecentFilters, groupSessionsByDate, recentSummary } from '../utils/recentView';

type ReportsTab = 'reports' | 'recent';

/** Recent lectures and Excel downloads (the faculty's History tab in the app). */
export default function ReportsPage() {
  const navigate = useNavigate();
  // Redraw when the semester months change
  useSettingsStore((s) => s.calendar);
  const [tab, setTab] = useState<ReportsTab>('reports');
  const [exportFor, setExportFor] = useState<number | undefined>(undefined);
  const [showExport, setShowExport] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // The semester being viewed. Untouched = the running one, else the newest there is.
  const [chosenScope, setChosenScope] = useState<string | null>(null);
  // Download reports
  const [query, setQuery] = useState('');
  const [chosenFilters, setChosenFilters] = useState<ClassFilters | null>(null);
  // Recent classes
  const [recentQuery, setRecentQuery] = useState('');
  const [recentFilters, setRecentFilters] = useState<ClassFilters>(NO_FILTERS);

  const {
    data: recent = [],
    isLoading: recentLoading,
    isError: recentError,
    isFetching: recentFetching,
    refetch: refetchRecent,
  } = useQuery({ queryKey: ['recent-sessions'], queryFn: () => getRecentSessions() });
  const {
    data: subjects = [],
    isError: subjectsError,
    isFetching: subjectsFetching,
    refetch: refetchSubjects,
  } = useQuery({ queryKey: ['subjects'], queryFn: getMySubjects });
  const isFetching = tab === 'recent' ? recentFetching : subjectsFetching;

  const spanBySubject = useMemo(() => new Map(subjects.map((s) => [Number(s.id), s.span])), [subjects]);
  const scopeOpts = useMemo(() => scopeOptions(subjects, spanBySubject), [subjects, spanBySubject]);
  const scope =
    chosenScope && (chosenScope === ALL_TIME || scopeOpts.some((o) => o.key === chosenScope)) ? chosenScope : defaultScope(scopeOpts);
  const scopeLabel = scope === ALL_TIME ? 'All time' : (scopeOpts.find((o) => o.key === scope)?.label ?? 'All time');
  const scopedSubjects = useMemo(() => inScope(subjects, scope, spanBySubject), [subjects, scope, spanBySubject]);
  const semesterItems = useMemo<SemesterItem[]>(
    () =>
      scopeOpts.map((o) => ({
        key: o.key,
        label: o.label,
        dates: semesterSpanLabel(o.key) ?? 'No academic year set',
        subjects: inScope(subjects, o.key, spanBySubject).length,
      })),
    [scopeOpts, subjects, spanBySubject]
  );
  const allItem: SemesterItem = { key: ALL_TIME, label: 'All time', dates: 'Every semester', subjects: subjects.length };

  // Type is the only filter left in the sheet; year and semester come from the switcher
  const filters = chosenFilters ?? NO_FILTERS;
  const filterCount = activeFilterCount(filters);
  const filteredSubjects = useMemo(() => applyClassFilters(scopedSubjects, filters, query), [scopedSubjects, filters, query]);
  const reportEntries = useMemo(() => buildClassList(filteredSubjects, null), [filteredSubjects]);
  const clearReportFilters = () => {
    setChosenFilters(NO_FILTERS);
    setQuery('');
  };

  // The newest 10 until something is typed or filtered, then every fetched class that matches
  const scopedIds = useMemo(() => new Set(scopedSubjects.map((s) => Number(s.id))), [scopedSubjects]);
  const scopedRecent = useMemo(() => recent.filter((s) => scopedIds.has(Number(s.subjectId))), [recent, scopedIds]);
  const visibleRecent = useMemo(
    () => applyRecentFilters(scopedRecent, recentFilters, recentQuery, spanBySubject),
    [scopedRecent, recentFilters, recentQuery, spanBySubject]
  );
  const recentEntries = useMemo(() => groupSessionsByDate(visibleRecent), [visibleRecent]);
  const recentFilterCount = activeFilterCount(recentFilters);
  const clearRecentFilters = () => {
    setRecentFilters(NO_FILTERS);
    setRecentQuery('');
  };
  const recentSubject = subjects.find((s) => Number(s.id) === recentFilters.subjectId);

  const onRecent = tab === 'recent';

  return (
    <div>
      <TabHeader
        eyebrow="ATTENDANCE REPORTS"
        title="Reports"
        right={
          <button
            type="button"
            onClick={() => void (onRecent ? refetchRecent() : refetchSubjects())}
            aria-label="Refresh"
            className="tap w-10 h-10 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-white shrink-0"
          >
            <RefreshCw size={17} className={isFetching ? 'animate-spin' : ''} />
          </button>
        }
      />

      <div className="px-4 pt-5">
        <SegmentedControl
          options={[
            { key: 'reports' as const, label: 'Download reports', icon: Download },
            { key: 'recent' as const, label: 'Recent lectures', icon: Clock },
          ]}
          value={tab}
          onChange={setTab}
          className="mb-4"
        />

        {subjects.length > 0 && (
          <SemesterSwitcher
            items={semesterItems}
            allItem={allItem}
            scope={scope}
            onChange={setChosenScope}
            subtitle="Pick a semester to see its subjects and lectures."
          />
        )}

        {!onRecent && subjects.length > 0 && (
          <div className="mb-1">
            <SearchFilterBar
              value={query}
              onChange={setQuery}
              placeholder="Search subjects or code"
              filterCount={filterCount}
              onOpenFilters={() => setShowFilters(true)}
              summary={`${filterSummary(filteredSubjects.length, filters)} · ${scopeLabel}`}
              onShowAll={clearReportFilters}
            />
          </div>
        )}

        {onRecent && scopedRecent.length > 0 && (
          <div className="mb-1">
            <SearchFilterBar
              value={recentQuery}
              onChange={setRecentQuery}
              placeholder="Search subject or date"
              filterCount={recentFilterCount}
              onOpenFilters={() => setShowFilters(true)}
              summary={`${recentSummary(visibleRecent.length, recentFilters, recentQuery, recentSubject?.name)} · ${scopeLabel}`}
              onShowAll={clearRecentFilters}
            />
          </div>
        )}

        {onRecent ? (
          recentLoading ? (
            <ListSkeleton count={3} />
          ) : recentError ? (
            <EmptyState
              icon={CloudOff}
              tone="danger"
              title="Could not load lectures"
              text="Check your internet connection and try again."
              action={<Button title="Try Again" icon={RefreshCw} onClick={() => void refetchRecent()} />}
            />
          ) : recentEntries.length === 0 ? (
            <EmptyCard icon={Calendar} text={
                scopedRecent.length > 0
                  ? 'No lectures match your search or filters.'
                  : recent.length > 0
                    ? 'No lectures in this semester.'
                    : 'Lectures you take attendance for will appear here.'
              } />
          ) : (
            recentEntries.map((entry) => {
              if (entry.kind === 'header') {
                return (
                  <SectionLabel key={`header-${entry.key}`} className="px-1 mt-2 mb-3">
                    {entry.label.toUpperCase()} · {entry.count}
                  </SectionLabel>
                );
              }
              const session = entry.session;
              const start = new Date(session.startTime);
              return (
                <button key={session.id} type="button" onClick={() => navigate(`/lecture/${session.id}`)} className="w-full text-left block">
                  <Card className="p-4 mb-3 flex items-center">
                    <span className="w-12 h-14 rounded-2xl bg-light-primaryBg text-primary flex flex-col items-center justify-center mr-3 shrink-0">
                      <span className="text-[10px] font-bold uppercase tracking-wide">{start.toLocaleString('en-GB', { month: 'short' })}</span>
                      <span className="text-lg font-extrabold leading-tight">{start.getDate()}</span>
                    </span>
                    <span className="flex-1 min-w-0 mr-3">
                      <span className="block text-light-text font-bold text-base leading-5 line-clamp-2">{session.subjectName}</span>
                      <span className="block text-light-muted text-xs font-medium mt-1">
                        {session.subjectCode} · {session.subjectType === 'theory' ? 'Theory' : 'Practical'} ·{' '}
                        {start.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true })}
                      </span>
                    </span>
                    <span className="flex flex-col items-end mr-2">
                      <span className="text-light-text font-extrabold text-base">
                        {session.presentCount}
                        <span className="text-light-muted text-xs font-semibold"> / {session.totalEnrolled}</span>
                      </span>
                      <span className="text-success text-[11px] font-bold">Present</span>
                    </span>
                    <ChevronRight size={18} className="text-light-subtle shrink-0" />
                  </Card>
                </button>
              );
            })
          )
        ) : subjectsError ? (
          <EmptyState
            icon={CloudOff}
            tone="danger"
            title="Could not load subjects"
            text="Check your internet connection and try again."
            action={<Button title="Try Again" icon={RefreshCw} onClick={() => void refetchSubjects()} />}
          />
        ) : filteredSubjects.length === 0 ? (
          <EmptyCard
            icon={Library}
            text={
              subjects.length === 0
                ? 'Create a subject to download its report.'
                : query.trim()
                  ? 'No subjects match your search.'
                  : scopedSubjects.length === 0
                    ? 'No subjects in this semester.'
                    : 'No subjects fit the filters you picked.'
            }
          />
        ) : (
          reportEntries.map((entry) => {
            if (entry.kind === 'header') {
              return (
                <SectionLabel key={`header-${entry.key}`} className="px-1 mt-2 mb-3">
                  {entry.label.toUpperCase()} · {entry.count}
                </SectionLabel>
              );
            }
            const subject = entry.subject;
            const practical = subject.type === 'practical';
            return (
              <Card key={subject.id} className="p-4 mb-3 flex items-center">
                <span
                  className="w-12 h-12 rounded-2xl flex items-center justify-center mr-3 shrink-0"
                  style={{ backgroundColor: '#F0EBFA', color: '#5632B5' }}
                >
                  <BookOpen size={20} strokeWidth={2} />
                </span>
                <div className="flex-1 min-w-0 mr-3">
                  <p className="text-light-text font-bold text-base truncate">{subject.name}</p>
                  <p className="text-light-muted text-xs font-medium mt-1">
                    {subject.code} · {practical ? 'Practical' : 'Theory'}
                    {subject.span ? ` · ${subject.span}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setExportFor(subject.id);
                    setShowExport(true);
                  }}
                  aria-label={`Download report for ${subject.name}`}
                  className="tap bg-light-primaryBg text-primary h-11 px-4 rounded-full flex items-center text-sm font-bold shrink-0"
                >
                  <Download size={18} className="mr-1.5" />
                  Excel
                </button>
              </Card>
            );
          })
        )}
      </div>

      <ClassFilterSheet
        open={showFilters}
        onClose={() => setShowFilters(false)}
        filters={onRecent ? recentFilters : filters}
        onChange={onRecent ? setRecentFilters : setChosenFilters}
        years={yearChoices(subjects)}
        hideSemester
        subjects={onRecent ? scopedSubjects : undefined}
        counts={
          onRecent
            ? {
                all: scopedRecent.length,
                theory: scopedRecent.filter((s) => s.subjectType === 'theory').length,
                practical: scopedRecent.filter((s) => s.subjectType === 'practical').length,
              }
            : {
                all: scopedSubjects.length,
                theory: scopedSubjects.filter((s) => s.type === 'theory').length,
                practical: scopedSubjects.filter((s) => s.type === 'practical').length,
              }
        }
      />

      <ExportSheet
        open={showExport}
        onClose={() => setShowExport(false)}
        subjects={subjects}
        initialSubjectId={exportFor}
        loading={exporting}
        onConfirm={async ({ subjectId, startDate, endDate }) => {
          try {
            setExporting(true);
            await exportAttendanceData(subjectId, { startDate, endDate });
            setShowExport(false);
            toast('Report downloaded. Find it in the Files app.');
          } catch (err) {
            toast(getErrorMessage(err, 'Could not generate the report. Check your connection and try again.'), 'error');
          } finally {
            setExporting(false);
          }
        }}
      />
    </div>
  );
}

function EmptyCard({ icon: Icon, text }: { icon: typeof Calendar; text: string }) {
  return (
    <Card className="p-6 flex flex-col items-center">
      <span className="w-14 h-14 rounded-full bg-light flex items-center justify-center text-light-subtle">
        <Icon size={26} />
      </span>
      <p className="text-light-muted text-sm font-medium mt-3 text-center">{text}</p>
    </Card>
  );
}
