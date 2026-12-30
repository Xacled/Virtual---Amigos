import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import type { RoomState } from '@la-ofi/core';
import type { RoomStore } from '../net/store';
import type { VoiceChat } from '../net/voice';
import { ui } from './state';

export const StoreContext = createContext<RoomStore>(null!);
export const VoiceContext = createContext<VoiceChat>(null!);
export const useVoice = () => { const voice = useContext(VoiceContext); return { voice, ...useSyncExternalStore(voice.subscribe, () => voice.state) }; };
export const useStore = () => useContext(StoreContext);
/** Un dato de la sala; solo redibuja cuando ese dato cambia. */
export function useFrom<T>(get: (s: RoomStore) => T): T { const s = useStore(); return useSyncExternalStore(s.subscribe, () => get(s)); }
export const useRoom = (): RoomState => useFrom((s) => s.state)!;
export const usePeople = () => useFrom((s) => s.people);
export function useNarrow() {
  const q = '(max-width: 760px)', [on, set] = useState(() => matchMedia(q).matches);
  useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  return on;
}
export const useUi = () => useSyncExternalStore(ui.subscribe, () => ui.state);
/** Vuelve a mirar algo que cambia solo, como dónde está cada uno. */
export function useEvery(ms: number) { const [, set] = useState(0); useEffect(() => { const t = setInterval(() => set((n) => n + 1), ms); return () => clearInterval(t); }, [ms]); }
