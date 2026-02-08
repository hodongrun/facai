'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/types';
import { api } from '@/lib/api';
import { getDeviceId } from '@/lib/deviceId';

interface UserState {
  user: User | null;
  isLoading: boolean;
  isInitialized: boolean;
  needsNickname: boolean;

  // Actions
  initialize: () => Promise<void>;
  updateNickname: (nickname: string) => Promise<void>;
  logout: () => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      user: null,
      isLoading: false,
      isInitialized: false,
      needsNickname: false,

      initialize: async () => {
        if (get().isInitialized) return;

        set({ isLoading: true });
        try {
          const deviceId = getDeviceId();
          const response = await api.register(deviceId);
          const needsNickname = response.user.nickname === '玩家' || !response.user.nickname;
          set({
            user: response.user,
            needsNickname,
            isInitialized: true,
          });
        } catch (error) {
          console.error('Failed to initialize user:', error);
        } finally {
          set({ isLoading: false });
        }
      },

      updateNickname: async (nickname: string) => {
        try {
          const user = await api.updateProfile({ nickname });
          set({ user, needsNickname: false });
        } catch (error) {
          console.error('Failed to update nickname:', error);
          throw error;
        }
      },

      logout: () => {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('sumscore_token');
        }
        set({ user: null, isInitialized: false, needsNickname: false });
      },
    }),
    {
      name: 'sumscore-user',
      partialize: (state) => ({}), // Don't persist anything, always fetch fresh
    }
  )
);
