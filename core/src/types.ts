import type { BallState } from './ball';
import type { Turn } from './muebles';

/** Contrato compartido entre servidor e interfaz. Sin dependencias gráficas. */
export type DepartmentId = 'direccion' | 'sistemas' | 'laboratorio' | 'biblioteca' | 'administracion' | 'taller';
/** Salas compartidas del segundo piso. */
export type CommonRoomId = 'reuniones' | 'fiestas' | 'comedor' | 'terraza';
/** Locales de la ciudad. */
export type CityRoomId = 'resto' | 'libros' | 'cine' | 'disco';
export type RoomId = DepartmentId | CommonRoomId | CityRoomId;
/** Las casas del barrio que se pueden comprar. */
export type HomeId = 'kCasaa' | 'kCasae' | 'kCasab' | 'kCasah' | 'kCasat' | 'kCasas';

export type Facing = 'up' | 'down' | 'left' | 'right';
export interface Tile { x: number; y: number }

export interface Song { id: string; title: string; broken?: boolean; /** Quién lo guardó. */ by?: string; /** El ritmo, que averigua el servidor: tiempos por minuto y en qué segundo cae uno (0 si no se sabe). */ beat?: { bpm: number; at: number } }
/** Un pedido de la cola. owner es la huella de quien lo pidió. */
export interface Request { id: string; owner: string; name: string }
export interface Lounge {
  /** Tema de YouTube que suena; startedAt es la hora del servidor, para que todos vean lo mismo. */
  video: { id: string; startedAt: number } | null;
  /** Quién pidió el que suena. null = salió solo, de los guardados. */
  by: Pick<Request, 'owner' | 'name'> | null;
  /** Lo que viene, ya en orden. */
  queue: Request[];
  /** Huellas de quienes votaron saltar el que suena, y cuántos votos hacen falta. Con 1, se salta sin votar. */
  votes: string[]; need: number;
}
/** Un puesto ocupado. owner es una huella pública de la persona, nunca su clave. */
export interface DeskClaim { desk: string; owner: string; name: string; title: string }
/** La casa de alguien que está en la sala. Varias personas pueden tener la misma: por dentro, cada una es aparte. locked = cerrada con llave: solo entra su dueño. */
export interface HomeClaim {
  home: HomeId; owner: string; name: string; locked: boolean;
  /** Sus muebles, los puestos y los del baúl. Sin esto, está como vino. */
  items?: Placed[];
  /** Pared y piso de cada planta; null = los de la casa. */
  walls?: (string | null)[]; floors?: (string | null)[];
  /** Terminaciones que ya pagó. */
  have?: string[];
}
/** La casa de una persona, la misma en todas las salas. paid = lo que gastó en ella: vuelve al venderla. */
export type House = Omit<HomeClaim, 'owner' | 'name'> & { paid: number };
/** Dónde está un mueble: en qué planta, su esquina del fondo contada desde la de la casa, y hacia dónde mira. */
export interface Spot { level: 1 | 2; x: number; y: number; turn: Turn }
/** Un mueble de una casa. Sin at, está en el baúl. free = vino con la casa: no se puede vender. */
export interface Placed { id: number; kind: string; free?: true; at?: Spot }
export interface ChatLine { id: number; name: string; text: string; at: number }

/** Todo lo que comparten los que están en una sala, salvo dónde está cada uno. */
/** Una sala de la lista que ve cualquiera al entrar al juego. */
export interface OpenRoom { code: string; name: string; people: number; full: boolean }
export interface RoomState {
  code: string;
  name: string;
  /** Sale en la lista de salas disponibles. Si no, se entra solo con el código. */
  open?: boolean;
  /** La huella de quien la creó: puede sacar gente, y decide el nombre y si va en la lista. Las salas de antes no lo saben. */
  host?: string;
  /** Está o estuvo en la lista: puede haber desconocidos, y la voz pasa siempre por el servidor para que nadie vea la dirección de otro. */
  guarded?: boolean;
  desks: DeskClaim[];
  homes: HomeClaim[];
  lounge: Lounge;
  /** La lista de la música: discoteca y Salón de Fiestas. */
  playlist: Song[];
  /** La lista del cine, aparte de la música. */
  films: Song[];
  /** La película del cine: va aparte de la música. */
  cinema: { id: string; startedAt: number } | null;
  /** El mejor puntaje de Jueguitos. */
  record: { name: string; score: number } | null;
  /** Falta hasta que entra la primera persona. */
  project?: Project;
}

