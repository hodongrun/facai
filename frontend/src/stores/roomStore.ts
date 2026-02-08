'use client';

import { create } from 'zustand';
import type { Room, ScoreTransfer, SettlementResult } from '@/types';
import { api } from '@/lib/api';

interface RoomState {
  currentRoom: Room | null;
  transfers: ScoreTransfer[];
  isLoading: boolean;
  error: string | null;

  // Actions
  createRoom: (name?: string) => Promise<Room>;
  joinRoom: (code: string) => Promise<Room>;
  joinRoomById: (id: string) => Promise<Room>;
  fetchRoom: (code: string) => Promise<void>;
  fetchRoomById: (id: string) => Promise<void>;
  leaveRoom: () => Promise<void>;
  settleRoom: () => Promise<SettlementResult>;
  transferScore: (loserId: string, winnerId: string, amount: number, note?: string) => Promise<void>;
  revokeTransfer: (transferId: string) => Promise<void>;
  fetchTransfers: () => Promise<void>;
  clearRoom: () => void;
  setError: (error: string | null) => void;
}

export const useRoomStore = create<RoomState>((set, get) => ({
  currentRoom: null,
  transfers: [],
  isLoading: false,
  error: null,

  createRoom: async (name?: string) => {
    set({ isLoading: true, error: null });
    try {
      const room = await api.createRoom(name);
      set({ currentRoom: room });
      return room;
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Unknown error';
      set({ error: message });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  joinRoom: async (code: string) => {
    set({ isLoading: true, error: null });
    try {
      const room = await api.joinRoom(code);
      set({ currentRoom: room });
      return room;
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Unknown error';
      set({ error: message });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  joinRoomById: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const room = await api.joinRoomById(id);
      set({ currentRoom: room });
      return room;
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Unknown error';
      set({ error: message });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  fetchRoom: async (code: string) => {
    set({ isLoading: true, error: null });
    try {
      const room = await api.getRoom(code);
      set({ currentRoom: room });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Unknown error';
      set({ error: message });
    } finally {
      set({ isLoading: false });
    }
  },

  fetchRoomById: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const room = await api.getRoomById(id);
      set({ currentRoom: room });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Unknown error';
      set({ error: message });
    } finally {
      set({ isLoading: false });
    }
  },

  leaveRoom: async () => {
    const { currentRoom } = get();
    if (!currentRoom) return;

    set({ isLoading: true, error: null });
    try {
      await api.leaveRoom(currentRoom.code);
      set({ currentRoom: null, transfers: [] });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Unknown error';
      set({ error: message });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  settleRoom: async () => {
    const { currentRoom } = get();
    if (!currentRoom) throw new Error('No room');

    set({ isLoading: true, error: null });
    try {
      const result = await api.settleRoom(currentRoom.code);
      set({ currentRoom: null, transfers: [] });
      return result;
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Unknown error';
      set({ error: message });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  transferScore: async (loserId: string, winnerId: string, amount: number, note?: string) => {
    const { currentRoom, fetchRoom, fetchTransfers } = get();
    if (!currentRoom) return;

    set({ isLoading: true, error: null });
    try {
      await api.transferScore(currentRoom.code, { loser_id: loserId, winner_id: winnerId, amount, note });
      await Promise.all([fetchRoom(currentRoom.code), fetchTransfers()]);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Unknown error';
      set({ error: message });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  revokeTransfer: async (transferId: string) => {
    const { currentRoom, fetchRoom, fetchTransfers } = get();
    if (!currentRoom) return;

    set({ isLoading: true, error: null });
    try {
      await api.revokeTransfer(currentRoom.code, transferId);
      await Promise.all([fetchRoom(currentRoom.code), fetchTransfers()]);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Unknown error';
      set({ error: message });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  fetchTransfers: async () => {
    const { currentRoom } = get();
    if (!currentRoom) return;

    try {
      const transfers = await api.getTransfers(currentRoom.code);
      set({ transfers });
    } catch (e: unknown) {
      console.error('Failed to fetch transfers:', e);
    }
  },

  clearRoom: () => {
    set({ currentRoom: null, transfers: [], error: null });
  },

  setError: (error: string | null) => {
    set({ error });
  },
}));
