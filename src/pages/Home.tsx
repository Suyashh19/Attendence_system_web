import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Radio, BookOpen, Users, Play, ChevronRight, ChevronLeft, School, CloudOff, RefreshCw, Loader2, SearchX, X, Search, XCircle, Calendar, CalendarDays } from 'lucide-react';
import { getMySubjects, startSession, endSession, getMyActiveSession, getSubjectEnrollments } from '../lib/attendance';
import { getPendingLeaves } from '../lib/leaves';
import { getErrorMessage } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import { useSettingsStore } from '../store/settingsStore';
import { useSocket } from '../hooks/useSocket';
import { Button, Chip, EmptyState, SectionLabel, SegmentedControl } from '../components/ui';
import { Hero } from '../components/Layout';
import { confirmDialog, toast } from '../components/Dialog';
import { CreateSubjectSheet } from '../components/SubjectSheets';
import { TabSkeleton } from '../components/Skeleton';
import { offerToShareSubject } from '../lib/share';
import { NO_FILTERS, applyClassFilters, buildClassList } from '../utils/classesView';
import {
  OTHER_YEAR,
  currentAcademicYear,
  currentTerm,
  groupByAcademicYear,
  parseSpan,
  subjectsInTerm,
  termsPresent,
  type Term,
} from '../utils/academicYear';
import { FacultySessionScreen, AttendanceSummarySheet } from '../components/SessionModals';
import type { FacultySession, SessionAttendance, Subject } from '../types';

