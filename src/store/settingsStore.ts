import { create } from 'zustand';
import { storage } from '../lib/storage';
import { setSemesterCalendar } from '../utils/academicYear';
import { DEFAULT_SETTINGS, parseSettings, type AppSettings } from '../utils/settings';

// Settings belong to this browser, not the account, so they survive signing out
const SETTINGS_KEY = 'app_settings';

// Read before the first render, so every screen already knows the right semester
const initial = parseSettings(storage.get(SETTINGS_KEY));
setSemesterCalendar(initial.calendar);

interface SettingsStore extends AppSettings {
  update: (patch: Partial<AppSettings>) => void;
}

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  ...initial,

  update: (patch) => {
    const { calendar, confirmStart, homeStart, sessionSeconds } = get();
    const next: AppSettings = { calendar, confirmStart, homeStart, sessionSeconds, ...patch };
    // The calendar is read by plain functions all over the app, so it is switched before anything redraws
    setSemesterCalendar(next.calendar);
    set(next);
    storage.set(SETTINGS_KEY, JSON.stringify(next));
  },
}));

export { DEFAULT_SETTINGS };
