import { CINE } from './cine';
import { CLUB } from './club';
import { COAST } from './coast';
import { scaled } from './escala';
import { HOGAR } from './hogar';
import { HOME } from './home';
import { INDOOR } from './indoor';
import { MOVING } from './moving';
import { OUTDOOR } from './outdoor';
import type { Model } from './kit';
import { WALLED } from './wall';

/** Todos los modelos, ya a la medida de los personajes. */
const ALL: Record<string, Model> = { ...INDOOR, ...HOME, ...HOGAR, ...WALLED, ...CLUB, ...OUTDOOR, ...COAST, ...CINE, ...MOVING };
/** Los asientos van en capas, para que la persona quede en el medio. Cada capa se dibuja sabiendo cómo es el resto: así el contorno sale solo por fuera y no se nota el corte. */
const LAYER_OF: Record<string, string> = { woodNorth: 'seatWood', woodSouth: 'seatWood', backNorth: 'seat', backSouth: 'seat', backCeo: 'seatCeo' };
for (const [kind, m] of Object.entries(ALL)) {
  const rest = ALL[LAYER_OF[kind] ?? /^(.+)Front$/.exec(kind)?.[1] ?? /^(.+Up)Back$/.exec(kind)?.[1] ?? ''];
  if (rest) ALL[kind] = { ...m, draw: (k, f) => { m.draw(k, f); k.beside(() => rest.draw(k, f)); } };
}
export const MODELS = scaled(ALL);
