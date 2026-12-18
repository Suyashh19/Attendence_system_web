import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Calendar, Check, CheckCheck, CloudOff, RefreshCw, X } from 'lucide-react';
import { approveAllLeaves, getPendingLeaves, reviewLeave } from '../lib/leaves';
import { getErrorMessage } from '../lib/api';
import type { LeaveRequest } from '../types';
import { formatLeaveRange, leaveDays } from '../utils/leaveForm';
import { ScreenHeader } from '../components/Layout';
import { Avatar, Button, Card, EmptyState } from '../components/ui';
import { ListSkeleton } from '../components/Skeleton';
import { LeaveRejectSheet } from '../components/LeaveRejectSheet';
import { confirmDialog, toast } from '../components/Dialog';

const PENDING_KEY = ['pending-leaves'];

/** Every waiting leave request across all the faculty's subjects, in one place. */
export default function LeaveRequestsPage() {
  const queryClient = useQueryClient();
  const [rejecting, setRejecting] = useState<LeaveRequest | null>(null);

  const leaves = useQuery({ queryKey: PENDING_KEY, queryFn: getPendingLeaves });
  const list = leaves.data ?? [];

  const refreshAfterLeave = (subjectIds: number[]) => {
    queryClient.invalidateQueries({ queryKey: PENDING_KEY });
    for (const id of subjectIds) {
      queryClient.invalidateQueries({ queryKey: ['subject-leaves', id] });
      queryClient.invalidateQueries({ queryKey: ['subject-analytics', id] });
    }
    queryClient.invalidateQueries({ queryKey: ['session-details'] });
  };

  // The request leaves the list at once; it comes back if the server refuses
  const { mutate: review } = useMutation({
    mutationKey: ['review-leave'],
    mutationFn: ({ leave, status, note }: { leave: LeaveRequest; status: 'APPROVED' | 'REJECTED'; note?: string }) =>
      reviewLeave(leave.id, status, note),
    onMutate: async ({ leave }) => {
      await queryClient.cancelQueries({ queryKey: PENDING_KEY });
      const previous = queryClient.getQueryData<LeaveRequest[]>(PENDING_KEY);
      queryClient.setQueryData<LeaveRequest[]>(PENDING_KEY, (old) => old?.filter((l) => l.id !== leave.id));
      return { previous };
    },
    onError: (err, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(PENDING_KEY, context.previous);
      toast(getErrorMessage(err, 'Could not update. Please try again.'), 'error');
    },
    onSettled: (_data, _err, { leave }) => {
      // Refetch once the last pending change has landed, so an older answer cannot undo a newer tap
      if (queryClient.isMutating({ mutationKey: ['review-leave'] }) <= 1) refreshAfterLeave([leave.subjectId]);
    },
  });

  const { mutate: approveAll, isPending: isApprovingAll } = useMutation({
    mutationFn: async () => {
      const subjectIds = [...new Set(list.map((l) => l.subjectId))];
      const results = await Promise.all(subjectIds.map((id) => approveAllLeaves(id)));
      return {
        subjectIds,
        approved: results.reduce((sum, r) => sum + r.approved, 0),
        excused: results.reduce((sum, r) => sum + r.excused, 0),
      };
    },
    onSuccess: ({ subjectIds, approved, excused }) => {
      refreshAfterLeave(subjectIds);
      toast(
        `${approved} ${approved === 1 ? 'request was' : 'requests were'} approved.` +
          (excused > 0 ? ` ${excused} missed ${excused === 1 ? 'class was' : 'classes were'} excused.` : '')
      );
    },
    onError: (err) => {
      refreshAfterLeave([...new Set(list.map((l) => l.subjectId))]);
      toast(getErrorMessage(err, 'Could not approve. Please try again.'), 'error');
    },
  });

  const confirmApproveAll = async () => {
    const ok = await confirmDialog({
      title: 'Approve all leave requests',
      message: `Approve all ${list.length} waiting requests? Each student's missed classes in those days will be excused.`,
      confirmLabel: 'Approve all',
    });
    if (ok) approveAll();
  };

  return (
    <div>
      <ScreenHeader
        title="Leave requests"
        subtitle={list.length > 0 ? `${list.length} waiting across your subjects` : 'Across all your subjects'}
        back
        right={
          <button
            type="button"
            onClick={() => void leaves.refetch()}
            aria-label="Refresh leave requests"
            className="tap ml-2 w-10 h-10 bg-white/10 border border-white/15 rounded-full flex items-center justify-center text-white shrink-0"
          >
            <RefreshCw size={17} className={leaves.isFetching ? 'animate-spin' : ''} />
          </button>
        }
      >
        {list.length > 1 && (
          <Button
            title={`Approve all (${list.length})`}
            icon={CheckCheck}
            onClick={confirmApproveAll}
            loading={isApprovingAll}
            variant="secondary"
            className="mt-4 w-full"
          />
        )}
      </ScreenHeader>

      <div className="p-4">
        {leaves.isLoading ? (
          <ListSkeleton count={3} className="pt-2" />
        ) : list.length === 0 ? (
          <EmptyState
            icon={leaves.isError ? CloudOff : CheckCheck}
            tone={leaves.isError ? 'danger' : 'primary'}
            title={leaves.isError ? 'Could not load requests' : 'All caught up'}
            text={
              leaves.isError
                ? 'Check your connection and try again.'
                : 'No leave requests are waiting. When a student applies, it appears here.'
            }
            action={leaves.isError ? <Button title="Try Again" onClick={() => leaves.refetch()} /> : undefined}
          />
        ) : (
          list.map((leave) => {
            const days = leaveDays(leave.fromDate, leave.toDate);
            return (
              <Card key={leave.id} className="mb-3 p-4">
                <div className="flex items-center">
                  <Avatar name={leave.student?.name} size={46} />
                  <div className="flex-1 min-w-0 mx-3">
                    <p className="text-light-text font-bold text-[15px] truncate">{leave.student?.name || 'Unnamed student'}</p>
                    <p className="text-light-muted text-xs font-medium mt-0.5 truncate">
                      {leave.student?.prn ? `PRN ${leave.student.prn}` : 'No PRN yet'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center mt-3">
                  <BookOpen size={15} className="text-primary mr-1.5 shrink-0" />
                  <p className="text-light-text text-sm font-semibold truncate">
                    {leave.subject?.name ?? 'Subject'}
                    <span className="text-light-muted font-medium"> · {leave.subject?.type === 'practical' ? 'Practical' : 'Theory'}</span>
                  </p>
                </div>
                <div className="flex items-center mt-1.5">
                  <Calendar size={15} className="text-primary mr-1.5 shrink-0" />
                  <p className="text-light-text text-sm font-semibold">
                    {formatLeaveRange(leave.fromDate, leave.toDate)}
                    <span className="text-light-muted font-medium">
                      {' '}
                      · {days} {days === 1 ? 'day' : 'days'}
                    </span>
                  </p>
                </div>
                <p className="text-light-muted text-sm font-medium mt-2 break-words">{leave.reason}</p>

                <div className="flex gap-3 mt-4">
                  <Button title="Reject" variant="dangerSoft" size="sm" icon={X} onClick={() => setRejecting(leave)} className="flex-1" />
                  <Button title="Approve" size="sm" icon={Check} onClick={() => review({ leave, status: 'APPROVED' })} className="flex-1" />
                </div>
              </Card>
            );
          })
        )}
      </div>

      <LeaveRejectSheet
        open={rejecting !== null}
        studentName={rejecting?.student?.name || 'The student'}
        onClose={() => setRejecting(null)}
        onConfirm={(note) => {
          if (rejecting) review({ leave: rejecting, status: 'REJECTED', note: note || undefined });
          setRejecting(null);
        }}
      />
    </div>
  );
}
