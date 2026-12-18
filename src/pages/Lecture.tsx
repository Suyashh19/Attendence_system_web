import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, Users, Search, XCircle, ArrowLeftRight, RefreshCw } from 'lucide-react';
import { getSessionDetails, editAttendanceRecord } from '../lib/attendance';
import { getErrorMessage } from '../lib/api';
import { MIN_ATTENDANCE_PERCENT } from '../theme';
import { ScreenHeader } from '../components/Layout';
import { Avatar, Button, Card, Chip, EmptyState, IosBadge, ProgressRing, SectionLabel, StatusPill } from '../components/ui';
import { ListSkeleton } from '../components/Skeleton';
import { confirmDialog, toast } from '../components/Dialog';
import type { SessionDetailsResponse } from '../types';

/** One lecture's roster; tap a status to correct it. */
export default function LecturePage() {
  const { id } = useParams();
  const sessionId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['session-details', sessionId],
    queryFn: () => getSessionDetails(sessionId),
    enabled: !!sessionId,
  });

  // Students whose change is still on its way to the server; their button waits so taps cannot overlap
  const [saving, setSaving] = useState<Set<number>>(new Set());
  const setSavingFor = (studentId: number, on: boolean) =>
    setSaving((prev) => {
      const next = new Set(prev);
      if (on) next.add(studentId);
      else next.delete(studentId);
      return next;
    });

  const detailsKey = ['session-details', sessionId];

  // Finding students quickly: search by name, PRN or roll, and show only the ones that need a look
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'INVALID' | 'ABSENT' | null>(null);

  // The new status shows at once; the server catches up in the background and the old one returns if it refuses
  const editMutation = useMutation({
    mutationKey: ['edit-attendance'],
    mutationFn: ({ studentId, status }: { studentId: number; status: string }) => editAttendanceRecord(sessionId, studentId, status),
    onMutate: async ({ studentId, status }) => {
      setSavingFor(studentId, true);
      await queryClient.cancelQueries({ queryKey: detailsKey });
      const previous = queryClient.getQueryData<SessionDetailsResponse>(detailsKey);
      queryClient.setQueryData<SessionDetailsResponse>(detailsKey, (old) =>
        old
          ? {
              ...old,
              students: old.students.map((st) =>
                st.id === studentId ? { ...st, status: status as typeof st.status, editedByFaculty: true, reason: null } : st
              ),
            }
          : old
      );
      return { previous };
    },
    onError: (err, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(detailsKey, context.previous);
      toast(getErrorMessage(err, 'Failed to update attendance.'), 'error');
    },
    onSettled: (_data, _err, { studentId }) => {
      setSavingFor(studentId, false);
      // Refetch once the last pending change has landed, so an older answer cannot undo a newer tap
      if (queryClient.isMutating({ mutationKey: ['edit-attendance'] }) <= 1) queryClient.invalidateQueries({ queryKey: detailsKey });
      queryClient.invalidateQueries({ queryKey: ['recent-sessions'] });
      queryClient.invalidateQueries({ queryKey: ['subject-analytics'] });
    },
  });

  const toggleStatus = async (studentId: number, currentStatus: string, name?: string | null) => {
    // An excused student has approved leave: do not overwrite that with a stray tap
    if (currentStatus === 'EXCUSED') {
      const ok = await confirmDialog({
        title: 'Student is excused',
        message: `${name || 'This student'} has approved leave for this lecture. Mark them present anyway?`,
        confirmLabel: 'Mark present',
      });
      if (ok) editMutation.mutate({ studentId, status: 'PRESENT' });
      return;
    }
    editMutation.mutate({ studentId, status: currentStatus === 'PRESENT' ? 'ABSENT' : 'PRESENT' });
  };

  if (isLoading) {
    return (
      <div>
        <ScreenHeader title="Lecture" back />
        <ListSkeleton className="p-4 pt-6" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div>
        <ScreenHeader title="Lecture" back />
        <EmptyState
          icon={AlertCircle}
          tone="danger"
          title="Failed to load details"
          text="Check your internet connection and open this lecture again."
          action={
            <div className="flex gap-3">
              <Button title="Go Back" variant="outline" icon={ArrowLeft} onClick={() => navigate(-1)} />
              <Button title="Try Again" icon={RefreshCw} onClick={() => void refetch()} />
            </div>
          }
        />
      </div>
    );
  }

  const { session, students } = data;
  const presentCount = students.filter((s) => s.status === 'PRESENT').length;
  const rate = students.length > 0 ? Math.round((presentCount / students.length) * 100) : 0;
  const good = rate >= MIN_ATTENDANCE_PERCENT;

  const needle = query.trim().toLowerCase();
  const shown = students.filter((s) => {
    if (statusFilter && s.status !== statusFilter) return false;
    if (!needle) return true;
    return [s.name, s.prn].some((v) => v && String(v).toLowerCase().includes(needle));
  });
  const invalidCount = students.filter((s) => s.status === 'INVALID').length;
  const absentCount = students.filter((s) => s.status === 'ABSENT').length;

  return (
    <div>
      <ScreenHeader
        title={session.subjectName}
        subtitle={new Date(session.date).toLocaleString('en-GB', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })}
        back
        right={
          <button
            type="button"
            onClick={() => void refetch()}
            aria-label="Refresh lecture"
            className="tap ml-2 w-10 h-10 bg-white/10 border border-white/15 rounded-full flex items-center justify-center text-white shrink-0"
          >
            <RefreshCw size={17} className={isFetching ? 'animate-spin' : ''} />
          </button>
        }
      />

      <div className="p-4">
        <Card className="p-5 mb-6 flex items-center">
          <ProgressRing percent={rate} size={96} strokeWidth={10} color={good ? '#0B815A' : '#D92D20'}>
            <span className={`text-2xl font-extrabold ${good ? 'text-success' : 'text-danger'}`}>{rate}%</span>
          </ProgressRing>
          <div className="flex-1 ml-5 min-w-0 flex flex-col justify-center items-start">
            <p className="text-light-muted font-bold text-[11px] uppercase tracking-[1.1px] leading-4">Attendance Rate</p>
            <div className="flex items-baseline my-1">
              <span className="text-success text-[28px] font-extrabold leading-8">{presentCount}</span>
              <span className="text-light-muted text-base font-semibold leading-[22px] ml-1">/ {students.length}</span>
            </div>
            <p className="text-light-muted font-bold text-[11px] tracking-[0.8px] leading-4">STUDENTS PRESENT</p>
          </div>
        </Card>

        {students.length > 0 && (
          <div className="mb-4">
            <div className="flex items-center bg-light-card border border-light-border rounded-2xl px-4 h-[52px] mb-3 focus-within:border-primary">
              <Search size={18} className="text-light-subtle mr-2.5 shrink-0" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name or PRN"
                autoCorrect="off"
                className="flex-1 min-w-0 bg-transparent outline-none text-light-text font-medium placeholder:text-light-subtle"
              />
              {query && (
                <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="text-light-subtle">
                  <XCircle size={18} />
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <Chip
                label={`Needs review · ${invalidCount}`}
                icon={AlertCircle}
                tone="danger"
                selected={statusFilter === 'INVALID'}
                onClick={() => setStatusFilter(statusFilter === 'INVALID' ? null : 'INVALID')}
              />
              <Chip
                label={`Absent · ${absentCount}`}
                icon={XCircle}
                selected={statusFilter === 'ABSENT'}
                onClick={() => setStatusFilter(statusFilter === 'ABSENT' ? null : 'ABSENT')}
              />
            </div>
          </div>
        )}

        <SectionLabel className="mb-3 ml-1">STUDENTS · TAP A STATUS TO CHANGE IT</SectionLabel>

        {shown.length === 0 ? (
          <EmptyState icon={Users} text={students.length > 0 ? 'No students match.' : 'No students enrolled in this subject.'} />
        ) : (
          shown.map((item) => (
            <Card key={item.id} className="p-4 mb-3 flex items-center">
              <Avatar name={item.name} size={44} />
              <div className="flex-1 min-w-0 mx-3">
                <p className="text-light-text font-bold text-[15px] truncate">{item.name}</p>
                <div className="flex items-center mt-1 min-w-0">
                  {item.devicePlatform === 'ios' && <IosBadge />}
                  {item.prn && <span className="text-light-muted text-[11px] font-medium truncate">PRN: {item.prn}</span>}
                </div>
                {item.status === 'INVALID' && item.reason ? (
                  <p className="text-warning text-[11px] font-medium mt-1 line-clamp-2">{item.reason}</p>
                ) : item.editedByFaculty ? (
                  <p className="text-light-muted text-[11px] font-medium mt-1">Edited by you</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => toggleStatus(item.id, item.status, item.name)}
                disabled={saving.has(item.id)}
                aria-label={`${item.name} is ${item.status}. Tap to change.`}
                className="flex items-center"
              >
                <StatusPill status={item.status} edited={item.editedByFaculty} />
                <ArrowLeftRight size={14} className="text-light-subtle ml-1.5" />
              </button>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
