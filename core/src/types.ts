/** Contrato compartido entre servidor e interfaz. Sin dependencias gráficas. */
export type DepartmentId = 'direccion' | 'sistemas' | 'laboratorio' | 'biblioteca' | 'administracion' | 'taller';
/** Salas compartidas del segundo piso. */
export type CommonRoomId = 'reuniones' | 'fiestas' | 'comedor' | 'terraza';
export type RoomId = DepartmentId | CommonRoomId;

export type Facing = 'up' | 'down' | 'left' | 'right';
export interface Tile { x: number; y: number }

export type TrackId = 'cumbia' | 'regueton' | 'synth' | 'lofi';
export interface Song { id: string; title: string; broken?: boolean }
export interface Lounge {
  track: TrackId | null;
  /** Tema de YouTube que suena; startedAt es la hora del servidor, para que todos vean lo mismo. */
  video: { id: string; startedAt: number } | null;
}
/** Un puesto ocupado. owner es una huella pública de la persona, nunca su clave. */
export interface DeskClaim { desk: string; owner: string; name: string; title: string }
export interface ChatLine { id: number; name: string; text: string; at: number }

/** Todo lo que comparten los que están en una sala, salvo dónde está cada uno. */
export interface RoomState {
  code: string;
  name: string;
  desks: DeskClaim[];
  lounge: Lounge;
  playlist: Song[];
  chat: ChatLine[];
}

export type Emote = 'dance' | 'wave' | 'sip';
/** Cada número es una opción del creador de personajes. */
export interface AvatarLook { skin: number; hair: number; style: number; outfit: number; color: number }
export interface Player {
  id: string; name: string; look: AvatarLook;
  /** Huella pública: relaciona a la persona con su puesto. */
  owner: string;
  /** Posición de los pies, en tiles. */
  x: number; y: number;
  facing: Facing; moving: boolean;
  /** Asiento que ocupa (índice de SEATS), o null si está de pie. */
  seat: number | null;
  emote: Emote | null; bubble: string | null;
}

export type PlayerMessage =
  /** token es la clave secreta de este navegador: da derecho sobre el puesto propio. */
  | { type: 'player.join'; name: string; look: AvatarLook; token: string; x?: number; y?: number }
  | { type: 'player.move'; x: number; y: number; facing: Facing; moving: boolean }
  | { type: 'player.sit'; seat: number }
  | { type: 'player.emote'; emote: Emote | null }
  | { type: 'player.say'; text: string };
export type RoomCommand =
  | { type: 'room.rename'; name: string }
  | { type: 'desk.claim'; desk: string; title: string }
  | { type: 'desk.leave' }
  | { type: 'playlist.add'; url: string }
  | { type: 'playlist.remove'; id: string }
  | { type: 'music.set'; track: TrackId | null }
  | { type: 'music.video'; id: string }
  /** Con el inicio del tema que terminó: si varios avisan a la vez, solo cuenta el primero. */
  | { type: 'music.next'; id: string; startedAt: number }
  | { type: 'music.failed'; id: string };
export type ClientMessage = PlayerMessage | RoomCommand;

export type ServerMessage =
  /** now: hora del servidor, para corregir relojes distintos. */
  | { type: 'hello'; you: string; now: number; state: RoomState; players: Player[] }
  | { type: 'state'; state: RoomState }
  | { type: 'players'; players: Player[] }
  | { type: 'joined'; owner: string }
  | { type: 'rejected'; reason: string };
