export const MIN_SESSION_SECONDS = 10;
export const MAX_SESSION_SECONDS = 60;
export const SESSION_SECONDS_OPTIONS = [10, 15, 30] as const;

export interface WebSettings {
  /** Ask "Start attendance?" before opening a session */
  confirmStart: boolean;
  /** Seconds the attendance window stays open when starting a session (10s to 60s) */
  sessionSeconds: number;
}

export const DEFAULT_SETTINGS: WebSettings = {
  confirmStart: true,
  sessionSeconds: 15,
};

export function isSessionSeconds(value: unknown): value is number {
  return (
    Number.isInteger(value) &&
    (value as number) >= MIN_SESSION_SECONDS &&
    (value as number) <= MAX_SESSION_SECONDS
  );
}

/** Parses saved preferences from storage safely, falling back on defaults. */
export function parseSettings(raw: string | null | undefined): WebSettings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return DEFAULT_SETTINGS;
    return {
      confirmStart:
        typeof data.confirmStart === 'boolean' ? data.confirmStart : DEFAULT_SETTINGS.confirmStart,
      sessionSeconds: isSessionSeconds(data.sessionSeconds)
        ? data.sessionSeconds
        : DEFAULT_SETTINGS.sessionSeconds,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Validates a manual seconds string against the allowed 10s–60s window. */
export function validateCustomSessionSeconds(raw: string): { value: number | null; error: string | null } {
  const trimmed = raw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return {
      value: null,
      error: `Enter a whole number between ${MIN_SESSION_SECONDS} and ${MAX_SESSION_SECONDS} seconds.`,
    };
  }
  const parsed = Number(trimmed);
  if (!isSessionSeconds(parsed)) {
    return {
      value: null,
      error: `Attendance time must be between ${MIN_SESSION_SECONDS} and ${MAX_SESSION_SECONDS} seconds (1 minute).`,
    };
  }
  return { value: parsed, error: null };
}
