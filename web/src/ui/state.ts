import { FPS, type Fps } from '../game/pace';
import { DANCES, playsMusic } from '@la-ofi/core';
import type { AvatarLook, Dance, Facing, FloorId, HomeId, RoomId, Thing } from '@la-ofi/core';
import type { Held } from '../game/Decor';

export type Panel = 'map' | 'friends' | 'desks' | 'desk' | 'music' | 'chat' | 'voice' | 'cine' | 'settings' | 'avatar' | 'bag' | 'delivery' | 'fish' | 'jobs' | 'shop' | 'stall' | 'home' | 'build' | 'friend' | 'dances' | 'task';
/** Lo que tu muñeco tiene al alcance. */
export type Target = { label: string } & (
  | { type: 'player'; id: string; /** Se lo puede invitar a bailar. */ dance?: boolean; /** Ya caminó hasta ahí. */ went?: boolean } | { type: 'duo'; facing: Facing } | { type: 'thing'; index: number; /** Un mueble de una casa. */ own?: Thing } | { type: 'seat'; index: number } | { type: 'npc'; id: string } | { type: 'enter'; home: HomeId; owner: string | null } | { type: 'ball' } | { type: 'pull'; /** Está picando. */ now: boolean } | { type: 'drop' } | { type: 'pet'; id: string; /** En vez de acariciarlo: que lo siga, o que deje de seguirlo. */ call?: 'come' | 'stay'; /** Ya caminó hasta ahí. */ went?: boolean } | { type: 'stand'; /** Escritorio libre donde está sentado. */ desk?: string }
  /** Sentado en un escritorio. desk = está libre, y se puede elegir. */
  | { type: 'work'; desk?: string }
  /** Un puesto: para elegirlo, o para ver de quién es. */
  | { type: 'desk'; desk: string });
export type BuildTab = 'buy' | 'chest' | 'walls' | 'floors';
export type LightMode = 'cycle' | 'day' | 'night';
export interface UiState {
  /** Ya estás adentro de una sala. */
  started: boolean;
  panel: Panel | null;
  /** La rueda de bailes está abierta. */
  wheel: boolean;
  /** Puesto que muestra el panel 'desk'. */
  desk: string | null;
  /** Puesto de la ciudad que muestra el panel 'stall'. */
  stall: string | null;
  /** Casa que muestra el panel 'home'. */
  home: HomeId | null;
  /** Amigo que muestra el panel 'friend'. */
  friend: string | null;
  /** Acomodando tu casa: qué parte del panel está abierta y qué mueble tienes elegido. */
  building: boolean; tab: BuildTab; held: Held | null;
  /** Piso que se está mirando. */
  floor: FloorId;
  /** Dónde está tu muñeco: decide qué se escucha. */
  place: { floor: FloorId; room: RoomId | null; /** El nombre que va en el cartel. */ name: string };
  target: Target | null;
  avatar: { name: string; look: AvatarLook };
  /** Salas donde estuviste, la última primero. */
  rooms: { code: string; name: string }[];
  /** Los bailes que elegiste para la rueda, en orden: el primero arriba, y siguen como el reloj. */
  dances: Dance[];
  music: boolean;
  sound: boolean;
  light: LightMode;
  /** Sombras, reflejos y rayos de luz. */
  fx: boolean;
  /** Tope de cuadros por segundo. */
  fps: Fps;
  /** Tamaño de la interfaz: 1 = normal. */
  size: number;
}
export const SIZES = [0.8, 0.9, 1, 1.15, 1.3];
const KEY = 'la-ofi-ui';
let saved: Partial<UiState> = {};
try { saved = JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { /* sin almacenamiento */ }

/** Cuántos bailes entran en la rueda, y con cuántos se puede armar. */
export const WHEEL = { min: 3, max: 9 };
const FIRST: Dance[] = ['dance', 'disco', 'robot', 'cumbia', 'pogo', 'twist', 'trompo', 'ola', 'bachata'];
function wheel(old?: Dance[]) { const ok = Array.isArray(old) ? [...new Set(old)].filter((d) => DANCES.some((x) => x.id === d)).slice(0, WHEEL.max) : []; return ok.length < WHEEL.min ? FIRST : ok; }

/** Estado propio de la interfaz: nunca viaja al servidor. */
class UiStore {
  state: UiState = { started: false, panel: null, wheel: false, desk: null, stall: null, home: null, friend: null, building: false, tab: 'buy', held: null, floor: 3, place: { floor: 3, room: null, name: '' }, target: null, avatar: saved.avatar ?? { name: '', look: { skin: 0, hair: 1, style: 0, outfit: 1, color: 1 } }, rooms: saved.rooms ?? [], dances: wheel(saved.dances), music: saved.music ?? true, sound: saved.sound ?? true, light: saved.light ?? 'cycle', fx: saved.fx ?? true, fps: FPS.find((f) => f === saved.fps) ?? 60, size: SIZES.includes(saved.size!) ? saved.size! : 1 };
  private listeners = new Set<() => void>();
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  set(p: Partial<UiState>) {
    this.state = { ...this.state, ...p };
    const { avatar, rooms, dances, music, sound, light, fx, fps, size } = this.state;
    try { localStorage.setItem(KEY, JSON.stringify({ avatar, rooms, dances, music, sound, light, fx, fps, size })); } catch { /* idem */ }
    for (const f of this.listeners) f();
  }
  open(panel: Panel | null) { this.set({ panel, desk: null, wheel: false }); }
  openDesk(desk: string) { this.set({ panel: 'desk', desk }); }
  openStall(stall: string) { this.set({ panel: 'stall', desk: null, stall }); }
  openHome(home: HomeId) { this.set({ panel: 'home', desk: null, home }); }
  openFriend(friend: string) { this.set({ panel: 'friend', desk: null, friend }); }
  close() { this.open(null); }
}
export const ui = new UiStore();
/** La música se escucha solo adentro de los lugares que la pasan. */
export const hearsMusic = ({ room }: Pick<UiState['place'], 'room'>) => playsMusic(room);
