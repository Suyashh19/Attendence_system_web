import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Users,
  StopCircle,
  BarChart2,
  CheckCircle2,
  XCircle,
  Hand,
  ArrowLeftRight,
  Loader2,
} from 'lucide-react';
import { CountdownTimer } from './CountdownTimer';
import { Hero } from './Layout';
import { Sheet } from './Sheet';
import { AndroidIcon, AppleIcon, Avatar, Button, StatusPill } from './ui';
import { confirmDialog, toast } from './Dialog';
import { useWakeLock } from '../hooks/useWakeLock';
import { editAttendanceRecord } from '../lib/attendance';
import { getErrorMessage } from '../lib/api';
import type { SessionAttendance } from '../types';

// Students get a short grace period for network delay, so the session is closed just after the countdown
const AUTO_END_DELAY_MS = 2500;

interface FacultySessionScreenProps {
  subjectName: string;
  correctCode: string;
  presentCount: number;
  totalEnrolled?: number;
  /** Seconds the attendance window stays open (from the server) */
  duration: number;
  /** Original session window set by faculty (used to show End Session for >20s sessions) */
  configuredDuration?: number;
  ending: boolean;
  onEndSession: () => void;
}

/** Full-screen code display while a session is live (FacultySessionModal in the app). */
export function FacultySessionScreen({
  subjectName,
  correctCode,
  presentCount,
  totalEnrolled = 0,
  duration,
  configuredDuration,
  ending,
  onEndSession,
}: FacultySessionScreenProps) {
  const [windowClosed, setWindowClosed] = useState(false);
  const onEndSessionRef = useRef(onEndSession);
  onEndSessionRef.current = onEndSession;

  // The code has to stay on screen for the whole window
  useWakeLock(true);

  // When the countdown finishes, end the session automatically and show the summary
  useEffect(() => {
    if (!windowClosed) return;
    const timer = setTimeout(() => onEndSessionRef.current(), AUTO_END_DELAY_MS);
    return () => clearTimeout(timer);
  }, [windowClosed]);

  const digits = String(correctCode).split('');
  const digitSize = digits.length <= 4 ? 52 : digits.length <= 6 ? 38 : 26;

  const totalWindowSeconds = configuredDuration ?? duration;
  const showEarlyEnd = !windowClosed && totalWindowSeconds > 20;

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto bg-navy">
      <Hero
        flat
        className="min-h-dvh flex flex-col px-6 text-white"
        style={{
          paddingTop: 'calc(env(safe-area-inset-top) + 24px)',
          paddingBottom: 'calc(env(safe-area-inset-bottom) + 24px)',
        }}
      >
        <div className="max-w-md w-full mx-auto flex-1 flex flex-col">
        {/* Which class, and whether the window is still open */}
        <div className="flex flex-col items-center">
          <span
            className={`flex items-center px-3 h-8 rounded-full text-[11px] font-bold tracking-widest ${
              windowClosed ? 'bg-white/10 text-white/70' : 'bg-success text-white'
            }`}
          >
            <span className={`w-2 h-2 rounded-full mr-2 ${windowClosed ? 'bg-white/50' : 'bg-white animate-pulse'}`} />
            {windowClosed ? 'WINDOW CLOSED' : 'LIVE SESSION'}
          </span>
          <h1 className="text-2xl font-extrabold text-center mt-3 line-clamp-2">{subjectName}</h1>
        </div>

        {/* The code students type, large enough to read from the back of the room */}
        <div className="flex-1 flex flex-col justify-center py-6">
          <div className="bg-white rounded-[32px] px-4 py-7 flex flex-col items-center shadow-glow">
            <p className="text-light-muted text-xs font-bold tracking-widest mb-4">STUDENT VERIFICATION CODE</p>
            <div className="flex justify-center self-stretch" aria-label={`Verification code ${digits.join(' ')}`}>
              {digits.map((digit, i) => (
                <div
                  key={i}
                  className="flex-1 mx-1 rounded-2xl bg-light-primaryBg flex items-center justify-center text-navy font-extrabold"
                  style={{ height: digitSize + 36, maxWidth: 72, fontSize: digitSize }}
                >
                  {digit}
                </div>
              ))}
            </div>
            <div className="flex items-center bg-success-bg text-success px-4 h-10 rounded-full mt-5 text-[15px] font-bold">
              <Users size={16} className="mr-2" />
              {totalEnrolled > 0 ? `${presentCount} of ${totalEnrolled} marked present` : `${presentCount} marked present`}
            </div>
          </div>

          <div className="flex flex-col items-center mt-8">
            <CountdownTimer duration={duration} onComplete={() => setWindowClosed(true)} />
            <p className="text-white/70 text-[13px] font-medium mt-4 text-center">
              {windowClosed ? 'Time is up. Preparing the lecture summary...' : 'Remaining time for submissions'}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-center">
          <p className="text-white/60 text-center text-[13px] leading-5 px-2">
            Show this code to your students.
          </p>
          {showEarlyEnd && (
            <button
              type="button"
              onClick={onEndSession}
              disabled={ending}
              aria-label="End attendance session early"
              className="tap mt-4 h-11 px-5 rounded-2xl bg-white/15 border border-white/25 text-white/95 text-[13.5px] font-semibold flex items-center justify-center disabled:opacity-60"
            >
              {ending ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <>
                  <StopCircle size={16} className="mr-2" />
                  End Session
                </>
              )}
            </button>
          )}
          {windowClosed && (
            <Button
              title="View Summary"
              onClick={onEndSession}
              loading={ending}
              variant="primary"
              icon={BarChart2}
              className="mt-5 w-full"
            />
          )}
        </div>
      </div>
      </Hero>
    </div>,
    document.body
  );
}