export type Reaction = 'laugh' | 'love' | 'clap' | 'wow' | 'happy' | 'think' | 'angry' | 'sad';
export type Dance = 'dance' | 'robot' | 'disco' | 'cumbia' | 'twist' | 'pogo' | 'trompo' | 'ola' | 'bachata'
  | 'salsa' | 'merengue' | 'samba' | 'tango' | 'chacha' | 'regueton' | 'shuffle' | 'kpop' | 'hiphop' | 'breaker' | 'floss' | 'afro' | 'metal' | 'guitarra' | 'charleston'
  | 'vals' | 'flamenco' | 'country' | 'cosaco' | 'arabe' | 'bollywood' | 'irlandes';
/** 'mix' = un baile al azar, que cambia solo cada ocho tiempos. */
export type Emote = Dance | 'mix' | 'wave' | 'sip' | 'five' | 'laptop' | Reaction;
/** open = se lo escucha; muted = solo escucha. */
export type VoiceMode = 'open' | 'muted';
/** Lo que dos navegadores se dicen para hablar directo entre ellos. n identifica la llamada. */
export type VoiceSignal = { n: string } & (
  | { kind: 'offer' | 'answer'; sdp: string } | { kind: 'ice'; candidate: string; mid: string | null; line: number | null } | { kind: 'bye' });
/** Cada número es una opción del creador de personajes. */
export interface AvatarLook { skin: number; hair: number; style: number; outfit: number; color: number; /** Más nuevos: quien no los eligió no los manda. */ pants?: number; extra?: number;
  /** Lo que va en los pies, y lo que se lleva en la espalda, el cuello o el hombro. */
  shoes?: number; more?: number;
  /** Silueta: 0 masculina, 1 femenina, 2 neutra. Contextura: de 0 a 4, 2 es la común. Estatura: de 0 a 10, 5 es la común. */
  gender?: number; build?: number; height?: number;
  /** La cara que tiene cuando no está haciendo ningún gesto. */
  mood?: number }
/** Lo que alguien está haciendo y se le nota: lleva un pedido o una bandeja, pesca, o le está picando. */
export type Job = 'order' | 'serve' | 'fish' | 'bite';
/** Una cuenta por trabajo. */
export interface Work { order: number; serve: number; fish: number; office: number }
/** Las tareas de la oficina: buscar errores, ordenar libros y revisar papeles. */
export type TaskKind = 'code' | 'books' | 'papers';
/** Una tarea empezada. Con la semilla, el navegador arma el mismo juego que corrige el servidor. */
export interface Task { kind: TaskKind; seed: number; until: number; /** Dura más, porque tomó café. */ coffee: boolean }
/** El proyecto del día. crew = huellas de quienes ayudaron. */
export interface Project { day: string; name: string; /** Cuántas de cada tarea. */ need: number; have: Record<TaskKind, number>; crew: string[]; done: boolean }
/** El personaje de una persona, el mismo en todas las salas. Solo lo ve ella. */
export interface Profile {
  name: string; look: AvatarLook; coins: number;
  /** Lo que lleva en la mochila, y cuántos. */
  items: Record<string, number>;
  /** Ropa comprada: ids de CLOTHES. */
  wardrobe: string[];
  /** El día de lo ganado; al cambiar, vuelve a cero y toca el premio. */
  day: string; earned: Work;
  /** Último día que cobró el premio del proyecto. */
  prize?: string;
  /** Pedidos entregados, mesas servidas, pescas y tareas de oficina, en total. */
  done: Work;
  /** Lo que cuenta de sí: se ve en su perfil. */
  bio?: string;
  /** Monedas que regaló y que le regalaron ese día. */
  gifts?: { day: string; gave: number; got: number };
  /** Su casa. Al navegador le llega sin los muebles: esos van con las casas de la sala. */
  house?: House;
  /** Antes había una casa por sala. Se pasan a `house` al arrancar. */
  homes?: Record<string, { home: HomeId; paid: number }>;
  /** Última vez que entró. */
  seen: number;
}
/** Con qué cuenta se puede entrar. */
export type DoorId = 'google' | 'discord';
/** Lo que el servidor responde sobre uno: su personaje, con qué puede entrar y con qué entró. */
export interface Me { profile: Profile | null; doors: DoorId[]; link: DoorId | null; /** La clave pública del control antibots, si se usa. */ check: string | null }
/** Lo que otros pueden ver de su ficha. Las monedas y la mochila, nunca. */
export interface Card extends Work { bio: string }
/** Un pedido en camino: to es el lugar en DROPS; until, hasta cuándo hay propina. */
export interface Order { to: number; what: string; pay: number; tip: number; until: number; /** Lo que queda en la bandeja para las otras mesas. */ rest?: { to: number; what: string }[] }
export interface Player {
  id: string; name: string; look: AvatarLook;
  /** Huella pública: relaciona a la persona con su puesto. */
  owner: string;
  /** Posición de los pies, en tiles. */
  x: number; y: number;
  facing: Facing; moving: boolean;
  /** Va corriendo. */
  run?: boolean;
  /** Asiento que ocupa (índice de SEATS), o null si está de pie. */
  seat: number | null;
  emote: Emote | null; bubble: string | null;
  /** null = no está en la voz. */
  voice: VoiceMode | null;
  job: Job | null;
  /** Lo que está comiendo o lleva en la mano: id de TREATS. */
  treat: string | null;
  /** Con quién baila en pareja: hacen los mismos pasos. */
  duo?: string | null;
  /** El animal que lo sigue: id de PETS. */
  pet?: string | null;
  /** Adentro de una casa: la huella de su dueño. Sin dueño, es la que está en venta. */
  home?: string | null;
  /** Está en la sala, pero no frente al juego. */
  away?: boolean;
}

