import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Info,
  LogOut,
  PhoneCall,
  Play,
  Timer,
  User,
} from 'lucide-react';
import { Card } from '../ui';

interface ClassroomSimulationCardProps {
  /** Auto-plays while the simulation slide is visible. */
  active: boolean;
  reduceMotion: boolean;
}

type SeatOutcome = 'present' | 'left_app' | 'on_call';
type SeatLiveStatus = 'pending' | 'present' | 'left_app' | 'on_call';

interface StudentConfig {
  id: number;
  name: string;
  outcome: SeatOutcome;
}

const STUDENTS: StudentConfig[] = [
  { id: 0, name: 'Aarav', outcome: 'present' },
  { id: 1, name: 'Priya', outcome: 'present' },
  { id: 2, name: 'Kabir', outcome: 'present' },
  { id: 3, name: 'Neha', outcome: 'present' },
  { id: 4, name: 'Rohan', outcome: 'present' },

  { id: 5, name: 'Diya', outcome: 'present' },
  { id: 6, name: 'Aman', outcome: 'left_app' },
  { id: 7, name: 'Vikram', outcome: 'present' },
  { id: 8, name: 'Ananya', outcome: 'present' },
  { id: 9, name: 'Omkar', outcome: 'present' },

  { id: 10, name: 'Meera', outcome: 'present' },
  { id: 11, name: 'Arjun', outcome: 'present' },
  { id: 12, name: 'Isha', outcome: 'present' },
  { id: 13, name: 'Sneha', outcome: 'on_call' },
  { id: 14, name: 'Karan', outcome: 'present' },

  { id: 15, name: 'Pooja', outcome: 'present' },
  { id: 16, name: 'Dev', outcome: 'present' },
  { id: 17, name: 'Tanvi', outcome: 'present' },
  { id: 18, name: 'Nikhil', outcome: 'present' },
  { id: 19, name: 'Riya', outcome: 'present' },
];

const SESSION_SECONDS = 12;
const START_DELAY_MS = 1100;
const COUNTDOWN_DURATION_MS = 10500;
const LOOP_PAUSE_MS = 3200;
const CODE_DIGITS = ['4', '8', '2', '9'];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function HumanFacultyIllustration({ active }: { active: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center">
      <div className="w-12 h-12 rounded-2xl bg-light-primaryBg flex items-center justify-center mb-1">
        <svg width={38} height={38} viewBox="0 0 40 40" aria-hidden>
          <circle cx={18} cy={11} r={5.5} fill="#17132B" />
          <path d="M 8 30 C 8 21, 28 21, 28 30 Z" fill="#5232D5" />
          <rect x={5} y={30} width={26} height={6} rx={2.5} fill="#17132B" opacity={0.18} />
          <rect x={26} y={17} width={7} height={11} rx={2} fill="#17132B" />
          <rect x={27.3} y={18.8} width={4.4} height={7.4} rx={1} fill={active ? '#7556EA' : '#FFFFFF'} />
          {active && <circle cx={29.5} cy={22.5} r={6} stroke="#5232D5" strokeWidth={1.3} fill="none" opacity={0.75} />}
        </svg>
      </div>
      <span className="text-light-text text-[11px] font-extrabold">Faculty</span>
      <span className="text-light-muted text-[11px] font-semibold">{active ? 'Live' : 'Ready'}</span>
    </div>
  );
}

