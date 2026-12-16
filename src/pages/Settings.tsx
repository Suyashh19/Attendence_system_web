import { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { ScreenHeader } from '../components/Layout';
import { Card, SectionLabel } from '../components/ui';
import { toast } from '../components/Dialog';
import { useSettingsStore } from '../store/settingsStore';
import {
  MIN_SESSION_SECONDS,
  MAX_SESSION_SECONDS,
  SESSION_SECONDS_OPTIONS,
  validateCustomSessionSeconds,
} from '../utils/settings';

/** Faculty attendance preferences (session timer window and confirmation toggle). */
export default function SettingsPage() {
  const sessionSeconds = useSettingsStore((s) => s.sessionSeconds);
  const confirmStart = useSettingsStore((s) => s.confirmStart);
  const update = useSettingsStore((s) => s.update);

  const isPreset = (SESSION_SECONDS_OPTIONS as readonly number[]).includes(sessionSeconds);
  const [customInput, setCustomInput] = useState(isPreset ? '' : String(sessionSeconds));
  const [customError, setCustomError] = useState<string | null>(null);

  useEffect(() => {
    if (!(SESSION_SECONDS_OPTIONS as readonly number[]).includes(sessionSeconds)) {
      setCustomInput(String(sessionSeconds));
    }
  }, [sessionSeconds]);

  const handleSelectPreset = (seconds: number) => {
    setCustomError(null);
    update({ sessionSeconds: seconds });
  };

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

  return (
    <div>
      <ScreenHeader title="Settings" subtitle="Attendance session preferences" back />

      <div className="p-4 pt-6">
        <SectionLabel className="mb-3 ml-1">ATTENDANCE PREFERENCES</SectionLabel>

        <Card className="overflow-hidden mb-6">
          <div className="p-4 border-b border-light-border">
            <p className="text-light-text font-semibold text-[15px]">Attendance code window</p>
            <p className="text-light-muted text-xs font-medium mt-0.5 mb-3">
              How long students have to enter the code ({MIN_SESSION_SECONDS}s to {MAX_SESSION_SECONDS}s). Sessions longer than 20s also allow ending early.
            </p>

            {/* Quick preset buttons: 10s, 15s, 30s */}
            <div className="flex gap-2 mb-3">
              {SESSION_SECONDS_OPTIONS.map((sec) => {
                const selected = sessionSeconds === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => handleSelectPreset(sec)}
                    aria-pressed={selected}
                    className={`tap flex-1 h-11 rounded-xl font-bold text-sm border transition-colors ${
                      selected
                        ? 'bg-primary text-white border-primary shadow-glow'
                        : 'bg-light text-light-text border-light-border'
                    }`}
                  >
                    {sec}s
                  </button>
                );
              })}
            </div>

            {/* Manual custom timer input (10s to 60s) */}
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

          <div className="p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-light-text font-semibold text-[15px]">Ask before starting attendance</p>
              <p className="text-light-muted text-xs font-medium mt-0.5">
                Show a confirmation first. Turn off to start with one tap.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={confirmStart}
              aria-label="Ask before starting attendance"
              onClick={() => update({ confirmStart: !confirmStart })}
              className={`relative w-12 h-7 rounded-full transition-colors shrink-0 ${
                confirmStart ? 'bg-primary' : 'bg-light-border'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  confirmStart ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </Card>

        <p className="text-center text-light-subtle text-xs font-medium px-4 leading-[18px]">
          Preferences are saved on this browser and apply whenever you start an attendance session.
        </p>
      </div>
    </div>
  );
}