export type PlayerMessage =
  /** token es la clave secreta de este navegador: da derecho sobre el puesto propio. */
  | { type: 'player.join'; name: string; look: AvatarLook; token: string; x?: number; y?: number; home?: string }
  | { type: 'player.move'; x: number; y: number; facing: Facing; moving: boolean; run?: boolean; /** Al entrar a una casa: de quién. */ home?: string }
  | { type: 'player.sit'; seat: number }
  | { type: 'player.emote'; emote: Emote | null; /** Con 'sip': lo que se sirvió gratis. */ item?: string }
  | { type: 'player.say'; text: string }
  /** Chocar los cinco con alguien que está cerca. */
  /** La lista entera de quienes silenció, por su huella: no le llega lo que escriben ni su voz. */
  | { type: 'player.mute'; owners: string[] }
  | { type: 'player.five'; id: string }
  /** Invitar a bailar a alguien que también está en la discoteca, y contestarle. */
  | { type: 'player.invite'; id: string }
  | { type: 'player.answer'; id: string; yes: boolean }
  /** Lo que cuenta de sí, y pedir el perfil de otro. */
  | { type: 'player.bio'; text: string }
  | { type: 'player.card'; id: string }
  | { type: 'player.roll' }
  | { type: 'player.kick' }
  | { type: 'player.score' }
  | { type: 'player.fireworks' }
  /** Que un animal lo siga, o que deje de seguirlo. */
  | { type: 'player.pet'; pet: string | null }
  | { type: 'player.away'; away: boolean }
  | { type: 'player.voice'; voice: VoiceMode | null };
/** Trabajos y compras. Todos exigen estar en el lugar. */
export type WorkMessage =
  | { type: 'work.serve' } | { type: 'work.order' } | { type: 'work.deliver' } | { type: 'work.leave' }
  | { type: 'work.cast' } | { type: 'work.pull' } | { type: 'work.sell' }
  /** En la computadora de la oficina: pedir una tarea, y entregar lo que se respondió. */
  | { type: 'work.task' } | { type: 'work.finish'; answers: number[] }
  | { type: 'work.buy'; item: string }
  /** Comprar una casa, venderla, y cerrarla o abrirla. */
  | { type: 'work.home'; home: HomeId } | { type: 'work.unhome' } | { type: 'work.lock'; locked: boolean }
  /** Poner un mueble: uno que ya tiene (id), o uno nuevo, que se paga (kind). */
  | { type: 'work.put'; id?: number; kind?: string; at: Spot }
  /** Guardarlo en el baúl, o venderlo. */
  | { type: 'work.store'; id: number } | { type: 'work.resell'; id: number }
  | { type: 'work.paint'; level: 1 | 2; part: 'wall' | 'floor'; style: string | null }
  /** Todo al baúl, o todo como vino. */
  | { type: 'work.tidy'; how: 'empty' | 'stock' }
  /** Algo de un puesto; con to, para un amigo que esté cerca. */
  | { type: 'work.treat'; item: string; to?: string }
  /** Darle a un amigo que esté cerca algo de la mochila, o monedas. */
  | { type: 'work.gift'; to: string; item: string } | { type: 'work.gift'; to: string; coins: number };