/** 20-student live classroom demo looping automatically on Slide 2. */
export function ClassroomSimulationCard({ active, reduceMotion }: ClassroomSimulationCardProps) {
  const [runId, setRunId] = useState(0);
  const [phase, setPhase] = useState<'ready' | 'live' | 'saved'>('ready');
  const [secondsLeft, setSecondsLeft] = useState(SESSION_SECONDS);
  const [statuses, setStatuses] = useState<SeatLiveStatus[]>(() => STUDENTS.map(() => 'pending'));
  const [caption, setCaption] = useState('Faculty taps Start to open a 10–15s class check-in.');

  useEffect(() => {
    if (!active) return;

    const timers: ReturnType<typeof setTimeout>[] = [];

    setPhase('ready');
    setSecondsLeft(SESSION_SECONDS);
    setStatuses(STUDENTS.map(() => 'pending'));
    setCaption('Faculty taps Start to open a 10–15s class check-in.');

    const honestStudents = shuffleArray(STUDENTS.filter((s) => s.outcome === 'present'));
    const flaggedStudents = STUDENTS.filter((s) => s.outcome !== 'present');

    timers.push(
      setTimeout(() => {
        setPhase('live');
        setCaption('Code 4829 appears on screen. Students check in randomly.');
      }, START_DELAY_MS)
    );

    for (let s = 1; s <= SESSION_SECONDS; s++) {
      const at = START_DELAY_MS + Math.round((s / SESSION_SECONDS) * COUNTDOWN_DURATION_MS);
      timers.push(
        setTimeout(() => {
          setSecondsLeft(SESSION_SECONDS - s);
        }, at)
      );
    }

    honestStudents.forEach((student, orderIndex) => {
      const jitter = Math.floor(Math.random() * 260) - 130;
      const delayMs = Math.max(
        500,
        Math.min(
          COUNTDOWN_DURATION_MS - 450,
          700 + Math.round((orderIndex / (honestStudents.length - 1)) * 8700) + jitter
        )
      );
      timers.push(
        setTimeout(() => {
          setStatuses((prev) => {
            const next = [...prev];
            next[student.id] = 'present';
            return next;
          });
        }, START_DELAY_MS + delayMs)
      );
    });

    flaggedStudents.forEach((student, idx) => {
      const delayMs = idx === 0 ? 4300 : 7500;
      timers.push(
        setTimeout(() => {
          setStatuses((prev) => {
            const next = [...prev];
            next[student.id] = student.outcome;
            return next;
          });
          setCaption(
            student.outcome === 'left_app'
              ? `${student.name} left the app, so he was flagged automatically.`
              : `${student.name} started a phone call, so she was flagged automatically.`
          );
        }, START_DELAY_MS + delayMs)
      );
    });

    const endAt = START_DELAY_MS + COUNTDOWN_DURATION_MS + 150;
    timers.push(
      setTimeout(() => {
        setPhase('saved');
        setSecondsLeft(0);
        setCaption('Attendance saved — 18 present · 2 flagged · 0 absent.');
      }, endAt)
    );

    timers.push(
      setTimeout(() => {
        setRunId((n) => n + 1);
      }, endAt + LOOP_PAUSE_MS)
    );

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [active, runId]);

  const presentCount = statuses.filter((s) => s === 'present').length;
  const flaggedCount = statuses.filter((s) => s === 'left_app' || s === 'on_call').length;
  const pendingCount = statuses.filter((s) => s === 'pending').length;
  const progressPct = phase === 'ready' ? '100%' : phase === 'saved' ? '0%' : `${Math.round((secondsLeft / SESSION_SECONDS) * 100)}%`;

  const rows = [0, 1, 2, 3];
  const isFlaggedCaption = caption.includes('flagged');

  return (
    <Card className="p-4 rounded-[22px]" style={{ boxShadow: '0 3px 10px rgba(23, 19, 43, 0.035)' }}>
      {/* Clean Simulation Header */}
      <div className="flex items-center mb-3">
        <span
          className={`w-2.5 h-2.5 rounded-full mr-2 ${
            phase === 'saved' ? 'bg-success' : flaggedCount > 0 ? 'bg-danger' : 'bg-primary'
          }`}
        />
        <span className="text-light-text text-xs font-extrabold truncate">20-Student Live Demo</span>
      </div>

      {/* Top Classroom Front: Human Faculty + Dark Glowing Live Code Board */}
      <div className="flex items-stretch mb-3">
        <div className="bg-light rounded-2xl border border-light-border px-2.5 py-2.5 mr-2.5 flex justify-center items-center w-[76px] shrink-0">
          <HumanFacultyIllustration active={phase === 'live'} />
        </div>

        <div
          className="flex-1 min-w-0 rounded-2xl p-3 flex flex-col justify-between bg-navy"
          style={{
            border: '1px solid rgba(117, 86, 234, 0.45)',
            boxShadow: '0 5px 12px rgba(109, 59, 245, 0.25)',
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-white/90 text-[11.5px] font-bold truncate mr-2">CS301 · OS</span>
            <span
              className={`px-2 py-0.5 rounded-full flex items-center text-white text-[11px] font-extrabold shrink-0 ${
                phase === 'ready' ? 'bg-primary' : 'bg-white/15'
              }`}
            >
              {phase === 'ready' ? <Play size={11} className="mr-1" fill="currentColor" /> : <Timer size={11} className="mr-1" />}
              {phase === 'ready' ? 'Start' : `${secondsLeft}s`}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/75 text-[11px] font-bold tracking-widest mb-1">LIVE CODE</p>
              {phase === 'ready' ? (
                <div className="h-8 flex items-center">
                  <span className="text-white/85 text-[12.5px] font-bold">Tap Start...</span>
                </div>
              ) : (
                <div className="flex items-center animate-fade-in">
                  {CODE_DIGITS.map((digit, i) => (
                    <span
                      key={i}
                      className="w-7 h-8 rounded-lg flex items-center justify-center mr-1 text-white text-[17px] font-extrabold"
                      style={{
                        backgroundColor: 'rgba(255,255,255,0.14)',
                        border: '1px solid rgba(117, 86, 234, 0.55)',
                      }}
                    >
                      {digit}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="text-right">
              <p className="text-white text-base font-extrabold leading-tight">{presentCount}/20</p>
              <p className="text-white/80 text-[11px] font-bold">{flaggedCount} flagged</p>
            </div>
          </div>

          <div className="h-1.5 rounded-full overflow-hidden mt-2.5 bg-white/15">
            <div
              className={`h-full rounded-full transition-all duration-700 ease-linear ${
                phase === 'saved' ? 'bg-success' : 'bg-[#8E75FF]'
              }`}
              style={{ width: progressPct }}
            />
          </div>
        </div>
      </div>

      {/* Fixed-height 20-Student Classroom Grid / End Saved Summary */}
      <div className="h-[256px] flex flex-col justify-between">
        {phase !== 'saved' ? (
          <div className="flex-1 flex flex-col justify-between">
            {rows.map((rowIdx) => (
              <div key={rowIdx} className="flex gap-1.5">
                {STUDENTS.slice(rowIdx * 5, rowIdx * 5 + 5).map((student) => {
                  const status = statuses[student.id];
                  const isPresent = status === 'present';
                  const isFlagged = status === 'left_app' || status === 'on_call';
                  return (
                    <div
                      key={student.id}
                      className={`flex-1 min-w-0 h-[58px] rounded-[14px] flex flex-col items-center justify-center px-0.5 overflow-hidden transition-all ${
                        isPresent
                          ? 'bg-success-bg border-[1.4px] border-success'
                          : isFlagged
                            ? `bg-danger-bg border-[1.4px] border-danger ${reduceMotion ? '' : 'animate-tile-shake'}`
                            : 'bg-light-card border border-light-border'
                      }`}
                    >
                      {status === 'pending' && (
                        <>
                          <User size={16} className="text-light-muted" />
                          <span className="text-[11px] font-bold text-light-text mt-1 truncate max-w-full">{student.name}</span>
                        </>
                      )}
                      {isPresent && (
                        <>
                          <CheckCircle2 size={17} className="text-success" />
                          <span className="text-[11px] font-bold text-success mt-0.5 truncate max-w-full">{student.name}</span>
                        </>
                      )}
                      {isFlagged && (
                        <>
                          {status === 'left_app' ? (
                            <LogOut size={15} className="text-danger" />
                          ) : (
                            <PhoneCall size={15} className="text-danger" />
                          )}
                          <span className="text-[11px] font-extrabold text-danger mt-0.5 truncate max-w-full">
                            {status === 'left_app' ? 'Left app' : 'On call'}
                          </span>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        ) : (
          <div className="flex-1 bg-light rounded-2xl border border-light-border p-5 flex flex-col items-center justify-center animate-fade-in">
            <div className="w-14 h-14 rounded-full bg-success-bg flex items-center justify-center mb-3">
              <CheckCircle2 size={34} className="text-success" />
            </div>
            <p className="text-light-text text-lg font-extrabold mb-1">Attendance saved</p>
            <p className="text-light-muted text-[13px] font-bold text-center mb-4">
              18 present · 2 flagged · 0 absent
            </p>
            <span className="bg-light-primaryBg text-primary px-4 py-2 rounded-full flex items-center text-xs font-extrabold">
              <Download size={15} className="mr-1.5" />
              Ready for Excel (.xlsx) export
            </span>
          </div>
        )}
      </div>

      {/* Dynamic Event Caption */}
      <div
        className={`rounded-xl px-3.5 py-2.5 mt-3 flex items-center ${
          phase === 'saved'
            ? 'bg-success-bg text-success'
            : isFlaggedCaption
              ? 'bg-danger-bg text-danger'
              : 'bg-light-primaryBg text-primary'
        }`}
      >
        {phase === 'saved' ? (
          <CheckCircle2 size={16} className="mr-2 shrink-0" />
        ) : isFlaggedCaption ? (
          <AlertCircle size={16} className="mr-2 shrink-0" />
        ) : (
          <Info size={16} className="mr-2 shrink-0" />
        )}
        <p className="text-xs font-bold leading-[17px] flex-1">{caption}</p>
      </div>

      {/* Live Legend */}
      <div className="flex items-center justify-around mt-3 pt-2.5 border-t border-light-border">
        <span className="flex items-center text-light-text text-[11.5px] font-bold">
          <span className="w-2.5 h-2.5 rounded-full bg-success mr-1.5" />
          Present ({presentCount})
        </span>
        <span className="flex items-center text-light-text text-[11.5px] font-bold">
          <span className="w-2.5 h-2.5 rounded-full bg-danger mr-1.5" />
          Flagged ({flaggedCount})
        </span>
        <span className="flex items-center text-light-muted text-[11.5px] font-bold">
          <span className="w-2.5 h-2.5 rounded-full bg-light-subtle mr-1.5" />
          Pending ({pendingCount})
        </span>
      </div>
    </Card>
  );
}
