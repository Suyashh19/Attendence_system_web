import { create } from 'zustand';
import { storage } from '../lib/storage';

export const PRE_LOGIN_INTRO_KEY = 'pre_login_intro_seen_v1';

export type PreferredRole = 'faculty' | 'student';

interface PreLoginState {
  hasSeenIntro: boolean;
  markIntroSeen: () => void;
}

export const usePreLoginStore = create<PreLoginState>((set) => ({
  hasSeenIntro: storage.get(PRE_LOGIN_INTRO_KEY) === 'true',

  markIntroSeen: () => {
    storage.set(PRE_LOGIN_INTRO_KEY, 'true');
    set({ hasSeenIntro: true });
  },
}));