interface AttendanceSummarySheetProps {
  sessionId: number | null;
  attendances: SessionAttendance[];
  onClose: () => void;
}

/** Roster shown right after a session ends; iOS/Android filter tabs + per-student optimistic updates. */
export function AttendanceSummarySheet({ sessionId, attendances: initial, onClose }: AttendanceSummarySheetProps) {
  const queryClient = useQueryClient();
  const [attendances, setAttendances] = useState(initial);
  const attendancesRef = useRef(attendances);
  attendancesRef.current = attendances;
  const [savingIds, setSavingIds] = useState<Set<number>>(new Set());
  const [selectedPlatform, setSelectedPlatform] = useState<'ios' | 'android'>('ios');

  const setSavingFor = (studentId: number, on: boolean) =>
    setSavingIds((prev) => {
      const next = new Set(prev);
      if (on) next.add(studentId);
      else next.delete(studentId);
      return next;
    });

  useEffect(() => {
    if (sessionId !== null) {
      setAttendances(initial);
      setSavingIds(new Set());
      setSelectedPlatform('ios');
    }
  }, [sessionId, initial]);

  const { mutate: editStatus } = useMutation({
    mutationFn: ({ studentId, status }: { studentId: number; status: string }) =>
      editAttendanceRecord(sessionId!, studentId, status, 'Manually updated by faculty'),
    onMutate: ({ studentId, status }) => {
      setSavingFor(studentId, true);
      const currentRow = attendancesRef.current.find((a) => a.studentId === studentId);
      const prevSnapshot = currentRow
        ? { status: currentRow.status, editedByFaculty: currentRow.editedByFaculty }
        : null;

      setAttendances((prev) =>
        prev.map((a) =>
          a.studentId === studentId
            ? { ...a, status: status as SessionAttendance['status'], editedByFaculty: true }
            : a
        )
      );

      return { prevSnapshot };
    },
    onError: (err, variables, context) => {
      if (context?.prevSnapshot) {
        setAttendances((prev) =>
          prev.map((a) =>
            a.studentId === variables.studentId
              ? {
                  ...a,
                  status: context.prevSnapshot!.status,
                  editedByFaculty: context.prevSnapshot!.editedByFaculty,
                }
              : a
          )
        );
      }
      toast(getErrorMessage(err, 'Could not update attendance.'), 'error');
    },
    onSettled: (_data, _err, variables) => {
      setSavingFor(variables.studentId, false);
      if (sessionId != null) {
        queryClient.invalidateQueries({ queryKey: ['session-details', Number(sessionId)] });
      }
      queryClient.invalidateQueries({ queryKey: ['recent-sessions'] });
      queryClient.invalidateQueries({ queryKey: ['subject-analytics'] });
    },
  });

  const handleToggleStudent = async (item: SessionAttendance) => {
    if (!sessionId || savingIds.has(item.studentId)) return;

    if (item.status === 'EXCUSED') {
      const ok = await confirmDialog({
        title: 'Student is excused',
        message: `${item.student.name || 'This student'} has approved leave for this lecture. Mark them present anyway?`,
        confirmLabel: 'Mark present',
      });
      if (!ok) return;
      editStatus({ studentId: item.studentId, status: 'PRESENT' });
      return;
    }

    const nextStatus = item.status === 'PRESENT' ? 'ABSENT' : 'PRESENT';
    editStatus({ studentId: item.studentId, status: nextStatus });
  };

  const presentCount = attendances.filter((a) => a.status === 'PRESENT').length;
  const absentCount = attendances.filter((a) => a.status === 'ABSENT').length;

  const iosStudents = useMemo(
    () => attendances.filter((a) => a.student?.devicePlatform === 'ios'),
    [attendances]
  );
  const androidStudents = useMemo(
    () => attendances.filter((a) => a.student?.devicePlatform !== 'ios'),
    [attendances]
  );
  const displayedStudents = selectedPlatform === 'ios' ? iosStudents : androidStudents;

  return (
    <Sheet
      open={sessionId !== null}
      onClose={onClose}
      title="Lecture Summary"
      subtitle={`${attendances.length} ${attendances.length === 1 ? 'student' : 'students'} in this subject`}
      tall
    >
      <div className="flex gap-3 mb-3 shrink-0">
        <SummaryTile icon={CheckCircle2} value={presentCount} label="PRESENT" tone="success" />
        <SummaryTile icon={XCircle} value={absentCount} label="ABSENT" tone="danger" />
      </div>

      {/* Platform tabs matching AttendanceApp */}
      <div className="flex bg-light p-1 rounded-2xl mb-3 border border-light-border shrink-0" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={selectedPlatform === 'ios'}
          onClick={() => setSelectedPlatform('ios')}
          className={`flex-1 flex items-center justify-center py-2.5 rounded-xl text-xs font-bold transition-colors ${
            selectedPlatform === 'ios' ? 'bg-primary text-white' : 'text-light-muted'
          }`}
        >
          <AppleIcon size={16} className="mr-1.5" />
          iOS Users ({iosStudents.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={selectedPlatform === 'android'}
          onClick={() => setSelectedPlatform('android')}
          className={`flex-1 flex items-center justify-center py-2.5 rounded-xl text-xs font-bold transition-colors ${
            selectedPlatform === 'android' ? 'bg-primary text-white' : 'text-light-muted'
          }`}
        >
          <AndroidIcon size={16} className="mr-1.5" />
          Android Users ({androidStudents.length})
        </button>
      </div>

      <div className="bg-light-primaryBg text-primary rounded-2xl px-4 py-3 mb-2 flex items-center shrink-0">
        <Hand size={16} className="mr-2.5 shrink-0" />
        <p className="text-[13px] font-medium leading-[18px]">
          {selectedPlatform === 'ios'
            ? 'Tap the status pill next to any iOS student to manually mark them present.'
            : 'Tap the status pill next to any student to adjust their attendance before closing.'}
        </p>
      </div>

      {displayedStudents.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
          {selectedPlatform === 'ios' ? (
            <AppleIcon size={34} className="text-light-subtle mb-2" />
          ) : (
            <AndroidIcon size={34} className="text-light-subtle mb-2" />
          )}
          <p className="text-light-muted text-sm font-semibold whitespace-pre-line">
            {selectedPlatform === 'ios'
              ? 'No iOS students enrolled in this subject.\nYou can add one under Subject → Add Student.'
              : 'No Android students enrolled in this subject.'}
          </p>
        </div>
      ) : (
        <ul className="flex-1 overflow-y-auto min-h-0">
          {displayedStudents.map((item) => {
            const isSavingRow = savingIds.has(item.studentId);
            return (
              <li key={item.studentId} className="flex items-center py-3 border-b border-light-border">
                <Avatar name={item.student.name} size={40} />
                <div className="flex-1 mx-3 min-w-0">
                  <p className="text-light-text text-[15px] font-bold truncate">{item.student.name}</p>
                  <p className="text-light-muted text-xs font-medium mt-0.5">
                    {item.student.prn ? `PRN: ${item.student.prn}` : `#${item.student.id}`}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isSavingRow}
                  onClick={() => void handleToggleStudent(item)}
                  aria-label={`${item.student.name} is ${item.status}. Tap to change.`}
                  className={`flex items-center ${isSavingRow ? 'opacity-70' : ''}`}
                >
                  <StatusPill status={item.status} edited={item.editedByFaculty} />
                  {isSavingRow ? (
                    <Loader2 size={15} className="ml-2 animate-spin text-primary" />
                  ) : (
                    <ArrowLeftRight size={14} className="ml-1.5 text-light-subtle" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <Button title="Done" onClick={onClose} className="mt-4 w-full shrink-0" />
    </Sheet>
  );
}

function SummaryTile({
  icon: Icon,
  value,
  label,
  tone,
}: {
  icon: typeof CheckCircle2;
  value: number;
  label: string;
  tone: 'success' | 'danger';
}) {
  const color = tone === 'success' ? 'bg-success-bg text-success' : 'bg-danger-bg text-danger';
  return (
    <div className={`flex-1 rounded-2xl p-4 flex items-center ${color}`}>
      <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center mr-3">
        <Icon size={22} />
      </div>
      <div>
        <p className="text-2xl font-extrabold leading-none">{value}</p>
        <p className="text-[11px] font-bold tracking-widest mt-1">{label}</p>
      </div>
    </div>
  );
}
