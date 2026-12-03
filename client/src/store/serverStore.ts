import { create } from 'zustand';

interface ServerState {
  waking: boolean;
  setWaking: (waking: boolean) => void;
}

export const useServerStore = create<ServerState>((set) => ({
  waking: false,
  setWaking: (waking) => set({ waking }),
}));
