import { useEffect, useState } from 'react';
import { AlertCircle, Check, ChevronRight, Leaf, RefreshCw, Sun } from 'lucide-react';
import { useSettingsStore } from '../store/settingsStore';
import { DEFAULT_CALENDAR, MONTH_NAMES, monthShort, validateCalendar, type SemesterCalendar } from '../utils/academicYear';
import {
  MIN_SESSION_SECONDS,
  MAX_SESSION_SECONDS,
  SESSION_SECONDS_OPTIONS,
  sameCalendar,
  validateCustomSessionSeconds,
  type HomeStart,
} from '../utils/settings';
import { ScreenHeader } from '../components/Layout';
import { Button, Card, Chip, SectionLabel, SegmentedControl } from '../components/ui';
import { Sheet } from '../components/Sheet';
import { ChangePasswordRow } from '../components/ChangePasswordRow';
import { ManageAccountRow } from '../components/ManageAccountRow';
import { toast } from '../components/Dialog';

type Field = keyof SemesterCalendar;

const FIELD_TITLES: Record<Field, string> = {
  oddStart: 'Odd semester starts in',
  oddEnd: 'Odd semester ends in',
  evenStart: 'Even semester starts in',
  evenEnd: 'Even semester ends in',
};

/** Password, account management, college semester months, and preferences kept in this browser. */
export default function SettingsPage() {
  const saved = useSettingsStore((s) => s.calendar);
  const confirmStart = useSettingsStore((s) => s.confirmStart);
  const homeStart = useSettingsStore((s) => s.homeStart);
  const sessionSeconds = useSettingsStore((s) => s.sessionSeconds);
  const update = useSettingsStore((s) => s.update);

  // Months are edited here and only take effect when saved
  const [draft, setDraft] = useState<SemesterCalendar>(saved);
  const [picking, setPicking] = useState<Field | null>(null);

  const isPreset = (SESSION_SECONDS_OPTIONS as readonly number[]).includes(sessionSeconds);
  const [customInput, setCustomInput] = useState(isPreset ? '' : String(sessionSeconds));
  const [customError, setCustomError] = useState<string | null>(null);

  useEffect(() => {
    if (!(SESSION_SECONDS_OPTIONS as readonly number[]).includes(sessionSeconds)) {
      setCustomInput(String(sessionSeconds));
    }
  }, [sessionSeconds]);

  const handleSaveCustom = () => {
    const { value, error } = validateCustomSessionSeconds(customInput);
    if (error || value === null) {
      setCustomError(error);
      return;
    }
    setCustomError(null);
    update({ sessionSeconds: value });
    toast(`Attendance window set to ${value}s.`);
  };

  const problem = validateCalendar(draft);
  const changed = !sameCalendar(draft, saved);
  const isStandard = sameCalendar(draft, DEFAULT_CALENDAR);

  const saveMonths = () => {
    if (problem || !changed) return;
    update({ calendar: draft });
    toast('Semester months saved. Your subjects now follow this calendar.');
  };

  const MonthRow = ({ field, label, last }: { field: Field; label: string; last?: boolean }) => (
    <button
      type="button"
      onClick={() => setPicking(field)}
      aria-label={`${label}: ${MONTH_NAMES[draft[field] - 1]}. Tap to change`}
      className={`w-full px-4 h-14 flex items-center text-left ${last ? '' : 'border-b border-light-border'}`}
    >
      <span className="text-light-text font-semibold text-[15px] flex-1">{label}</span>
      <span className="text-primary font-bold text-[15px] mr-2">{MONTH_NAMES[draft[field] - 1]}</span>
      <ChevronRight size={18} className="text-light-subtle" />
    </button>
  );

  return (
    <div>
      <ScreenHeader title="Settings" subtitle="Account, semester months and preferences" back />

      <div className="p-4">
        <SectionLabel className="mb-3 ml-1">ACCOUNT</SectionLabel>
        <Card className="overflow-hidden mb-8">
          <ChangePasswordRow divider />
          <ManageAccountRow />
        </Card>

        <SectionLabel className="mb-1 ml-1">SEMESTER MONTHS</SectionLabel>
        <p className="text-light-muted text-[13px] leading-5 ml-1 mb-3">
          Choose when your college's semesters run. This decides which semester is current. Months between the two
          semesters count as part of the next one.
        </p>

        <Card className="overflow-hidden mb-3">
          <div className="px-4 pt-3 pb-1 flex items-center text-primary">
            <Sun size={16} className="mr-2" />
            <span className="text-light-text font-extrabold text-[15px]">Odd semester</span>
          </div>
          <MonthRow field="oddStart" label="Starts" />
          <MonthRow field="oddEnd" label="Ends" last />
        </Card>

        <Card className="overflow-hidden mb-3">
          <div className="px-4 pt-3 pb-1 flex items-center text-primary">
            <Leaf size={16} className="mr-2" />
            <span className="text-light-text font-extrabold text-[15px]">Even semester</span>
          </div>
          <MonthRow field="evenStart" label="Starts" />
          <MonthRow field="evenEnd" label="Ends" last />
        </Card>

        {problem ? (
          <div className="flex items-start bg-danger-bg text-danger rounded-2xl px-4 py-3 mb-3">
            <AlertCircle size={16} className="mr-2 mt-0.5 shrink-0" />
            <p className="text-[13px] font-semibold flex-1">{problem}</p>
          </div>
        ) : (
          <p className="text-light-muted text-xs font-medium ml-1 mb-3">
            The academic year runs {monthShort(draft.oddStart)} to {monthShort(draft.evenEnd)}.
            {isStandard ? ' These are the standard months.' : ''}
          </p>
        )}

        <Button title="Save months" icon={Check} onClick={saveMonths} disabled={!!problem || !changed} className="w-full" />
        <Button
          title="Use standard months"
          variant="outline"
          icon={RefreshCw}
          onClick={() => setDraft(DEFAULT_CALENDAR)}
          disabled={isStandard}
          className="mt-3 w-full"
        />

        <SectionLabel className="mt-8 mb-3 ml-1">PREFERENCES</SectionLabel>
        <Card className="overflow-hidden mb-3">
          <div className="px-4 py-4 border-b border-light-border">
            <p className="text-light-text font-semibold text-[15px]">Attendance time</p>
            <p className="text-light-muted text-xs font-medium mt-0.5 mb-3">
              How many seconds students get to enter the code ({MIN_SESSION_SECONDS}s to {MAX_SESSION_SECONDS}s). Sessions longer than 20s also allow ending early.
            </p>

            {/* 10s, 15s, 30s presets */}
            <div className="flex gap-2 mb-3">
              {SESSION_SECONDS_OPTIONS.map((seconds) => {
                const selected = sessionSeconds === seconds;
                return (
                  <button
                    key={seconds}
                    type="button"
                    onClick={() => {
                      setCustomError(null);
                      update({ sessionSeconds: seconds });
                    }}
                    aria-pressed={selected}
                    className={`tap flex-1 h-11 rounded-xl font-bold text-sm border transition-colors ${
                      selected
                        ? 'bg-primary text-white border-primary shadow-glow'
                        : 'bg-light text-light-text border-light-border'
                    }`}
                  >
                    {seconds}s
                  </button>
                );
              })}
            </div>

            {/* Custom 10s–60s manual entry */}
            <div className="flex items-center gap-2">
              <div
                className={`flex-1 flex items-center bg-light border rounded-xl px-3.5 h-11 focus-within:border-primary ${
                  customError ? 'border-danger' : 'border-light-border'
                }`}
              >
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  value={customInput}
                  onChange={(e) => {
                    setCustomInput(e.target.value.replace(/\D/g, ''));
                    if (customError) setCustomError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSaveCustom();
                    }
                  }}
                  placeholder={`Custom (${MIN_SESSION_SECONDS}–${MAX_SESSION_SECONDS}s)`}
                  aria-label="Custom attendance time in seconds"
                  className="flex-1 min-w-0 bg-transparent outline-none text-light-text font-semibold text-sm placeholder:text-light-subtle"
                />
              </div>
              <button
                type="button"
                onClick={handleSaveCustom}
                className="tap h-11 px-4 rounded-xl bg-primary text-white text-sm font-bold shrink-0"
              >
                Set
              </button>
            </div>

            {customError ? (
              <div className="flex items-center mt-2 text-danger text-xs font-medium">
                <AlertCircle size={14} className="mr-1.5 shrink-0" />
                <span>{customError}</span>
              </div>
            ) : !isPreset ? (
              <p className="text-primary text-xs font-semibold mt-2">
                Active custom window: {sessionSeconds}s
              </p>
            ) : null}
          </div>

          <label className="px-4 py-4 flex items-center border-b border-light-border cursor-pointer">
            <span className="flex-1 mr-3">
              <span className="block text-light-text font-semibold text-[15px]">Ask before starting attendance</span>
              <span className="block text-light-muted text-xs font-medium mt-0.5">
                Show a confirmation first. Turn off to start with one tap.
              </span>
            </span>
            <Toggle checked={confirmStart} onChange={(value) => update({ confirmStart: value })} label="Ask before starting attendance" />
          </label>

          <div className="px-4 py-4">
            <p className="text-light-text font-semibold text-[15px]">Open Subjects on</p>
            <p className="text-light-muted text-xs font-medium mt-0.5 mb-3">Where the Subjects tab starts when you open it.</p>
            <SegmentedControl<HomeStart>
              options={[
                { key: 'semester', label: 'Current semester' },
                { key: 'years', label: 'Year list' },
              ]}
              value={homeStart}
              onChange={(value) => update({ homeStart: value })}
            />
          </div>
        </Card>

        <p className="text-light-subtle text-xs font-medium text-center mt-4 px-4 leading-[18px]">
          The semester months and preferences are saved in this browser only. The mobile app keeps its own.
        </p>
      </div>

      <Sheet open={picking !== null} onClose={() => setPicking(null)} title={picking ? FIELD_TITLES[picking] : ''} subtitle="Choose a month.">
        <div className="flex flex-wrap gap-2">
          {MONTH_NAMES.map((name, i) => {
            const month = i + 1;
            return (
              <Chip
                key={name}
                label={monthShort(month)}
                selected={picking !== null && draft[picking] === month}
                onClick={() => {
                  if (picking) setDraft({ ...draft, [picking]: month });
                  setPicking(null);
                }}
              />
            );
          })}
        </div>
      </Sheet>
    </div>
  );
}

/** An on/off switch, like the app's Switch. */
function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.preventDefault();
        onChange(!checked);
      }}
      className={`relative w-[52px] h-8 rounded-full transition-colors shrink-0 ${checked ? 'bg-primary' : 'bg-light-border'}`}
    >
      <span
        className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`}
      />
    </button>
  );
}
