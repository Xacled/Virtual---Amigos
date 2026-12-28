import type { AvatarLook, FloorId, RoomId } from '@la-ofi/core';

export type Panel = 'friends' | 'desks' | 'desk' | 'music' | 'chat' | 'voice' | 'cine' | 'settings' | 'avatar';
/** Lo que tu muñeco tiene al alcance. */
export type Target = { label: string } & (
  | { type: 'player'; id: string } | { type: 'thing'; index: number } | { type: 'seat'; index: number } | { type: 'npc'; id: string } | { type: 'ball' } | { type: 'pet'; id: string } | { type: 'stand'; /** Escritorio libre donde está sentado. */ desk?: string }
  /** Un puesto: para elegirlo, o para ver de quién es. */
  | { type: 'desk'; desk: string });
export type LightMode = 'cycle' | 'day' | 'night';
export interface UiState {
  /** Ya estás adentro de una sala. */
  started: boolean;
  panel: Panel | null;
  /** Puesto que muestra el panel 'desk'. */
  desk: string | null;
  /** Piso que se está mirando. */
  floor: FloorId;
  /** Dónde está tu muñeco: decide qué se escucha y qué tan fuerte. */
  place: { floor: FloorId; room: RoomId | null };
  target: Target | null;
  avatar: { name: string; look: AvatarLook };
  /** Salas donde estuviste, la última primero. */
  rooms: { code: string; name: string }[];
  /** Último mensaje del chat que viste. */
  read: number;
  music: boolean;
  sound: boolean;
  /** Panel de arriba a la izquierda reducido a botones chicos. */
  hudMin: boolean;
  light: LightMode;
}
const KEY = 'la-ofi-ui';
let saved: Partial<UiState> = {};
try { saved = JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { /* sin almacenamiento */ }

/** Estado propio de la interfaz: nunca viaja al servidor. */
class UiStore {
  state: UiState = { started: false, panel: null, desk: null, floor: 1, place: { floor: 1, room: null }, target: null, read: 0, avatar: saved.avatar ?? { name: '', look: { skin: 0, hair: 1, style: 0, outfit: 1, color: 1 } }, rooms: saved.rooms ?? [], music: saved.music ?? true, sound: saved.sound ?? true, hudMin: saved.hudMin ?? false, light: saved.light ?? 'cycle' };
  private listeners = new Set<() => void>();
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  set(p: Partial<UiState>) {
    this.state = { ...this.state, ...p };
    const { avatar, rooms, music, sound, hudMin, light } = this.state;
    try { localStorage.setItem(KEY, JSON.stringify({ avatar, rooms, music, sound, hudMin, light })); } catch { /* idem */ }
    for (const f of this.listeners) f();
  }
  open(panel: Panel | null) { this.set({ panel, desk: null }); }
  openDesk(desk: string) { this.set({ panel: 'desk', desk }); }
  close() { this.open(null); }
}
export const ui = new UiStore();
/** Volumen de la música según dónde estás, de 0 a 1. */
export function loudness({ floor, room }: UiState['place']) { return room === 'cine' ? 0 : floor === 2 || room === 'disco' ? 1 : room === 'libros' ? 0.08 : room === 'resto' ? 0.18 : 0.27; }