export default function HomePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  // The semester months are read by plain functions, so this only makes the page redraw when they change
  useSettingsStore((s) => s.calendar);
  const confirmStart = useSettingsStore((s) => s.confirmStart);
  const homeStart = useSettingsStore((s) => s.homeStart);
  const sessionSeconds = useSettingsStore((s) => s.sessionSeconds);

  const [activeSession, setActiveSession] = useState<
    (FacultySession & { windowSeconds: number; configuredWindowSeconds?: number }) | null
  >(null);
  const [liveCount, setLiveCount] = useState<{ sessionId: number; presentCount: number } | null>(null);
  const [summary, setSummary] = useState<{ sessionId: number; attendances: SessionAttendance[] } | null>(null);
  const [starting, setStarting] = useState(false);
  const [ending, setEnding] = useState(false);
  const endingRef = useRef(false);
  const [showCreate, setShowCreate] = useState(false);
  // undefined = not touched yet, so the list opens inside the running academic year and term
  const [openYear, setOpenYear] = useState<string | null | undefined>(undefined);
  const [pickedTerm, setPickedTerm] = useState<Term | null | undefined>(undefined);
  const [typeFilter, setTypeFilter] = useState<'theory' | 'practical' | null>(null);
  const [search, setSearch] = useState('');
  // Bumped when the page comes back into view, to re-check for a running session
  const [visibleTick, setVisibleTick] = useState(0);

  const { data: subjects = [], isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['subjects'],
    queryFn: getMySubjects,
  });

  const subjectIds = useMemo(() => subjects.map((s) => String(s.id)), [subjects]);
  const liveSubject = activeSession ? subjects.find((s) => s.id === Number(activeSession.subjectId)) : undefined;

  // How many leave requests are waiting, across all subjects
  const { data: pendingLeaves } = useQuery({ queryKey: ['pending-leaves'], queryFn: getPendingLeaves });
  const pendingLeaveCount = pendingLeaves?.length ?? 0;

  // The class list of the subject being taken, so the session screen can show the whole room
  const { data: sessionRoster } = useQuery({
    queryKey: ['enrollments', Number(activeSession?.subjectId)],
    queryFn: () => getSubjectEnrollments(Number(activeSession!.subjectId)),
    enabled: !!activeSession,
  });

  // Year > semester folders. Typing in the search box looks across every year.
  const yearGroups = useMemo(() => groupByAcademicYear(subjects), [subjects]);
  const searching = search.trim().length > 0;
  const defaultYear =
    yearGroups.length === 1
      ? yearGroups[0].key
      : homeStart === 'years'
        ? null
        : (yearGroups.find((g) => g.key === currentAcademicYear())?.key ?? null);
  const shownYear = openYear === undefined ? defaultYear : openYear;
  const yearGroup = shownYear ? (yearGroups.find((g) => g.key === shownYear) ?? null) : null;
  const termsHere = yearGroup ? termsPresent(yearGroup) : [];
  const activeTerm: Term | null = !yearGroup
    ? null
    : pickedTerm !== undefined && termsHere.includes(pickedTerm)
      ? pickedTerm
      : termsHere.includes(currentTerm())
        ? currentTerm()
        : (termsHere[0] ?? null);
  const showYearCards = subjects.length > 0 && !yearGroup && !searching;
  const termSubjects = yearGroup ? subjectsInTerm(yearGroup.subjects, activeTerm) : [];
  const theoryCount = termSubjects.filter((s) => s.type === 'theory').length;
  const practicalCount = termSubjects.filter((s) => s.type === 'practical').length;
  const filtered: Subject[] = searching
    ? applyClassFilters(subjects, NO_FILTERS, search)
    : yearGroup
      ? termSubjects.filter((s) => !typeFilter || s.type === typeFilter)
      : [];
  const listEntries = useMemo(() => buildClassList(filtered, liveSubject?.id ?? null), [filtered, liveSubject?.id]);

  // ─── Ending a session ───────────────────────────────────────────────────────
  // Also runs when the server closes the session by itself; the end call then just returns the roster
  const handleEndSession = useCallback(
    async (target?: { id: number }) => {
      const session = target ?? activeSession;
      if (!session || endingRef.current) return;
      endingRef.current = true;
      setEnding(true);
      try {
        for (;;) {
          try {
            const res = await endSession(session.id);
            setActiveSession(null);
            setLiveCount(null);
            queryClient.invalidateQueries({ queryKey: ['recent-sessions'] });
            if (res.attendances?.length) setSummary({ sessionId: session.id, attendances: res.attendances });
            return;
          } catch (err) {
            // Keep the session on screen so the faculty can retry instead of silently losing it
            const retry = await confirmDialog({
              title: 'Could not end session',
              message: `${getErrorMessage(err, 'Something went wrong.')}\n\nThe session also closes by itself shortly after the timer runs out.`,
              confirmLabel: 'Try Again',
              cancelLabel: 'Close',
            });
            if (!retry) {
              setActiveSession(null);
              setLiveCount(null);
              return;
            }
          }
        }
      } finally {
        endingRef.current = false;
        setEnding(false);
      }
    },
    [activeSession, queryClient]
  );
  const handleEndSessionRef = useRef(handleEndSession);
  handleEndSessionRef.current = handleEndSession;

  // ─── Live updates ───────────────────────────────────────────────────────────
  useSocket({
    subjectIds,
    onSessionEnded: (data) => {
      // The server closed the faculty's session by itself: fetch the roster and show the summary
      if (activeSession && activeSession.id === Number(data.sessionId)) handleEndSessionRef.current();
    },
    onAttendanceCount: (data) => setLiveCount({ sessionId: Number(data.sessionId), presentCount: data.presentCount }),
  });

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') setVisibleTick((t) => t + 1);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  // ─── Recovery: reopen a session that is still running (page reloaded or reopened) ───
  useEffect(() => {
    if (activeSession) return;
    let cancelled = false;
    (async () => {
      try {
        const result = await getMyActiveSession();
        if (cancelled || !result?.active || !result.session) return;
        const session = result.session;
        const remainingMs = new Date(session.windowExpiry).getTime() - new Date(session.serverTime).getTime();
        if (remainingMs > 0) {
          setLiveCount({ sessionId: Number(session.id), presentCount: session.presentCount ?? 0 });
          setActiveSession({
            ...session,
            windowSeconds: Math.ceil(remainingMs / 1000),
            configuredWindowSeconds: session.windowSeconds ?? sessionSeconds,
          });
        } else {
          // The window is over but the session was never closed: close it and show the summary
          handleEndSessionRef.current({ id: Number(session.id) });
        }
      } catch {
        // Best-effort; the server closes the session by itself anyway
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleTick]);

  // ─── Starting a session ─────────────────────────────────────────────────────
  const handleStartPress = async (subject: Subject) => {
    if (!confirmStart) {
      startSessionFor(subject);
      return;
    }
    const ok = await confirmDialog({
      title: 'Start Attendance',
      message: `Start an attendance session for "${subject.name}"?\n\nStudents get ${sessionSeconds} seconds to type the code you show them, so start only when the class is ready.`,
      confirmLabel: 'Start',
    });
    if (ok) startSessionFor(subject);
  };

  const startSessionFor = async (subject: Subject) => {
    if (starting || activeSession) return;

    // The timetable slot stored with the session: now, for one hour
    const pad = (n: number) => String(n).padStart(2, '0');
    const now = new Date();
    const later = new Date(now.getTime() + 60 * 60 * 1000);

    try {
      setStarting(true);
      const session = await startSession({
        subjectId: subject.id,
        date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
        startTime: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
        endTime: `${pad(later.getHours())}:${pad(later.getMinutes())}`,
        windowSeconds: sessionSeconds,
      });
      // Countdown length comes from the server's window, not a hard-coded number
      const windowMs = new Date(session.windowExpiry).getTime() - new Date(session.serverTime).getTime();
      const windowSeconds = windowMs > 0 ? Math.ceil(windowMs / 1000) : session.windowSeconds || sessionSeconds;
      setLiveCount(null);
      setActiveSession({
        ...session,
        subjectName: subject.name,
        windowSeconds,
        configuredWindowSeconds: session.windowSeconds ?? sessionSeconds,
      });
    } catch (err) {
      toast(getErrorMessage(err, 'Failed to start the session. Please try again.'), 'error');
    } finally {
      setStarting(false);
    }
  };

  // ─── Render ─────────────────────────────────────────────────────────────────
  if (isLoading) return <TabSkeleton />;

  if (isError) {
    return (
      <div className="pt-24 px-4">
        <EmptyState
          icon={CloudOff}
          tone="danger"
          title="Could not load your subjects"
          text="Check your internet connection and try again."
          action={<Button title="Try Again" icon={RefreshCw} onClick={() => refetch()} />}
        />
      </div>
    );
  }

  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <div>
      <Hero as="header" className="px-5 pb-6 text-white mb-3" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 16px)' }}>
        <div className="flex items-center">
          <h1 className="flex-1 min-w-0 mr-2 text-white text-[22px] font-extrabold truncate">Hello, {firstName}</h1>
          <button
            type="button"
            onClick={() => refetch()}
            aria-label="Refresh"
            className="tap w-11 h-11 rounded-full bg-white/10 border border-white/15 flex items-center justify-center mr-2 shrink-0"
          >
            <RefreshCw size={18} className={isFetching ? 'animate-spin' : ''} />
          </button>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            aria-label="Create a subject"
            className="tap bg-white text-primary h-11 pl-3 pr-4 rounded-full flex items-center text-sm font-bold shrink-0"
          >
            <Plus size={18} className="mr-1.5" />
            New subject
          </button>
        </div>

        <button
          type="button"
          onClick={() => navigate('/leave-requests')}
          aria-label={`Leave requests, ${pendingLeaveCount} waiting`}
          className={`tap w-full rounded-2xl px-4 flex items-center text-left ${
            pendingLeaveCount > 0 ? 'bg-white text-light-text py-3 mt-5' : 'bg-white/10 border border-white/10 py-2 mt-4'
          }`}
        >
          <span
            className={`w-10 h-10 rounded-full flex items-center justify-center mr-3 shrink-0 ${
              pendingLeaveCount > 0 ? 'bg-light-primaryBg text-primary' : 'bg-white/10 text-white'
            }`}
          >
            <Calendar size={20} />
          </span>
          <span className="flex-1 min-w-0">
            <span className={`block text-[15px] font-bold ${pendingLeaveCount > 0 ? 'text-light-text' : 'text-white'}`}>Leave requests</span>
            <span className={`block text-xs font-medium mt-0.5 ${pendingLeaveCount > 0 ? 'text-light-muted' : 'text-white/60'}`}>
              {pendingLeaveCount > 0 ? `${pendingLeaveCount} waiting for your answer` : 'Nothing waiting'}
            </span>
          </span>
          {pendingLeaveCount > 0 && (
            <span className="bg-primary text-white min-w-[28px] h-7 px-2 rounded-full flex items-center justify-center mr-2 text-xs font-extrabold">
              {pendingLeaveCount}
            </span>
          )}
          <ChevronRight size={18} className={pendingLeaveCount > 0 ? 'text-primary' : 'text-white/60'} />
        </button>

        {/* What is happening right now */}
        <div
          className={`rounded-2xl px-4 py-3 mt-3 flex items-center ${liveSubject ? 'bg-white text-light-text' : 'bg-white/10 border border-white/10'}`}
        >
          {liveSubject ? (
            <span className="w-8 h-8 rounded-full bg-success-bg flex items-center justify-center mr-3">
              <span className="w-2.5 h-2.5 rounded-full bg-success" />
            </span>
          ) : (
            <Radio size={18} className="mr-2.5 text-white/60 shrink-0" />
          )}
          <p className={`text-[13px] leading-[18px] ${liveSubject ? 'font-bold' : 'text-white/80 font-medium'}`}>
            {liveSubject
              ? `Attendance is open for ${liveSubject.name}`
              : 'No session running. Tap Start on a subject when the class is ready.'}
          </p>
        </div>
      </Hero>

      {subjects.length > 0 && (
        <div className="px-4 mt-4">
          <div className="flex items-center bg-light-card border border-light-border rounded-2xl px-4 h-[52px] focus-within:border-primary">
            <Search size={18} className="text-light-subtle mr-2.5 shrink-0" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search all subjects by name or code"
              autoCorrect="off"
              autoCapitalize="none"
              className="flex-1 min-w-0 bg-transparent outline-none text-light-text font-medium placeholder:text-light-subtle"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} aria-label="Clear search" className="text-light-subtle">
                <XCircle size={18} />
              </button>
            )}
          </div>

          {searching && (
            <p className="text-light-muted text-xs font-semibold mt-3">
              {filtered.length} {filtered.length === 1 ? 'subject' : 'subjects'} found in all years
            </p>
          )}

          {showYearCards && (
            <div>
              <SectionLabel className="px-1 mt-5 mb-3">ACADEMIC YEARS</SectionLabel>
              {yearGroups.map((group) => (
                <AcademicYearCard
                  key={group.key}
                  label={group.key === OTHER_YEAR ? 'Other subjects' : group.label}
                  subjectCount={group.subjects.length}
                  odd={group.counts.Odd}
                  even={group.counts.Even}
                  isCurrent={group.key === currentAcademicYear()}
                  live={!!liveSubject && group.subjects.some((s) => s.id === liveSubject.id)}
                  onOpen={() => {
                    setOpenYear(group.key);
                    setPickedTerm(undefined);
                    setTypeFilter(null);
                  }}
                />
              ))}
            </div>
          )}

          {yearGroup && !searching && (
            <div className="mt-4">
              {yearGroups.length > 1 && (
                <button
                  type="button"
                  onClick={() => setOpenYear(null)}
                  aria-label="Back to all academic years"
                  className="flex items-center -ml-1 pr-3 h-9 mb-1 text-primary font-bold text-sm"
                >
                  <ChevronLeft size={18} />
                  All years
                </button>
              )}
              <h2 className="text-light-text text-xl font-extrabold mb-3">{yearGroup.key === OTHER_YEAR ? 'Other subjects' : yearGroup.label}</h2>
              {termsHere.length > 1 && (
                <SegmentedControl
                  options={termsHere.map((t) => ({ key: t ?? 'none', label: t ? `${t} semester` : 'No semester' }))}
                  value={activeTerm ?? 'none'}
                  onChange={(key) => {
                    setPickedTerm(key === 'none' ? null : (key as Term));
                    setTypeFilter(null);
                  }}
                />
              )}
              {theoryCount > 0 && practicalCount > 0 && (
                <div className="flex gap-2 mt-3">
                  <Chip
                    label={`Theory · ${theoryCount}`}
                    selected={typeFilter === 'theory'}
                    onClick={() => setTypeFilter(typeFilter === 'theory' ? null : 'theory')}
                  />
                  <Chip
                    label={`Practical · ${practicalCount}`}
                    selected={typeFilter === 'practical'}
                    onClick={() => setTypeFilter(typeFilter === 'practical' ? null : 'practical')}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {subjects.length === 0 ? (
        <div className="px-4 pt-6">
          <EmptyState
            icon={School}
            title="No subjects yet"
            text="Create a subject, then share its code with your students so they can enroll."
            action={<Button title="Create Subject" icon={Plus} onClick={() => setShowCreate(true)} />}
          />
        </div>
      ) : showYearCards ? null : filtered.length === 0 ? (
        <div className="px-4">
          <EmptyState
            icon={searching ? SearchX : BookOpen}
            title={searching ? 'No subjects match' : undefined}
            text={
              searching
                ? `Nothing found for "${search.trim()}".`
                : typeFilter
                  ? 'No subjects of this type in this semester.'
                  : `No ${activeTerm ? activeTerm + ' semester ' : ''}subjects in this year yet.`
            }
            action={
              searching || typeFilter ? (
                <Button
                  title={searching ? 'Clear search' : 'Show all types'}
                  variant="outline"
                  icon={X}
                  onClick={() => {
                    setSearch('');
                    setTypeFilter(null);
                  }}
                />
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="px-4 mt-4">
          {listEntries.map((entry) =>
            entry.kind === 'header' ? (
              <SectionLabel key={`header-${entry.key}`} className="px-1 mt-4 mb-3">
                {entry.label.toUpperCase()} · {entry.count}
              </SectionLabel>
            ) : (
              <SubjectCard
                key={entry.subject.id}
                subject={entry.subject}
                live={liveSubject?.id === entry.subject.id}
                onOpen={() => navigate(`/subject/${entry.subject.id}`)}
                onStart={() => handleStartPress(entry.subject)}
              />
            )
          )}
        </div>
      )}

      <CreateSubjectSheet
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onSuccess={(_type, created) => {
          setShowCreate(false);
          // Show the new subject: open its year and term, and drop a search that would hide it
          const parsed = parseSpan(created.span);
          setOpenYear(parsed?.year ?? OTHER_YEAR);
          setPickedTerm(parsed?.term ?? null);
          setTypeFilter(null);
          setSearch('');
          queryClient.invalidateQueries({ queryKey: ['subjects'] });
          void offerToShareSubject(created);
        }}
      />

      {activeSession && (
        <FacultySessionScreen
          key={activeSession.id}
          subjectName={activeSession.subjectName || liveSubject?.name || ''}
          correctCode={activeSession.correctCode}
          presentCount={liveCount && liveCount.sessionId === Number(activeSession.id) ? liveCount.presentCount : 0}
          totalEnrolled={sessionRoster?.filter((st) => st.status === 'APPROVED').length ?? 0}
          duration={activeSession.windowSeconds}
          configuredDuration={activeSession.configuredWindowSeconds ?? activeSession.windowSeconds ?? sessionSeconds}
          ending={ending}
          onEndSession={() => handleEndSession()}
        />
      )}

      <AttendanceSummarySheet
        sessionId={summary?.sessionId ?? null}
        attendances={summary?.attendances ?? []}
        onClose={() => setSummary(null)}
      />

      {starting && (
        <div className="fixed inset-0 z-50 bg-navy/55 flex items-center justify-center p-6 animate-fade-in">
          <div className="bg-light-card rounded-3xl px-10 py-7 flex flex-col items-center">
            <Loader2 size={32} className="animate-spin text-primary" />
            <p className="text-light-text font-bold mt-4">Starting session...</p>
          </div>
        </div>
      )}
    </div>
  );
}

/** "Theory · 2026-27 Odd": the type and the semester label, when there is one. */
function subjectMeta(subject: Subject): string {
  return [subject.type === 'practical' ? 'Practical' : 'Theory', subject.span].filter(Boolean).join(' · ');
}

function SubjectCard({ subject, live, onOpen, onStart }: { subject: Subject; live: boolean; onOpen: () => void; onStart: () => void }) {
  return (
    <div className={`bg-light-card rounded-3xl p-4 border shadow-card mb-3 ${live ? 'border-success' : 'border-light-border'}`}>
      <button type="button" onClick={onOpen} className="w-full flex items-center text-left" aria-label={`Open ${subject.name}`}>
        <span
          className="w-[52px] h-[52px] rounded-2xl flex items-center justify-center mr-3 shrink-0"
          style={{ backgroundColor: '#F0EBFA', color: '#5632B5' }}
        >
          <BookOpen size={22} strokeWidth={2} />
        </span>
        <span className="flex-1 min-w-0 mr-2">
          <span className="block text-light-text font-bold text-[16px] truncate">{subject.name}</span>
          <span className="flex items-center mt-1 min-w-0">
            <span className="bg-light px-2 py-0.5 rounded-md mr-2 text-light-muted text-[11px] font-bold tracking-wide shrink-0">{subject.code}</span>
            <span className="text-light-muted text-xs font-medium truncate">{subjectMeta(subject)}</span>
          </span>
        </span>
        {live && (
          <span className="bg-success-bg text-success px-3 h-8 rounded-full flex items-center mr-1 text-[11px] font-bold tracking-wide shrink-0">
            <span className="w-2 h-2 rounded-full bg-success mr-2" />
            LIVE
          </span>
        )}
        <ChevronRight size={18} className="text-light-subtle shrink-0" />
      </button>

      <div className="flex items-center mt-4 pt-3 border-t border-light-border">
        <Users size={18} className="text-light-muted mr-1.5" />
        <button type="button" onClick={onOpen} className="flex-1 text-left text-light-muted text-sm font-medium">
          Students and lectures
        </button>
        {!live && (
          <button
            type="button"
            onClick={onStart}
            aria-label={`Start attendance for ${subject.name}`}
            className="tap bg-primary text-white h-10 pl-3 pr-4 rounded-full flex items-center text-sm font-bold shadow-glow"
          >
            <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center mr-2">
              <Play size={11} fill="currentColor" />
            </span>
            Start
          </button>
        )}
      </div>
    </div>
  );
}

/** One academic year on the Subjects tab. Tapping it opens the year's semesters. */
function AcademicYearCard({
  label,
  subjectCount,
  odd,
  even,
  isCurrent,
  live,
  onOpen,
}: {
  label: string;
  subjectCount: number;
  odd: number;
  even: number;
  isCurrent: boolean;
  live: boolean;
  onOpen: () => void;
}) {
  const terms = [odd > 0 ? `Odd ${odd}` : '', even > 0 ? `Even ${even}` : ''].filter(Boolean).join(' · ');
  return (
    <button type="button" onClick={onOpen} className="tap w-full text-left block mb-3" aria-label={`Academic year ${label}`}>
      <div className={`bg-light-card rounded-3xl p-4 border shadow-card flex items-center ${isCurrent ? 'border-primary' : 'border-light-border'}`}>
        <span
          className={`w-[52px] h-[52px] rounded-2xl flex items-center justify-center mr-3 shrink-0 ${
            isCurrent ? 'bg-light-primaryBg text-primary' : 'bg-light text-light-muted'
          }`}
        >
          <CalendarDays size={22} />
        </span>
        <span className="flex-1 min-w-0 mr-2">
          <span className="flex items-center flex-wrap gap-1.5">
            <span className="text-light-text font-extrabold text-[18px]">{label}</span>
            {isCurrent && <span className="bg-light-primaryBg text-primary px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide">CURRENT</span>}
            {live && (
              <span className="bg-success-bg text-success px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide flex items-center">
                <span className="w-1.5 h-1.5 rounded-full bg-success mr-1" />
                LIVE
              </span>
            )}
          </span>
          <span className="block text-light-muted text-xs font-medium mt-1 truncate">
            {subjectCount} {subjectCount === 1 ? 'subject' : 'subjects'}
            {terms ? ` · ${terms}` : ''}
          </span>
        </span>
        <ChevronRight size={18} className="text-light-subtle shrink-0" />
      </div>
    </button>
  );
}
