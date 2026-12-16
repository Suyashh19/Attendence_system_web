import { create } from 'zustand';
import { storage } from '../lib/storage';
import { DEFAULT_SETTINGS, parseSettings, type WebSettings } from '../utils/settings';

const SETTINGS_KEY = 'faculty_preferences';

interface SettingsState extends WebSettings {
  update: (patch: Partial<WebSettings>) => void;
}

const initial = parseSettings(storage.get(SETTINGS_KEY));

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...DEFAULT_SETTINGS,
  ...initial,

  update: (patch) => {
    const next: WebSettings = {
      confirmStart: patch.confirmStart ?? get().confirmStart,
      sessionSeconds: patch.sessionSeconds ?? get().sessionSeconds,
    };
    set(next);
    storage.set(SETTINGS_KEY, JSON.stringify(next));
  },
}));