/** Alguien a quien sacaron de la sala. */
export interface Outcast { owner: string; name: string }
export type RoomCommand =
  /** Solo para quien creó la sala: sacar a alguien, y dejarlo volver. */
  | { type: 'room.kick'; id: string } | { type: 'room.pardon'; owner: string }
  | { type: 'room.rename'; name: string } | { type: 'room.open'; open: boolean }
  | { type: 'desk.claim'; desk: string; title: string }
  | { type: 'desk.leave' }
  | { type: 'playlist.add'; url: string }
  | { type: 'playlist.remove'; id: string }
  /** Pide un video para la cola. Si no estaba guardado, lo guarda. */
  | { type: 'music.request'; id: string }
  | { type: 'music.cancel'; id: string }
  /** Saltar el que suena, o votarlo si hay mucha gente. yes = false retira el voto. */
  | { type: 'music.skip'; id: string; startedAt: number; yes: boolean }
  /** Con el inicio del tema que terminó: si varios avisan a la vez, solo cuenta el primero. */
  | { type: 'music.next'; id: string; startedAt: number }
  | { type: 'music.failed'; id: string }
  | { type: 'film.add'; url: string }
  | { type: 'film.remove'; id: string }
  | { type: 'cinema.play'; id: string }
  /** Con startedAt, solo si sigue siendo esa función. */
  | { type: 'cinema.stop'; startedAt?: number }
  | { type: 'cinema.failed'; id: string };
/** El servidor solo lo entrega: nunca pasa por la sala. */
export type SignalMessage = { type: 'voice.signal'; to: string; data: VoiceSignal };
/** Pregunta, antes de entrar, qué personaje tiene esa clave en esta sala. */
export type RecallMessage = { type: 'player.recall'; token: string };
export type ClientMessage = PlayerMessage | WorkMessage | RoomCommand | SignalMessage | RecallMessage;

/** Un paso de alguien: quién, dónde, hacia dónde mira y si está quieto (0), camina (1) o corre (2). */
export type Move = [id: string, x: number, y: number, facing: Facing, pace: 0 | 1 | 2];

export type ServerMessage =
  /** now: hora del servidor, para corregir relojes distintos. */
  | { type: 'hello'; you: string; now: number; state: RoomState; players: Player[] }
  | { type: 'state'; state: RoomState }
  /** Las casas de los que están, con sus muebles. Van aparte porque pesan. */
  | { type: 'homes'; homes: HomeClaim[] }
  | { type: 'players'; players: Player[] }
  /** Solo los que cambiaron, enteros; y solo los pasos. */
  | { type: 'some'; players: Player[] }
  | { type: 'moves'; moves: Move[] }
  | { type: 'joined'; owner: string }
  /** Solo le llegan a su dueño. */
  | { type: 'profile'; profile: Profile; order: Order | null }
  /** Le llega solo a quien está en ese momento: el que entra después no ve lo de antes. */
  | { type: 'chat'; line: ChatLine }
  | { type: 'news'; text: string; /** Lo que ganó, si ganó algo. */ coins?: number }
  | { type: 'card'; id: string; card: Card }
  | { type: 'task'; task: Task }
  | { type: 'ball'; ball: BallState }
  | { type: 'fireworks' }
  /** Alguien te invita a bailar; vence en ms. */
  | { type: 'invite'; from: string; ms: number }
  /** Aceptaron: tu lugar en la pista y hacia dónde mirar. */
  | { type: 'duo'; x: number; y: number; facing: Facing }
  | { type: 'voice.signal'; from: string; data: VoiceSignal }
  /** A quiénes sacó. Solo le llega a quien creó la sala. */
  | { type: 'outs'; outs: Outcast[] }
  | { type: 'rejected'; reason: string }
  /** Se corta a propósito, y por qué. Va como mensaje porque algunos servicios (Render) no dejan pasar el código del cierre. */
  | { type: 'bye'; code: number };
