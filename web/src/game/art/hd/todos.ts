import { CINE } from './cine';
import { CLUB } from './club';
import { COAST } from './coast';
import { scaled } from './escala';
import { HOGAR } from './hogar';
import { HOME } from './home';
import { INDOOR } from './indoor';
import { MOVING } from './moving';
import { OUTDOOR } from './outdoor';
import { WALLED } from './wall';

/** Todos los modelos, ya a la medida de los personajes. */
export const MODELS = scaled({ ...INDOOR, ...HOME, ...HOGAR, ...WALLED, ...CLUB, ...OUTDOOR, ...COAST, ...CINE, ...MOVING });
