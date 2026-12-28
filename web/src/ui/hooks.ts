import { createContext, useContext, useSyncExternalStore } from 'react';
import type { RoomState } from '@la-ofi/core';
import type { RoomStore } from '../net/store';
import { ui } from './state';

export const StoreContext = createContext<RoomStore>(null!);
export const useStore = () => useContext(StoreContext);
/** Un dato de la sala; solo redibuja cuando ese dato cambia. */
export function useFrom<T>(get: (s: RoomStore) => T): T { const s = useStore(); return useSyncExternalStore(s.subscribe, () => get(s)); }
export const useRoom = (): RoomState => useFrom((s) => s.state)!;
export const usePeople = () => useFrom((s) => s.people);
export const useUi = () => useSyncExternalStore(ui.subscribe, () => ui.state);
