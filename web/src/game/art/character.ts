import { AVATAR_DEFAULTS, type AvatarLook, type Facing } from '@la-ofi/core';
import { BEDDING, PILLOW } from './camas';
import { DANCE_MOVES } from './dances';
import { ARM, type Arm, armAt, inHand, morsel } from './enmano';
import { C } from './palette';
import { type Paint, type Part, type Stamp, type V3, ball, box, column, limb, render, turn } from './solid';

type Hair = 'short' | 'long' | 'bob' | 'bun' | 'curly' | 'afro' | 'ponytail' | 'spiky' | 'swept' | 'bald' | 'undercut' | 'braids' | 'mohawk' | 'fringe' | 'wavy' | 'pigtails' | 'halfup' | 'dreads' | 'manbun' | 'slick' | 'pixie' | 'buzz' | 'sidepart' | 'topcurls' | 'curtain' | 'mullet' | 'cornrows' | 'shag' | 'sidebraid' | 'longbraid' | 'spacebuns' | 'lowbun' | 'highpony' | 'hime' | 'longcurly' | 'crownbraid' | 'sidelong' | 'flipbob' | 'afropuffs' | 'twintails';
type Extra = 'none' | 'glasses' | 'sunglasses' | 'headphones' | 'cap' | 'beanie' | 'beard' | 'flower' | 'scarf' | 'backpack' | 'crown' | 'gaucho' | 'party' | 'cat' | 'halo' | 'patch' | 'wings' | 'chef' | 'fisher' | 'wizard' | 'tophat' | 'bunny' | 'charro' | 'santahat' | 'tricorn' | 'horns' | 'viking' | 'flowers' | 'frog' | 'bandana' | 'headband' | 'ribbon' | 'beret' | 'straw' | 'mustache' | 'bigbow' | 'earrings' | 'sunhat' | 'butterfly' | 'tiara' | 'backcap' | 'flatcap' | 'pearlband' | 'bear' | 'cowboy' | 'firehat' | 'helm' | 'antennas' | 'veil' | 'laurel' | 'fedora' | 'berrycap';
type Outfit = 'suit' | 'hoodie' | 'shirt' | 'lab' | 'vest' | 'dress' | 'tee' | 'jacket' | 'overalls' | 'striped' | 'jersey' | 'coat' | 'poncho' | 'leather' | 'tux' | 'raincoat' | 'kimono' | 'space' | 'plaid' | 'denim' | 'zip' | 'sweater' | 'varsity' | 'pajama' | 'apron' | 'sailor' | 'karate' | 'santa' | 'pirate' | 'ninja' | 'mariachi' | 'gala' | 'hero' | 'dino' | 'tank' | 'turtle' | 'hawaii' | 'polo' | 'skirt' | 'sundress' | 'crop' | 'ruffle' | 'cardigan' | 'polka' | 'pinafore' | 'princess' | 'night' | 'ballet' | 'cheer' | 'fairy' | 'witch' | 'flamenco' | 'ribbed' | 'linen' | 'basket' | 'henley' | 'bomber' | 'argyle' | 'blazer' | 'offshoulder' | 'wrap' | 'knit' | 'halter' | 'peasant' | 'jumpsuit' | 'bowblouse' | 'denimdress' | 'romper' | 'ivory' | 'ranger' | 'knight' | 'prince' | 'firefighter' | 'scrubs' | 'racer' | 'trench' | 'bee' | 'samurai' | 'guayabera' | 'mermaid' | 'bride' | 'qipao' | 'greek' | 'folk' | 'gothic' | 'sequin' | 'quince' | 'sari' | 'berry' | 'diva';
/** Caras, en el orden del creador. */
export const MOODS = ['calm', 'happy', 'smile', 'laugh', 'think', 'wow', 'angry', 'sad'] as const;
type Mood = (typeof MOODS)[number];
type Trio = [string, string, string];
/** Pantalón común, con bolsillos a los costados, con el ruedo doblado, corto o deportivo con franja; falda o leggings. */
type Cut = 'plain' | 'cargo' | 'cuff' | 'short' | 'track' | 'skirt' | 'tiers' | 'slim' | 'ripped' | 'formal' | 'camo' | 'checks' | 'flare' | 'tartan' | 'maxi' | 'tulle' | 'bloom' | 'shine' | 'pin' | 'berry' | 'diva';
const SKIRTS = new Set<Cut>(['skirt', 'tiers', 'tartan', 'maxi', 'tulle', 'bloom', 'berry', 'diva']);
type Shoe = 'sneaker' | 'high' | 'boot' | 'formal' | 'sandal' | 'slipper' | 'skate' | 'heel' | 'flat' | 'tall' | 'fur' | 'duo' | 'mary' | 'stage';
/** Lo que se lleva además del accesorio: espalda, cuello u hombro. */
type More = 'none' | 'backpack' | 'scarf' | 'cape' | 'satchel' | 'guitar' | 'medal' | 'bow' | 'bird' | 'pearls' | 'kitten' | 'purse';
export interface Look {
  skin: [string, string]; hair: [string, string]; style: Hair;
  outfit: Outfit; main: string; shade: string; accent: string; pants: string; pantsDark: string; shoes: string;
  extra: Extra; more: More; shoe: Shoe; cut: Cut; mood: Mood;
  /** Color propio del accesorio y del extra: principal, sombra y detalle. Sin esto, el de siempre. */ hat?: Trio; bag?: Trio;
  gender: number; /** Ancho y profundidad del cuerpo, y largo de tronco y piernas: 1 es lo común. */ wide: number; deep: number; tall: number;
}

const S = {
  light: ['#fccfa8', '#e09c7c'], fair: ['#ffdcb8', '#e8ad8b'], tan: ['#e0a070', '#b87450'], brown: ['#a86a48', '#7e4836'], deep: ['#7a4a38', '#573028'], rose: ['#fbd0c0', '#e39a90'],
} satisfies Record<string, [string, string]>;
const H = {
  black: ['#2e2438', '#4b3d5c'], brown: ['#5e3428', '#8a5238'], ginger: ['#b5502c', '#e0803c'], blond: ['#d49a3a', '#f5cf6b'],
  grey: ['#8d90a3', '#c9cdd3'], teal: ['#27717a', '#4fb3a8'], pink: ['#b8487c', '#ee8fb0'], plum: ['#5a3a86', '#8f68c4'], blue: ['#2f5aa0', '#5f9be0'],
  white: ['#d3d0de', '#fbf9ff'], platinum: ['#dcc48e', '#fbeec4'], honey: ['#a86e34', '#d9a55c'], chocolate: ['#3f2622', '#65423a'], mahogany: ['#6e2430', '#a3424a'], red: ['#c02f3c', '#ee6a62'], peach: ['#e58a6c', '#ffc0a0'], mint: ['#62b592', '#a8e6c6'], green: ['#2f7a48', '#62b068'], lavender: ['#a48ed4', '#d3c4f4'], fuchsia: ['#c02c8c', '#f26cc0'], aqua: ['#2db5b0', '#7ceadb'],
} satisfies Record<string, [string, string]>;

/* Opciones del creador de avatares. El orden importa: es lo que viaja por la red. */
const SKINS = Object.values(S), HAIRS = Object.values(H);
const STYLES: Hair[] = ['short', 'long', 'bob', 'bun', 'curly', 'afro', 'ponytail', 'spiky', 'swept', 'bald', 'undercut', 'braids', 'mohawk', 'fringe', 'wavy', 'pigtails', 'halfup', 'dreads', 'manbun', 'slick', 'pixie', 'buzz', 'sidepart', 'topcurls', 'curtain', 'mullet', 'cornrows', 'shag', 'sidebraid', 'longbraid', 'spacebuns', 'lowbun', 'highpony', 'hime', 'longcurly', 'crownbraid', 'sidelong', 'flipbob', 'afropuffs', 'twintails'];
const OUTFITS: Outfit[] = ['suit', 'hoodie', 'shirt', 'lab', 'vest', 'dress', 'tee', 'jacket', 'overalls', 'striped', 'jersey', 'coat', 'poncho', 'leather', 'tux', 'raincoat', 'kimono', 'space', 'plaid', 'denim', 'zip', 'sweater', 'varsity', 'pajama', 'apron', 'sailor', 'karate', 'santa', 'pirate', 'ninja', 'mariachi', 'gala', 'hero', 'dino', 'tank', 'turtle', 'hawaii', 'polo', 'skirt', 'sundress', 'crop', 'ruffle', 'cardigan', 'polka', 'pinafore', 'cheer', 'witch', 'ballet', 'flamenco', 'night', 'princess', 'fairy', 'ribbed', 'linen', 'basket', 'henley', 'bomber', 'argyle', 'blazer', 'offshoulder', 'wrap', 'knit', 'halter', 'peasant', 'jumpsuit', 'bowblouse', 'denimdress', 'romper', 'ivory', 'ranger', 'knight', 'prince', 'firefighter', 'scrubs', 'racer', 'trench', 'bee', 'samurai', 'guayabera', 'mermaid', 'bride', 'qipao', 'greek', 'folk', 'gothic', 'sequin', 'quince', 'sari', 'berry', 'diva'];
/** Los que visten el cuerpo entero de un solo color: el pantalón va igual. */
const WHOLE = new Set<Outfit>(['pajama', 'hero', 'dino', 'basket', 'jumpsuit', 'romper', 'racer']);
/** Con las piernas al aire, y con los brazos al aire. */
const BARE_LEGS = new Set<Outfit>(['dress', 'jersey', 'gala', 'skirt', 'sundress', 'polka', 'pinafore', 'princess', 'night', 'ballet', 'cheer', 'fairy', 'witch', 'flamenco', 'wrap', 'knit', 'denimdress', 'mermaid', 'bride', 'qipao', 'greek', 'folk', 'gothic', 'sequin', 'quince', 'sari']), BARE_ARMS = new Set<Outfit>(['dress', 'gala', 'tank', 'sundress', 'night', 'ballet', 'fairy', 'ribbed', 'basket', 'offshoulder', 'halter', 'mermaid', 'bride', 'greek', 'sequin', 'quince', 'diva']), SHORT = new Set<Outfit>(['tee', 'jersey', 'dress', 'gala', 'tank', 'hawaii', 'polo', 'skirt', 'sundress', 'crop', 'ruffle', 'polka', 'princess', 'night', 'ballet', 'cheer', 'fairy', 'flamenco', 'ribbed', 'basket', 'offshoulder', 'halter', 'mermaid', 'bride', 'greek', 'sequin', 'quince', 'linen', 'wrap', 'peasant', 'jumpsuit', 'romper', 'denimdress', 'scrubs', 'qipao', 'folk', 'sari', 'guayabera', 'berry', 'diva']);
/** Mangas y puños que no son del color de la prenda. */
const SLEEVE: Partial<Record<Outfit, string>> = { argyle: C.bone, ranger: '#e2cfa8', knight: C.silver, bee: '#37344a', samurai: '#3a3852' }, CUFF: Partial<Record<Outfit, string>> = { bomber: '#3c4630', blazer: C.white, ivory: C.white, prince: C.gold, firefighter: C.lime, racer: C.white, trench: '#8f7044', samurai: C.gold, bowblouse: C.white };
/** Si la prenda ya trae lo de abajo, o deja las piernas a la vista: el pantalón elegido no se ve. */
export const coversLegs = (outfit: number) => { const o = OUTFITS[outfit]; return BARE_LEGS.has(o) || WHOLE.has(o) || !!FIXED[o]?.pants; };
/** Ropa de un color propio: el elegido queda para el detalle. */
const FIXED: Partial<Record<Outfit, Partial<Look>>> = { leather: { main: '#4a3f58', shade: '#332a40' }, denim: { main: '#5b8ccf', shade: '#3b64a3' }, tux: { main: '#37344a', shade: '#262335', pants: '#37344a', pantsDark: '#262335', shoes: C.coal }, raincoat: { main: C.gold, shade: C.amber, shoes: C.gold }, kimono: { main: C.white, shade: C.silver, pants: C.white, pantsDark: C.silver }, space: { main: C.white, shade: C.silver, pants: C.white, pantsDark: C.silver, shoes: C.grey },
  sailor: { main: C.white, shade: C.silver, pants: '#34508a', pantsDark: '#243863' }, karate: { main: C.white, shade: C.silver, pants: C.white, pantsDark: C.silver }, santa: { main: '#d23b46', shade: '#97283f', pants: '#d23b46', pantsDark: '#97283f', shoes: C.coal }, ninja: { main: '#3a3852', shade: '#262439', pants: '#3a3852', pantsDark: '#262439', shoes: C.coal }, mariachi: { main: '#35304a', shade: '#231f33', pants: '#35304a', pantsDark: '#231f33', shoes: C.coal }, witch: { main: '#4f4480', shade: '#372e60' }, ribbed: { main: '#f8c0ba', shade: '#c8827f' },
  basket: { cut: 'short' }, romper: { cut: 'short' }, jumpsuit: { cut: 'flare' }, bomber: { main: '#66764a', shade: '#4a5834' }, peasant: { main: C.white, shade: C.silver }, denimdress: { main: '#5b8ccf', shade: '#3b64a3' }, guayabera: { main: C.white, shade: C.silver },
  ivory: { main: '#f6f1e8', shade: '#cfc6c0', pants: '#2b2836', pantsDark: '#1b1924', shoes: C.coal }, ranger: { main: '#8a5a3c', shade: '#64402c' }, knight: { main: '#b8bfcc', shade: '#858da0', pants: '#8f97a8', pantsDark: '#6b7286', shoes: '#8f97a8' }, prince: { main: '#3f62b5', shade: '#2b4486', pants: '#f2eef2', pantsDark: '#c9c4d2', shoes: C.coal }, firefighter: { main: '#454a66', shade: '#2f3349', pants: '#454a66', pantsDark: '#2f3349', shoes: C.gold }, scrubs: { main: '#58b5b0', shade: '#38868a', pants: '#58b5b0', pantsDark: '#38868a' },
  trench: { main: '#d0ad78', shade: '#a37f50' }, bee: { main: C.gold, shade: C.amber, pants: '#37344a', pantsDark: '#262335', shoes: C.gold }, samurai: { main: '#b0353f', shade: '#7a2230', pants: '#3a3852', pantsDark: '#262439' }, mermaid: { main: '#38b0a4', shade: '#237a80' }, bride: { main: C.white, shade: '#d5d2de' }, greek: { main: '#fbf7ee', shade: '#d6cdc4' }, folk: { main: '#37344a', shade: '#262335' }, gothic: { main: '#3a3249', shade: '#251f32' }, berry: { main: C.white, shade: '#cfcbe0' }, diva: { main: '#b9b7c6', shade: '#8b889c' } };
const PANTS: [string, string, Cut?][] = [['#34467a', '#222f5c'], ['#4a4a62', '#343447'], ['#8a5a44', '#66402f'], ['#d6c19a', '#b39a72'], ['#8c3448', '#66233a'], ['#4d7a58', '#35583f'], ['#e4dfd6', '#bdb8b4'], ['#2b2836', '#1b1924'], ['#86b2e4', '#5b86bd', 'cuff'], ['#b98d5c', '#8f6840', 'cargo'], ['#6d7f4c', '#4d5c34', 'cargo'], ['#7c5540', '#5a3b2d', 'cargo'], ['#5b8ccf', '#3b64a3', 'short'], ['#3a384c', '#262535', 'short'], ['#e0a03c', '#ad7426', 'short'], ['#34508a', '#243863', 'track'], ['#3a384c', '#262535', 'track'], ['#d9789c', '#a94f76'], ['#e58bab', '#b8567f', 'skirt'], ['#3a384c', '#262535', 'skirt'], ['#5b8ccf', '#3b64a3', 'skirt'], ['#b0404f', '#7a2838', 'skirt'], ['#34323f', '#23212c', 'slim'], ['#9a7cc8', '#70549c', 'slim'], ['#fdf8f3', '#d8cac7', 'tiers'],
  ['#6f9bd8', '#4a74b2', 'ripped'], ['#2c3558', '#1e2540'], ['#34323f', '#201e2a', 'formal'], ['#7b7f90', '#5a5d70', 'formal'], ['#6f7d4e', '#48553a', 'camo'], ['#c9a877', '#8f6840', 'checks'], ['#4a78bd', '#325892', 'flare'], ['#efe4d0', '#c9b89c', 'flare'], ['#b0404f', '#6e2434', 'tartan'], ['#3a384c', '#262535', 'maxi'],
  ['#37344a', '#22202e', 'shine'], ['#f3a9c6', '#cf769c', 'tulle'], ['#4b8f8a', '#2f6668', 'bloom'], [C.gold, C.amber, 'shine'], ['#c94a50', '#8f2f3c', 'track'], ['#f2eef2', '#4a4a62', 'pin'], ['#fb66a0', '#dc3a7c', 'berry'], ['#3d3a48', '#1f1c26', 'diva']];
const EXTRAS: Extra[] = ['none', 'glasses', 'sunglasses', 'headphones', 'cap', 'beanie', 'beard', 'flower', 'scarf', 'backpack', 'crown', 'gaucho', 'party', 'cat', 'halo', 'patch', 'wings', 'chef', 'fisher', 'cap', 'beanie', 'headphones', 'cap', 'wizard', 'tophat', 'bunny', 'charro', 'santahat', 'tricorn', 'horns', 'viking', 'flowers', 'frog', 'bandana', 'headband', 'ribbon', 'beret', 'straw', 'mustache', 'bigbow', 'earrings', 'sunhat', 'butterfly', 'tiara', 'backcap', 'flatcap', 'pearlband', 'bear', 'cowboy', 'firehat', 'helm', 'antennas', 'veil', 'laurel', 'fedora', 'berrycap'];
/** Gorros que tapan la parte de arriba de la cabeza: el peinado no puede asomar por ahí. */
const LOW = new Set<Extra>(['beanie', 'cap', 'chef', 'gaucho', 'fisher', 'wizard', 'tophat', 'charro', 'santahat', 'tricorn', 'viking', 'frog', 'bandana', 'beret', 'straw', 'sunhat', 'backcap', 'flatcap', 'cowboy', 'firehat', 'helm', 'fedora', 'berrycap']);
/** Los que traen color propio, por número. */
const HATS: Record<number, Trio> = { 19: ['#83868c', '#5f6269', '#a5a8ad'], 20: ['#6f58a6', '#51407f', '#8f78c8'], 21: [C.white, C.silver, C.white], 22: ['#34508a', '#243863', C.white] };
const COLORS: [string, string, string][] = [[C.gold, C.amber, C.wine], [C.coral, C.red, C.cream], [C.sky, C.blue, C.white], [C.leaf, C.green, C.cream], [C.lilac, C.violet, C.gold], [C.pink, '#b8487c', C.white], [C.slate, C.coal, C.coral], [C.bone, C.silver, C.sky], ['#3fb0a0', '#27717a', C.cream], ['#4a4560', '#322c46', C.gold], [C.white, C.silver, C.coral], ['#34508a', '#243863', C.gold], ['#6b8a55', '#4b663d', C.cream], ['#a03c52', '#70263a', C.cream],
  ['#d8323e', '#98202f', C.white], ['#f08a3c', '#bd5c24', C.cream], ['#c99a2e', '#94691c', C.cream], ['#9fe0c4', '#64b094', C.white], ['#2f6b4a', '#1f4a34', C.gold], ['#b4dcf2', '#7fb0d2', C.white], ['#3068e0', '#2046a4', C.white], ['#6a3fa8', '#492a78', C.gold], ['#cfbdf0', '#a08cc8', C.white], ['#d83a94', '#982468', C.white], ['#fbc8d8', '#dc94ae', C.coral], ['#8a5a40', '#62402e', C.cream], ['#dcc3a0', '#b0946e', '#8a5a40'], ['#2a2734', '#181620', C.silver]];
/** Calzado: forma y color. El primero es el de siempre, y cede ante la ropa que trae el suyo. */
const SHOES: [Shoe, string][] = [['sneaker', C.white], ['sneaker', C.coal], ['sneaker', C.coral], ['high', C.blue], ['high', C.leaf], ['boot', '#8a5a44'], ['boot', '#37344a'], ['boot', C.gold], ['formal', '#6e3f30'], ['sandal', '#8a5a44'], ['slipper', C.pink], ['skate', C.sky], ['sneaker', C.blue], ['high', C.coral], ['high', C.white], ['high', C.coal], ['sneaker', C.pink], ['sneaker', C.leaf], ['boot', '#b8743e'], ['formal', '#37344a'], ['high', C.pink], ['skate', C.coral], ['heel', C.red], ['heel', '#37344a'], ['flat', C.pink], ['flat', '#37344a'], ['tall', '#7a4a38'],
  ['formal', '#a8713f'], ['sneaker', C.gold], ['heel', C.white], ['heel', C.pink], ['tall', '#37344a'], ['sandal', '#37344a'], ['boot', '#c09a6a'], ['high', C.gold], ['heel', '#bfe6f5'], ['boot', '#b9bfca'], ['fur', '#b98d5c'], ['skate', C.gold], ['duo', '#37344a'], ['slipper', '#6cb85a'], ['mary', '#e2336f'], ['stage', '#35323f']];
const MORE: More[] = ['none', 'backpack', 'scarf', 'cape', 'satchel', 'guitar', 'medal', 'bow', 'bird', 'backpack', 'satchel', 'backpack', 'cape', 'cape', 'scarf', 'scarf', 'pearls', 'kitten', 'satchel', 'satchel', 'pearls', 'purse'];
const BAGS: Record<number, Trio> = { 9: ['#b9bfca', '#8a90a0', '#e4e7ee'], 10: ['#f2eef2', '#c9c4d2', C.gold], 11: [C.pink, '#b8487c', '#f9c4d6'], 12: ['#7a55b8', '#54388a', C.gold], 13: ['#3a3852', '#262439', C.silver], 14: [C.blue, '#2a4a80', C.sky], 15: ['#4f9f68', '#35704a', '#a9dcb0'], 18: ['#f29ab8', '#b8487c', C.gold], 19: ['#3f3c54', '#262439', C.gold], 20: [C.gold, C.amber, C.cream] };
/** Conjunto de fresa: rosa, rosa fuerte, carmín, verde y verde claro. */
const BERRY = { pink: '#fb66a0', hot: '#dc3a7c', deep: '#b81c5c', leaf: '#6da82a', lime: '#9bcf3c' };
/** Medias a rayas: `h` va de la rodilla (-1) al tobillo (1). */
const stockings = (h: number) => (h < -0.72 || Math.floor((h + 1) * 3.4) % 2 ? BERRY.leaf : C.white);
/** Conjunto de diva virtual: turquesa de los bordes, su sombra, negro de la tela y las luces amarillas. */
const DIVA = { glow: '#6ff3e8', edge: '#2b8f97', cloth: '#35323f', dark: '#1f1c26', lamp: '#f6dc4a' };
/** Dos hileras de lucecitas: `u` da la vuelta a la tela y `v` sube desde la hilera de abajo. Van en grupos de tres, con un hueco entre medio. */
const lamps = (u: number, v: number) => v >= 0 && v < 1 && (v < 0.36 || v > 0.64) && Math.floor(u) % 6 < 5 && !(Math.floor(u) % 2);
/** Contextura, de más delgada a más robusta: ancho y profundidad. */
const BUILDS = [[0.82, 0.86], [0.91, 0.93], [1, 1], [1.13, 1.2], [1.27, 1.42]];
/** Muestras para elegir color sin dibujar al muñeco entero. */
export const SWATCHES = { color: COLORS.map((c) => [c[0], c[1]]), skin: SKINS, hair: HAIRS };
/** Cuánto mide respecto de lo común. */
export const tallness = (l: AvatarLook) => 1 + ((l.height ?? AVATAR_DEFAULTS.height) - AVATAR_DEFAULTS.height) * 0.03;
/** Registra el aspecto de un muñeco y devuelve su clave. */
export function avatarKey(l: AvatarLook): string {
  const { pants, extra, shoes, more, gender, build, height, mood } = { ...AVATAR_DEFAULTS, ...l }, key = `av-${l.skin}-${l.hair}-${l.style}-${l.outfit}-${l.color}-${pants}-${extra}-${shoes}-${more}-${gender}-${build}-${height}-${mood}`;
  const [main, shade, accent] = COLORS[l.color], outfit = OUTFITS[l.outfit], fixed = FIXED[outfit], [shoe, sole] = SHOES[shoes], [wide, deep] = BUILDS[build], own = shoes === 0 && (outfit === 'space' || outfit === 'raincoat' || outfit === 'leather' || outfit === 'santa'), one = WHOLE.has(outfit);
  LOOKS[key] ??= { skin: SKINS[l.skin], hair: HAIRS[l.hair], style: STYLES[l.style], outfit, main, shade, accent, pants: one ? main : PANTS[pants][0], pantsDark: one ? shade : PANTS[pants][1], extra: EXTRAS[extra], ...(fixed && { ...fixed, ...(fixed.main && { accent: main }) }), shoes: (shoes === 0 && fixed?.shoes) || sole, shoe: own ? 'boot' : shoe, more: MORE[more], cut: fixed?.cut ? fixed.cut : one || fixed?.pants ? 'plain' : PANTS[pants][2] ?? 'plain', mood: MOODS[mood], hat: HATS[extra], bag: BAGS[more], gender, wide, deep, tall: tallness(l) };
  return key;
}

/** Los aspectos ya armados, por clave. */
export const LOOKS: Record<string, Look> = {};

/** Cómo está parado: manos y pies son metas; codos y rodillas se acomodan solos. */
export interface Pose {
  /** Giro extra del cuerpo, y de los hombros y la cabeza respecto de la cadera. */
  spin?: number; twist?: number; look?: number; nod?: number; tilt?: number;
  /** Sube y baja la cadera; la corre al costado; inclina el tronco hacia adelante y al costado. */
  z?: number; sway?: number; lean?: number; side?: number;
  /** Metas [costado, adelante, arriba] desde el hombro y desde la cadera. Primero el lado izquierdo del dibujo. */
  hands?: [V3, V3]; feet?: [V3, V3];
  /** Sentado de espaldas: las canillas cuelgan del otro lado del asiento, que las tapa. */
  tucked?: boolean;
  sit?: boolean; /** Sentado en el piso, con las piernas estiradas. */ low?: boolean; blink?: boolean; mouth?: 'open' | 'smile' | 'o'; /** Lo que tiene en la mano, y en cuál. */ held?: { id: string; hand: 0 | 1; left: number; tip: number; show: boolean; bit: boolean }; laptop?: boolean;
  /** Cara de este gesto; sin esto, la que eligió la persona. */
  face?: Mood;
}
/** Medidas del dibujo en píxeles del mapa; se dibuja al triple, para que entren más detalles. */
export const FRAME_W = 34, FRAME_H = 47, DENSITY = 3, FOOT = 5;
const VIEW = { w: FRAME_W, h: FRAME_H, density: DENSITY, foot: FOOT };
const TAU = Math.PI * 2, wave = (p: number, k = 1, at = 0) => Math.sin((p * k + at) * TAU);
const REST: [V3, V3] = [[-1, 0.4, -7.85], [1, 0.4, -7.85]], STAND: [V3, V3] = [[0, 0, 0], [0, 0, 0]];

/** Cada movimiento: cuántos cuadros tiene y cómo es la pose en cada momento, de 0 a 1. */
const MOVES = {
  idle: [16, (p) => ({ z: wave(p) * 0.22 - 0.2, blink: p > 0.92, hands: [[-0.8, 0.5, -7.8 + wave(p) * 0.2], [0.8, 0.5, -7.8 + wave(p) * 0.2]] })],
  walk: [12, (p) => stride(p, [swing(p, 0.75), swing(p, 0.25)])],
  haul: [12, (p) => stride(p, [[1.6, 5.2, -4.4], [-1.6, 5.2, -4.4]])],
  hold: [2, (p) => ({ z: p ? -0.3 : 0, hands: [[1.6, 5.2, -4.4], [-1.6, 5.2, -4.4]] })],
  fish: [4, (p) => ({ z: wave(p) * 0.3 - 0.3, lean: 0.06, feet: [[-0.5, -1, 0], [0.5, 1.5, 0]], hands: [[2.4, 5, -3.6 + wave(p) * 0.3], [-0.6, 5.4, -3 + wave(p) * 0.3]] })],
  sit: [12, (p) => ({ sit: true, z: wave(p) * 0.12, blink: p > 0.9, hands: [[0.6, 4.2, -5.6], [-0.6, 4.2, -5.6]] })],
  type: [8, (p) => ({ sit: true, nod: 0.12, hands: [[0.8, 5.6, -4 + wave(p) * 0.7], [-0.8, 5.6, -4 - wave(p) * 0.7]] })],
  chat: [8, (p) => ({ z: wave(p) * 0.15, tilt: wave(p) * 0.05, mouth: p * 8 % 2 < 1 ? 'open' : 'smile', hands: [[-0.8, 0.5, -7.85], [2.4 + wave(p) * 0.7, 4.2, -2.4 + wave(p, 1, 0.25) * 0.8]] })],
  wave: [8, (p) => ({ tilt: 0.06, mouth: 'smile', hands: [[-0.8, 0.5, -7.85], [5 + wave(p, 2) * 1.5, 1.6, 5.4 - Math.abs(wave(p, 2)) * 0.5]] })],
  cheer: [8, (p) => { const up = Math.abs(wave(p)); return { z: up * 2.2 - 0.6, mouth: 'open', face: 'wow', nod: -0.1, feet: [[-0.4, 0, up * 2.2], [0.4, 0, up * 2.2]], hands: [[-5, 1.2, 4.6 + up], [5, 1.2, 4.6 + up]] }; }],
  clap: [6, (p) => { const o = (1 - Math.cos(p * TAU)) * 1.3; return { z: -o * 0.1, mouth: 'smile', hands: [[4.2 - o, 5, -2.6], [-4.2 + o, 5, -2.6]] }; }],
  laugh: [6, (p) => ({ z: -0.3 + wave(p) * 0.35, nod: -0.12 + wave(p) * 0.05, mouth: 'open', blink: true, hands: [[3, 3.6, -5], [-3, 3.6, -5]] })],
  five: [1, () => ({ mouth: 'open', hands: [[-0.8, 0.5, -7.85], [3.6, 4, 5]] })],
  // Correr: el cuerpo apenas adelante, los codos doblados pegados al cuerpo y el talón que sube atrás.
  run: [12, (p) => { const arm = wave(p, 1, 0.25) * 3; return { z: Math.abs(wave(p)) * 1.2 - 0.8, lean: 0.17, nod: -0.09, twist: wave(p, 1, 0.25) * 0.12, hands: [[0.5, 2 - arm, -4.6 - arm * 0.45], [-0.5, 2 + arm, -4.6 + arm * 0.45]], feet: [sprint(p, 0.1), sprint(p + 0.5, -0.1)] }; }],
  laptop: [8, (p) => ({ laptop: true, nod: 0.16, z: wave(p) * 0.15, hands: [[1.5, 5, -3.6 + wave(p) * 0.4], [-1.5, 5, -3.6 - wave(p) * 0.4]] })],
  sitLaptop: [8, (p) => ({ sit: true, laptop: true, nod: 0.16, hands: [[1.5, 5, -3.6 + wave(p) * 0.4], [-1.5, 5, -3.6 - wave(p) * 0.4]] })],
  happy: [8, (p) => ({ face: 'smile', z: Math.abs(wave(p)) * 0.9 - 0.4, tilt: wave(p) * 0.1, hands: [[-2.2, 1.6, -6.8], [2.2, 1.6, -6.8]] })],
  think: [4, (p) => ({ face: 'think', tilt: 0.12, nod: -0.04 + wave(p) * 0.03, hands: [[3.6, 3.8, -4.6], [-3.5, 4.9, 1 + wave(p) * 0.2]] })],
  angry: [4, (p) => ({ face: 'angry', nod: 0.08, lean: 0.05, z: wave(p) * 0.12, feet: [[-0.8, 0, 0], [0.8, 0, 0]], hands: [[4.4, 3.9, -4], [-4.4, 3.9, -3.2]] })],
  sad: [4, (p) => ({ face: 'sad', nod: 0.24, lean: 0.1, z: -0.5 + wave(p) * 0.15, hands: [[-0.4, 1.6, -7.7], [0.4, 1.6, -7.7]] })],
  sitHappy: [4, (p) => ({ sit: true, face: 'smile', tilt: wave(p) * 0.1, hands: [[0.6, 4.2, -5.6], [-0.6, 4.2, -5.6]] })],
  sitLaugh: [4, (p) => ({ sit: true, face: 'laugh', blink: true, mouth: 'open', nod: -0.18 + wave(p) * 0.08, hands: [[3, 3.6, -5], [-3, 3.6, -5]] })],
  sitThink: [4, (p) => ({ sit: true, face: 'think', tilt: 0.12, nod: wave(p) * 0.03, hands: [[3.6, 3.8, -4.6], [-3.5, 4.9, 1]] })],
  sitWow: [4, (p) => ({ sit: true, face: 'wow', nod: -0.1, hands: [[-1.4, 4, -1.4 + wave(p) * 0.4], [1.4, 4, -1.4 + wave(p) * 0.4]] })],
  sitAngry: [4, () => ({ sit: true, face: 'angry', nod: 0.08, hands: [[4.4, 3.9, -4], [-4.4, 3.9, -3.2]] })],
  sitSad: [4, (p) => ({ sit: true, face: 'sad', nod: 0.26, lean: 0.08, z: wave(p) * 0.12, hands: [[0.6, 4.2, -5.6], [-0.6, 4.2, -5.6]] })],
  ...DANCE_MOVES,
} satisfies Record<string, [number, (p: number) => Pose]>;
type Base = keyof typeof MOVES;
/** Los de estar sentado tienen también su versión en el piso, con las piernas estiradas. */
export type Move = Base | `${Base}Low`;
const baseOf = (m: Move) => (m.endsWith('Low') ? m.slice(0, -3) : m) as Base;
export const framesOf = (m: Move) => MOVES[baseOf(m)][0];

/** Un pie al correr: zancada larga, y el talón arriba cuando vuelve. */
const sprint = (p: number, x: number): V3 => { const up = Math.max(0, -wave(p)); return [x, wave(p, 1, 0.25) * 4.8 - up * 1.6, up * 3.4]; };
/** Una mano al caminar: el brazo cuelga casi estirado y va y viene desde el hombro. */
const swing = (p: number, at: number): V3 => { const w = wave(p, 1, at); return [at > 0.5 ? -0.5 : 0.5, w * 2.8 + 0.6, -7.7 + w * w * 0.5 + Math.max(0, w) * 0.4]; };
function stride(p: number, hands: [V3, V3]): Pose {
  const foot = (at: number, x: number): V3 => [x, wave(p, 1, at + 0.25) * 3.4, Math.max(0, -wave(p, 1, at)) * 1.7];
  return { z: Math.abs(wave(p, 1, 0.25)) * -0.7, lean: 0.035, twist: wave(p, 1, 0.25) * 0.07, hands, feet: [foot(0, 0), foot(0.5, 0)] };
}
/** Gestos de una sola mano. */
const ONE_HAND = new Set<Move>(['wave', 'five', 'chat']);
/** Hacia dónde mira en pantalla cada dirección del plano. */
const YAW: Record<Facing, number> = { right: 0.6, down: -0.6, up: Math.PI - 0.72, left: 0.72 - Math.PI };
/** Un cuadro de un movimiento. */
export const characterFrame = (id: string, facing: Facing, move: Move, frame: number, held?: Holding) => characterView(id, YAW[facing], move, frame, facing === 'right' ? -0.26 : facing === 'down' ? 0.26 : 0, held);
/** Lo que tiene en la mano: cuánto queda (0 = entero, 2 = casi nada), qué hace el brazo y en qué cuadro va. */
export interface Holding { id: string; level: 0 | 1 | 2; arm: Arm; step: number }
/** Lo mismo, desde cualquier ángulo: 0 = de frente. `glance` = cuánto gira la cabeza hacia la cámara. */
export function characterView(id: string, yaw: number, move: Move, frame: number, glance = 0, held?: Holding): HTMLCanvasElement {
  const low = move.endsWith('Low'), [n, at] = MOVES[baseOf(move)] as [number, (p: number) => Pose], c = document.createElement('canvas'); c.width = FRAME_W * DENSITY; c.height = FRAME_H * DENSITY;
  let pose: Pose = low ? { ...at(frame / n), low } : at(frame / n);
  if (pose.sit && !low && Math.abs(yaw) > 1.6) pose = { ...pose, tucked: true };
  // El brazo que hace el gesto es el que queda del lado abierto, así la mano no tapa la cara.
  if (yaw < 0 && (held || yaw > -1.5) && ONE_HAND.has(move) && pose.hands) { const [l, r] = pose.hands, flip = ([x, y, z]: V3): V3 => [-x, y, z]; pose = { ...pose, tilt: -(pose.tilt ?? 0), hands: [flip(r), flip(l)] }; }
  // Lo que lleva va en la mano del lado de la cámara; la otra queda libre para saludar.
  if (held) {
    const hand = Math.sin(yaw) < 0 ? 1 : 0, a = armAt(held.id, held.arm, held.arm === 'hold' ? 0 : held.step / ARM[held.arm].n), hands = [...(pose.hands ?? REST)] as [V3, V3], put = ([x, y, z]: V3): V3 => [hand ? x : -x, y, z];
    hands[hand] = put(a.hand); if (a.other) hands[1 - hand] = put(a.other);
    pose = { ...pose, hands, nod: (pose.nod ?? 0) + a.nod, ...(a.mouth && { mouth: a.mouth }), held: { id: held.id, hand, left: [1, 0.7, 0.4][held.level], tip: a.tip, show: a.show, bit: a.bit } };
  }
  const { parts, stamps } = build(LOOKS[id], { ...pose, look: (pose.look ?? 0) + (pose.spin ? 0 : glance) });
  render(c.getContext('2d', { willReadFrequently: true })!, 0, VIEW, parts, yaw + (pose.spin ?? 0), stamps);
  return c;
}

/** Ancho del dibujo de quien duerme: acostado entra más de costado que de alto. */
export const BED_W = 60;
/** Acostado y tapado, con la cabeza en la almohada. `facing` = hacia dónde van los pies; el medio de la almohada cae en el lugar de los pies de siempre. */
export function bedFrame(id: string, facing: Facing, kind: string, awake: boolean, frame: number): HTMLCanvasElement {
  const look = LOOKS[id], { c, fold, white, dot, board } = BEDDING[kind], canvas = document.createElement('canvas'), breath = wave(frame / 8) * 0.25, beard = look.extra === 'beard' || look.extra === 'mustache'; canvas.width = BED_W * DENSITY; canvas.height = FRAME_H * DENSITY;
  // Para dormir se saca el gorro y lo que lleva encima.
  const k: Look = { ...look, extra: beard ? look.extra : 'none', more: 'none', outfit: look.outfit === 'space' || look.outfit === 'dino' ? 'pajama' : look.outfit }, body = build(k, awake ? { mouth: 'smile', face: 'happy', hands: REST } : { blink: true, face: 'calm', hands: REST });
  const head = ANKLE + (HEAD - ANKLE) * k.tall - (HEAD - SHOULDER) * (k.tall - 1), start = fold * Math.SQRT2, end = head + 1, r = 7.2 * Math.max(1, k.wide * 0.96), tall = 7.4 * Math.max(1, k.deep * 0.9) + breath, over = 1.6;
  /** La almohada levanta la cabeza. */
  const rest = (y: number) => 3.4 + 3 * Math.max(0, Math.min(1, (8.5 - y) / 4)), lie = ([x, y, z]: V3): V3 => [x, head - z, y];
  const parts = body.parts.filter((p) => p.group !== G.legL && p.group !== G.legR).map((p): Part => { const q = turn(p, [0, 0, 0], 0, -Math.PI / 2), y = q.c[1] + head, own = p.paint, up = rest(y); return { ...q, c: [q.c[0], y, q.c[2] + up], paint: (u, v, w) => (y + q.axes[0][1] * u + q.axes[1][1] * v + q.axes[2][1] * w > start + 0.6 ? null : typeof own === 'string' ? own : own(u, v, w)) }; });
  // El bulto de la manta: el doblez blanco y el color de esa cama, con unos pliegues.
  const long = (end - start - 3) / 2, mid = start + long, quilt = (x: number, h: number, y: number) => (h * tall < over ? null : y - start < white * Math.SQRT2 ? '#f4efe6' : dot && (Math.floor(x * 2.4 + 20) * 3 + Math.floor(y * 0.45)) % 5 === 0 && Math.hypot(((x * 2.4 + 20) % 1) - 0.5, ((y * 0.45) % 1) - 0.5) < 0.24 ? dot : c), crease = (x: number, h: number, y: number) => (h > 0.2 && Math.abs(Math.abs(x) - 0.35 - Math.sin(y * 0.4) * 0.12) < 0.035 && y > start + 9 ? -1 : 0);
  parts.push({ kind: 'tube', c: [0, mid, 0], axes: [[r, 0, 0], [0, 0, tall], [0, long, 0]], taper: 0.86, group: 90, paint: (x, h, y) => (y < -0.995 ? (h * tall < over ? null : '#e4dccf') : quilt(x, h, mid + y * long)), fold: (x, h, y) => crease(x, h, mid + y * long) }, ball([0, mid + long, 0], [r * 0.86, 4.4, tall * 0.86], (x, y, h) => (h * 0.86 * tall < over ? null : quilt(x, h, mid + long + y)), 90));
  const stamps = body.stamps.map((s): Stamp => { const at = lie(s.at); return { ...s, at: [at[0], at[1], at[2] + rest(at[1])], n: [s.n[0], -s.n[2], s.n[1]] }; });
  render(canvas.getContext('2d', { willReadFrequently: true })!, 0, { ...VIEW, w: BED_W, foot: BED_FOOT }, parts, { down: -1, right: 1, up: 3, left: -3 }[facing] * (Math.PI / 4), stamps, Math.PI / 6);
  // Con la cabecera del lado de la cámara, lo que queda detrás de ella no se ve.
  if (facing === 'up' || facing === 'left') { const g = canvas.getContext('2d')!, near = PILLOW - 2.4; for (let i = 0; i < canvas.width; i++) { const u = (i + 0.5) / DENSITY - BED_W / 2, s = near + (facing === 'up' ? u : -u), y = FRAME_H - BED_FOOT + near / 2 + s / 2 - board; g.clearRect(i, Math.round(y * DENSITY), 1, canvas.height); } }
  return canvas;
}
/** Lugar debajo de la almohada, para los pies que vienen hacia la cámara. */
export const BED_FOOT = 22;

/** Una cosa sola, sin el muñeco: para elegirla o para la tienda. Devuelve el dibujo recortado a su tamaño. */
export type Item = 'style' | 'outfit' | 'pants' | 'shoes' | 'extra' | 'more';
export function itemView(id: string, what: Item): HTMLCanvasElement {
  const look = LOOKS[id], skin = '#ff00ff', inside = '#2a2036', k: Look = { ...look, skin: [skin, skin], wide: 1, deep: 1, tall: 1, gender: 2 };
  let parts: Part[] = [], yaw = 0.45, lift = 12;
  if (what === 'shoes') {
    lift = 3; yaw = 0.95; const hole = k.shoe === 'mary' || k.shoe === 'stage' ? 6.4 : k.shoe === 'tall' ? 5.6 : k.shoe === 'boot' ? 2.7 : k.shoe === 'high' || k.shoe === 'skate' ? 2.1 : 0.75;
    // El derecho, un poco adelantado, como en una vidriera.
    for (const s of [0, 1]) { const at: V3 = [s ? 2.5 : -2.5, s ? 1.4 : -0.6, ANKLE]; if (k.shoe === 'mary') parts.push(limb(add(at, [0, 0, 6.4]), at, 1.75, (_x, _y, h) => stockings(h), s * 10 + 4, 0.92)); if (k.shoe === 'stage') parts.push(limb(add(at, [0, 0, 6.4]), at, 1.9, (_x, _y, h) => (h < -0.7 ? DIVA.glow : DIVA.dark), s * 10 + 4, 0.9)); parts.push(...shoeOf(k, at, s * 10, 1, k.shoe === 'sandal' ? '#b98d5c' : '#a84a72'), ...(k.shoe === 'sandal' ? [] : [ball(add(at, [0, hole < 1 ? -0.5 : 0, hole]), [1.35, hole < 1 ? 1.6 : 1.4, 0.5], inside, s * 10 + 5)])); }
  } else if (what === 'extra') {
    lift = 14; wear({ ...k, outfit: 'tee' }, parts); /* La capucha del traje no es parte del accesorio. */ if (k.extra === 'wings') { carry({ ...k, more: 'none' }, parts, SHOULDER - HIP, 1, 1); yaw = Math.PI - 0.5; }
    const lens = (glass: string) => { for (const x of [-1, 1]) parts.push(ball([x * 3, 0, 0], [2.6, 0.5, 2.3], (u, _v, w) => (Math.hypot(u, w) > 0.7 ? C.ink : u + w > 0.1 && u + w < 0.5 && u < 0.2 ? C.white : glass), 1), limb([x * 5.3, 0, 0.6], [x * 5.3, -5, 0.6], 0.45, C.ink, 2)); parts.push(limb([-1, 0.2, 0.3], [1, 0.2, 0.3], 0.5, C.ink, 1)); };
    if (k.extra === 'glasses' || k.extra === 'sunglasses') parts = [];
    if (k.extra === 'glasses') lens(C.ice); if (k.extra === 'sunglasses') lens(C.coal);
    if (k.extra === 'patch') parts.push(ball([0, 0.4, -0.6], [2.8, 0.8, 2.6], C.coal, 1), limb([-6, -1.5, 1.8], [-1.6, 0.2, 0.4], 0.5, C.ink, 2), limb([1.6, 0.2, 0.4], [6, -1.5, 2.6], 0.5, C.ink, 2));
    if (k.extra === 'cap') yaw = 0.8; if (k.extra === 'veil') yaw = Math.PI - 0.5; if (k.extra === 'backcap') yaw = Math.PI - 0.8;
  } else if (what === 'more') {
    carry({ ...k, extra: 'none', outfit: 'tee' }, parts, SHOULDER - HIP, 1, 1); if (k.more === 'backpack' || k.more === 'guitar' || k.more === 'cape') yaw = Math.PI - 0.5;
    // Las correas de adelante, sin nadie adentro, quedarían flotando.
    if (k.more === 'backpack') parts = parts.filter((p) => p.c[1] < 0);
    if (k.more === 'scarf') parts.push(ball([0, 0, SHOULDER - HIP + 1.2], [2.7, 2.4, 0.4], inside, 98));
  } else if (what === 'style') {
    lift = 16; const hair = look.hair[0]; 
    // Los que dejan ver la cabeza van sobre un maniquí; el resto es solo el pelo.
    if (['bald', 'undercut', 'mohawk', 'buzz', 'topcurls', 'cornrows', 'manbun'].includes(k.style)) parts.push(ball([0, 0, 0.2], [5.1, 4.7, 4.9], '#8f7db5', 99), ball([0, 0.55, -2.2], [4.3, 4, 3], '#8f7db5', 99));
    else parts.push(ball([0, -1.1, 0.4], [5.1, 4.2, 4.9], (_x, _y, z) => (z > -0.62 ? mix(hair, '#120c1c', 0.55) : null), 99));
    hairOf({ ...k, skin: ['#8f7db5', '#6f5d96'], extra: 'none', outfit: 'tee' }, parts); yaw = 0.35;
  } else {
    // Del cuerpo ya vestido se saca lo que no es ropa.
    const all = build({ ...k, ...((k.shoe === 'mary' || k.shoe === 'stage') && { shoe: 'flat' as const }), ...(what === 'outfit' && SKIRTS.has(k.cut) && { cut: 'plain' as const }), ...(k.outfit === 'crop' && { pants: skin }), extra: 'none', more: 'none', style: 'short' }, { hands: [[-2.4, 0.6, -7.2], [2.4, 0.6, -7.2]] }).parts, top = what === 'outfit';
    lift = top ? 0 : 6; if (!top) yaw = 0.3;
    for (const p of all) {
      const leg = p.group === G.legL || p.group === G.legR;
      if (top ? leg || p.group === G.head || p.group === G.hair || p.group > 19 : !leg) continue;
      if (p.paint === skin || (top && p.paint === k.pants && p.kind === 'ball')) continue;
      const own = p.paint; parts.push(typeof own === 'string' ? p : { ...p, paint: (x, y, z) => { const c = own(x, y, z); return c !== skin ? c : p.group === G.body && k.outfit !== 'crop' ? inside : null; } });
    }
    if (top) parts.push(k.outfit === 'space' ? ball([0, -0.1, HEAD + 0.2], [6.3, 6, 6.2], inside, 98) : ball([0, 0.2, SHOULDER + 0.2], [2.3, 1.9, 0.9], inside, 98));
    if (!top && SKIRTS.has(k.cut)) { parts = [...slipOf(k).map((s) => ({ ...s, c: add(s.c, [0, 0, HIP]) })), column(0, 0, HIP + 1.1, HIP + 1.3, 3.6, 2.9, inside, 98)]; }
  else if (!top) parts.push(column(0, 0, HIP - 1.4, HIP + 1.2, 3.9, 2.6, (x, y, z) => (z > 0.45 ? (y > 0 && Math.abs(x) < 0.12 ? C.gold : k.pantsDark) : y > 0 && Math.abs(x) < 0.05 ? k.pantsDark : k.pants), G.legL), column(0, 0, HIP + 1.1, HIP + 1.3, 3.4, 2.1, inside, 98));
  }
  const ready = parts.map((p) => ({ ...p, c: add(p.c, [0, 0, lift]) })), at3 = trimmed(ready, yaw, DENSITY), size = Math.max(at3.width, at3.height);
  // Lo grande se dibuja con menos puntos, para que todos los cuadritos muestren píxeles del mismo tamaño.
  return size * 2 > ITEM ? trimmed(ready, yaw, Math.max(1.25, Math.floor(((ITEM / 2 - 1) / size) * DENSITY * 4) / 4)) : at3;
}
/** Lado del cuadrito donde se muestra una cosa suelta, en píxeles de pantalla. */
export const ITEM = 84;
/** Dibuja las piezas y recorta lo vacío. */
function trimmed(parts: Part[], yaw: number, density: number) {
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!, v = { w: 48, h: 48, density, foot: FOOT }; c.width = c.height = 48 * density;
  render(g, 0, v, parts, yaw);
  const { data } = g.getImageData(0, 0, c.width, c.height); let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (data[(y * c.width + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  const out = document.createElement('canvas'); out.width = Math.max(1, x1 - x0); out.height = Math.max(1, y1 - y0); if (x1) out.getContext('2d')!.drawImage(c, -x0, -y0);
  return out;
}

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** Codo o rodilla: el punto medio, corrido hacia `pole` lo que haga falta para que los huesos midan lo que miden. */
function joint(a: V3, b: V3, len: number, pole: V3): { mid: V3; end: V3 } {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), k = n > len * 1.98 ? (len * 1.98) / n : 1, end: V3 = [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k], bend = Math.sqrt(Math.max(0, len * len - ((n * k) / 2) ** 2));
  return { mid: [(a[0] + end[0]) / 2 + pole[0] * bend, (a[1] + end[1]) / 2 + pole[1] * bend, (a[2] + end[2]) / 2 + pole[2] * bend], end };
}

const enum G { legL = 1, legR, body, armL, armR, head, hair, extra, back, face }
const HIP = 11.1, SHOULDER = 18.6, HEAD = 24.3, ANKLE = 1.5;
/** Ensancha una pieza respecto del eje del cuerpo. */
const widen = (p: Part, x: number, y: number): Part => ({ ...p, c: [p.c[0] * x, p.c[1] * y, p.c[2]], axes: p.axes.map(([a, b, c]) => [a * x, b * y, c]) as Part['axes'] });

/** Arma el cuerpo con su ropa, su pelo y lo que lleva puesto. */
function build(k: Look, pose: Pose): { parts: Part[]; stamps: Stamp[] } {
  const parts: Part[] = [], o = k.outfit, [skin, dim] = k.skin, { wide, deep, tall } = k, girl = k.gender === 1, boy = k.gender === 0, tallHip = ANKLE + (HIP - ANKLE) * tall, z = (pose.sit ? (pose.low ? 2.8 : 6) - tallHip : 0) + (pose.z ?? 0), hip: V3 = [pose.sway ?? 0, 0, tallHip + z];
  /** Caderas, piernas y brazos acompañan al ancho del tronco, pero menos. */
  const hips = wide * (girl ? 1.07 : 1), leg = 1 + (wide - 1) * 0.75, arm = (1 + (wide - 1) * 0.6) * (girl ? 0.93 : boy ? 1.05 : 1), chestX = wide * (girl ? 0.92 : boy ? 1.05 : 1);
  const bareLegs = BARE_LEGS.has(o), knee = !bareLegs && (k.cut === 'short' || k.cut === 'checks'), slip = !bareLegs && SKIRTS.has(k.cut), bare = bareLegs || slip, hose = k.shoe === 'stage' && bare, thin = bare || k.cut === 'slim' || k.cut === 'shine' || o === 'bee', pants = bare ? skin : k.pants, tela: Paint = bare ? skin : fabric(k), look: Paint = typeof tela === 'string' ? pants : tela, feet = pose.feet ?? STAND;

  // ── Piernas
  /** Por dónde pasan las piernas, medido desde la cadera: las faldas se abren para no dejarlas asomar. */
  const path: V3[] = [];
  for (const s of [0, 1] as const) {
    const x = s ? 1 : -1, g = s ? G.legR : G.legL, a: V3 = add(hip, [x * 2 * hips, 0, 0]), goal: V3 = pose.sit ? [x * 2.2 * hips, (pose.low ? 8.7 : 6.4) * tall, ANKLE] : add([x * 2.1 * hips, 0, ANKLE], feet[s]), { mid, end } = joint(a, goal, 4.92 * tall, pose.sit ? [0, 0.75, 0.66] : [0, 1, 0]);
    const from = parts.length; parts.push(cloth(limb(a, mid, (thin ? 1.95 : 2.1) * leg, look, g, 0.95), bare), ball(mid, [(thin ? 1.85 : 1.98) * leg, (thin ? 1.85 : 1.98) * leg, (thin ? 1.85 : 1.98) * leg], k.cut === 'ripped' && !bare ? (u, v, h) => (v > 0.1 && Math.abs(u) < 0.62 && Math.abs(h) < 0.6 ? (Math.floor((h + 1) * 4) % 3 ? skin : C.ice) : pants) : look, g), cloth(limb(mid, end, (thin ? 1.7 : 2) * leg, hose ? (_x, _y, h) => (h > -0.34 ? DIVA.cloth : h > -0.68 ? DIVA.glow : skin) : k.shoe === 'mary' && (bare || knee) ? (_x, _y, h) => (knee && h < -0.4 ? (h > -0.56 ? k.pantsDark : typeof look === 'string' ? look : look(_x, _y, h)) : h < -0.86 ? skin : stockings(h)) : o === 'jersey' ? (_x, _y, h) => (h > -0.1 ? (h > 0.05 && h < 0.3 ? k.main : C.white) : skin) : knee ? (_x, _y, h) => (h < -0.4 ? (h > -0.56 ? k.pantsDark : typeof look === 'string' ? look : look(_x, _y, h)) : k.shoe === 'stage' ? DIVA.cloth : skin) : k.cut === 'track' && !bareLegs ? (u) => (u * x > 0.8 ? C.white : pants) : look, g, k.cut === 'flare' && !bare ? 1.42 : thin ? 0.8 : 1.02), bare, true));
    if (pose.tucked) { parts.length = from + 2; continue; }
    for (let i = 0; i <= 4; i++) for (const [p, q] of [[a, mid], [mid, end]]) path.push([p[0] + ((q[0] - p[0]) * i) / 4 - hip[0], p[1] + ((q[1] - p[1]) * i) / 4 - hip[1], p[2] + ((q[2] - p[2]) * i) / 4 - hip[2]]);
    if (!bareLegs && (k.cut === 'cargo' || k.cut === 'camo')) parts.push(box(add(mid, [x * 1.75 * leg, 0, pose.sit ? 0.2 : 1.1]), [0.65, 1.35, 1.5], (_x, _y, h) => (h > 0.45 ? k.pantsDark : mix(k.pants, k.pantsDark, 0.45)), g));
    if (!bareLegs && k.cut === 'cuff') parts.push(limb(add(end, [0, 0, 1.5]), add(end, [0, 0, 0.2]), 2.2 * leg, C.ice, g));
    const toe = pose.sit || !feet[s][2] ? 0 : Math.min(0.5, feet[s][2] * 0.16);
    parts.push(...shoeOf(k, end, g + 20, leg, skin).map((q) => turn(q, end, 0, toe)));
  }
  parts.push(ball(add(hip, [0, 0, 0.4]), [3.9 * hips, 3 * deep, 2.4], o === 'jersey' ? C.white : bareLegs ? k.main : slip ? k.pants : look, G.body));

  // ── Tronco: se inclina y gira entero sobre la cadera, con brazos y cabeza
  const upper: Part[] = [], stamps: Stamp[] = [], top = (SHOULDER - HIP) * tall;
  const chest = clothes(k);
  const baggy = o === 'hoodie' || o === 'zip' || o === 'raincoat' || o === 'striped' || o === 'pajama' || o === 'santa' || o === 'dino' || o === 'bomber' || o === 'firefighter' ? 0.35 : 0;
  upper.push({ ...column(0, 0, -0.6, top - 0.6, 4 + baggy, 3 + baggy, chest, G.body, { taper: girl ? 1.1 : boy ? 1.1 : wide > 1 ? 1.04 - (wide - 1) * 0.45 : 1.04 }), fold: creases }, ball([0, 0, top - 1], [4.15 + baggy, 3.1 + baggy, 1.9], (x, y, h) => chest(x, y, 0.84 + h * 0.16), G.body), column(0, 0, top - 0.4, top + 1.6, 1.6, 1.6, dim, G.head));
  const lap = !!pose.sit && bare && o !== 'jersey', first = upper.length;
  if (slip) upper.push(...slipOf(k, lap));
  const own = upper.length; dress(k, upper, top, lap);
  // Sentado, la falda se dobla: cubre los muslos y, si es larga, cae desde las rodillas.
  if (lap) for (let i = first, n = bareLegs ? upper.length : own; i < n; i++) { const p = upper[i], z1 = p.c[2] + p.axes[2][2], z0 = p.c[2] - p.axes[2][2]; if (p.kind !== 'tube' || p.group !== G.body) continue; if (o === 'ballet' && bareLegs) upper[i] = { ...p, c: add(p.c, [0, 0.8, 2.8]) }; else if (z1 > 0.5 && z0 < -3) { const [over, ...rest] = seated(p, -z0, !!pose.low, leg).map((q) => widen(q, 1, tall / deep)); upper[i] = over; if (!pose.tucked) upper.push(...rest); } }
  // La ropa se ensancha con el cuerpo; el cuello y lo que se lleva puesto, no.
  if (chestX !== 1 || deep !== 1) upper.forEach((p, i) => { if (p.group !== G.head) upper[i] = widen(p, chestX, deep); });
  carry(k, upper, top, chestX, deep);
  if (pose.laptop) { const y = 6 + (deep - 1) * 3, z = top - 1.4 - 4.6 * tall; upper.push(box([0, y, z], [4, 2.5, 0.3], (x, v, h) => (h > 0.5 && Math.abs(x) < 0.8 && v < 0.5 ? (Math.floor(x * 9 + 20) % 2 ? C.slate : C.grey) : C.silver), G.extra + 3), turn(box([0, y + 2.4, z + 2.6], [4, 0.28, 2.6], (x, v, h) => (v > 0 ? (Math.hypot(x * 1.4, h) < 0.24 ? C.white : '#9aa0b0') : Math.abs(x) < 0.86 && Math.abs(h) < 0.82 ? C.sky : C.coal), G.extra + 3), [0, y + 2.4, z], 0, 0.28)); }

  const sleeve = SLEEVE[o] ? SLEEVE[o]! : o === 'vest' ? C.bone : o === 'overalls' ? k.accent : BARE_ARMS.has(o) ? skin : o === 'varsity' || o === 'skirt' || o === 'pinafore' ? C.white : o === 'pirate' ? C.bone : k.main, short = SHORT.has(o), cuff = CUFF[o] ? CUFF[o]! : o === 'space' || o === 'jacket' || o === 'varsity' || o === 'raincoat' || o === 'pajama' || o === 'sailor' || o === 'hero' ? k.accent : o === 'suit' || o === 'tux' || o === 'santa' || o === 'mariachi' ? C.white : null, rest = pose.hands ?? REST, hands = lap ? (rest.map(([x, y, h]) => [x, y, h < -4.5 && y > 3 ? h + 2.2 : h]) as [V3, V3]) : rest;
  for (const s of [0, 1] as const) {
    const x = s ? 1 : -1, g = s ? G.armR : G.armL, a: V3 = [x * 4.7 * chestX, 0, top - 1.4], reach: V3 = [hands[s][0] - (hands[s][1] > 3 ? x * 4.7 * (chestX - 1) : 0), hands[s][1] + (hands[s][1] > 3 ? 3 * (deep - 1) : 0), hands[s][2] * tall], { mid, end } = joint(a, add(a, reach), 4.1 * tall, hands[s][2] > 2 ? [x * 0.8, -0.2, -0.5] : hands[s][1] > 3 ? [x * 0.3, -0.35, -0.88] : [x * 0.12, -0.96, -0.2]);
    const band: Paint = o === 'plaid' ? (bx, by, h) => plaid(k, Math.atan2(bx, by) * 0.5, h) : o === 'striped' ? (_x, _y, h) => (Math.floor((h + 1) * 2.6) % 2 ? k.accent : k.main) : sleeve, fat = o === 'hoodie' || o === 'zip' || o === 'varsity' || o === 'coat' || o === 'space' || o === 'raincoat' || o === 'santa' || o === 'pirate' || o === 'dino' || o === 'bomber' || o === 'firefighter' || o === 'trench' || o === 'knight' ? 1.85 * arm : 1.6 * arm;
    upper.push(ball(a, [fat + 0.15, fat + 0.15, fat + 0.1], o === 'dress' || o === 'gala' ? k.main : o === 'jacket' || o === 'leather' ? k.shade : sleeve, g), cloth(limb(a, mid, fat, short ? (_x, _y, h) => (h < 0.5 ? (o === 'jersey' && h > 0.2 ? k.accent : sleeve) : skin) : band, g, 0.98), short), ball(mid, [fat * 0.98, fat * 0.98, fat * 0.98], short ? skin : sleeve, g), cloth(limb(mid, end, short ? 1.25 * arm : fat * 0.98, short ? skin : (x2, y2, h) => (h > 0.72 && cuff ? cuff : typeof band === 'string' ? band : band(x2, y2, h)), g, o === 'kimono' ? 1.5 : o === 'karate' ? 1.25 : 0.94), short, true));
    // Mangas sueltas: nacen a mitad del brazo y se abren hasta la mano.
    if (o === 'diva') { const half: V3 = [a[0] + (mid[0] - a[0]) * 0.42, a[1] + (mid[1] - a[1]) * 0.42, a[2] + (mid[2] - a[2]) * 0.42]; upper.push(limb(half, mid, fat * 1.08, (_x, _y, h) => (h < -0.35 ? DIVA.glow : DIVA.cloth), g, 1.04), ball(mid, [fat * 1.1, fat * 1.1, fat * 1.1], DIVA.cloth, g), limb(mid, end, fat * (pose.sit ? 1.18 : 1.3), (u, v, h) => (h > 0.995 && Math.hypot(u, v) < 0.98 ? DIVA.dark : h > 0.66 ? DIVA.glow : lamps((Math.atan2(u, v) / TAU + 1) * 18, (h - 0.02) / 0.5) ? DIVA.lamp : DIVA.cloth), g, pose.sit ? 1.3 : 1.42)); }
    // Puño tejido.
    if (!short && o !== 'kimono' && o !== 'space' && o !== 'karate') { const c = cuff ?? sleeve, u: V3 = [end[0] - mid[0], end[1] - mid[1], end[2] - mid[2]], n = Math.hypot(...u) || 1; upper.push({ ...limb([end[0] - (u[0] / n) * 1.1, end[1] - (u[1] / n) * 1.1, end[2] - (u[2] / n) * 1.1], [end[0] + (u[0] / n) * 0.3, end[1] + (u[1] / n) * 0.3, end[2] + (u[2] / n) * 0.3], fat * 0.98, c, g), fold: ribs }); }
    const palm = add(end, [0, 0, end[2] > a[2] ? 0.7 : -0.5]); upper.push(ball(palm, [1.45, 1.6, 1.6], o === 'space' ? C.silver : skin, g + 20, { fold: (_x, y, h) => (y > 0.2 && h < 0.1 && Math.abs(Math.sin(y * 7)) < 0.3 ? -1 : 0) }));
    if (pose.held) { const { id, hand, left, tip, show, bit } = pose.held; if (hand === s ? show : bit) upper.push(...(hand === s ? inHand(id, palm, x, left, tip) : [morsel(id, palm)])); }
  }

  // ── Cabeza
  const skull: Part[] = [], H = HEAD - SHOULDER;
  skull.push(ball([0, 0, 0.2], [5.2, 4.8, 5], skin, G.head, { soft: 0 }), ball([0, 0.55, -2.2], [4.35, 4.05, 3], skin, G.head, { soft: 2.4 }), ball([0, 1.5, -3.4], [2.7, 2.6, 1.9], skin, G.head, { soft: 3.6 }));
  if (!['long', 'bob', 'afro', 'curly', 'wavy', 'dreads', 'curtain', 'shag', 'hime', 'longcurly', 'sidelong', 'flipbob'].includes(k.style)) for (const x of [-1, 1]) skull.push(ball([x * 5.3, -0.7, -1], [1, 1.5, 1.8], skin, G.head + 60, { fold: (_x, y, h) => (Math.hypot(y - 0.1, h) < 0.45 ? -2 : 0) }));
  const locks: Part[] = [], brim = BRIM[k.extra]; hairOf(k, locks); if (pose.sit) lift(locks); skull.push(...(brim ? locks.map((p) => under(p, brim)) : locks)); wear(k, skull); faceOf(k, pose, stamps);
  const headScale = 1.16;
  const neck: V3 = [0, 0, -3.5], up = (q: V3): V3 => [q[0], q[1], q[2] + top + H];
  // Los sellos de la cara acompañan los mismos giros que la cabeza.
  const probe = (at: V3, n: V3) => ball(at, n, C.ink, 0), place = (q: Part) => { const enlarged = widen(q, headScale, 1.12); const h = turn(enlarged, neck, pose.look ?? 0, pose.nod ?? 0, pose.tilt ?? 0), t = turn({ ...h, c: up(h.c) }, [0, 0, 0], pose.twist ?? 0, pose.lean ?? 0, pose.side ?? 0); return { ...t, c: add(t.c, hip) }; };
  // La falda cuelga de la cadera, no de los hombros: sigue a las piernas y se queda un poco atrás del vaivén.
  const hem = new Set(pose.sit || o === 'jersey' ? [] : upper.filter((p) => p.kind === 'tube' && p.group === G.body && p.c[2] - p.axes[2][2] < (bare ? -2.3 : -3.4)));
  if (hem.size) { const moved = follow([...hem], path, 1.95 * leg, pose); /* La parte de la pierna que tapa la tela no se dibuja: así no puede asomar. */ if (bare) { const edge = hip[2] + Math.min(...moved.map((p) => p.c[2] - p.axes[2][2])) + 2; parts.forEach((p, i) => { if (p.group === G.legL || p.group === G.legR) parts[i] = under(p, edge); }); } parts.push(...moved.map((q) => ({ ...q, c: add(q.c, hip) }))); }
  parts.push(...upper.filter((q) => !hem.has(q)).map((q) => { const t = turn(q, [0, 0, 0], pose.twist ?? 0, pose.lean ?? 0, pose.side ?? 0); return { ...t, c: add(t.c, hip) }; }), ...skull.map(place));
  /** Más esbelto: todo el muñeco un poco más angosto. */
  const slim = (p: Part) => widen(p, 0.9, 0.93);
  return { parts: parts.map(slim), stamps: stamps.map((s) => { const a = slim(place(probe(s.at, [1, 1, 1]))), b = slim(place(probe(add(s.at, s.n), [1, 1, 1]))); return { ...s, at: a.c, n: [b.c[0] - a.c[0], b.c[1] - a.c[1], b.c[2] - a.c[2]] }; }) };
}

/** Corre y ensancha una falda, de la cintura al ruedo, lo justo para que las piernas queden adentro. */
function follow(skirt: Part[], path: V3[], r: number, pose: Pose): Part[] {
  const low = (p: Part) => p.c[2] - p.axes[2][2], high = (p: Part) => p.c[2] + p.axes[2][2], top = Math.max(...skirt.map(high)), bottom = Math.min(...skirt.map(low)), depth = (z: number) => (top - z) / (top - bottom);
  /** Ancho que ya tiene la tela a esa altura: de la cintura de la primera vuelta al ruedo de la última. */
  const first = skirt.reduce((p, q) => (high(q) > high(p) ? q : p)), last = skirt.reduce((p, q) => (low(q) < low(p) ? q : p));
  const reach = (z: number, i: 0 | 1) => { const a = first.axes[i][i] * (first.taper ?? 1); return a + (last.axes[i][i] - a) * Math.min(1, Math.max(0, depth(z))); };
  const fit = (i: 0 | 1, lag: number, round: (p: V3, t: number) => number) => {
    let more = 0, less = 0, high = 0;
    for (const p of path) { const t = depth(p[2]); if (t < 0.12 || t > 1.04) continue; const /** Cerca de la cintura cuenta de a poco: si no, la falda daría saltos entre un cuadro y otro. */ soft = Math.min(1, (t - 0.12) / 0.3), w = reach(p[2], i) - r - (skirt.length > 1 ? 1.1 : 0.7), far = p[i] * round(p, t); more = Math.max(more, ((far - w) / t - lag) * soft); less = Math.max(less, ((-far - w) / t + lag) * soft); if (i) high = Math.max(high, ((far - w) * (1 - soft)) / Math.max(0.4, 1 - t)); }
    more = Math.min(more, 6); less = Math.min(less, 6); return { move: lag + (more - less) / 2, grow: (more + less) / 2, /** Al agacharse, el muslo empuja la tela ya desde la cintura. */ waist: Math.min(3.4, Math.max(0, high - 0.5)) / 2 };
  };
  const x = fit(0, (pose.sway ?? 0) * -0.3, () => 1.12);
  // La falda es redonda: una rodilla corrida al costado necesita más lugar adelante.
  const y = fit(1, (pose.lean ?? 0) * -3, (p, t) => { const u = (p[0] - x.move * t) / Math.max(1, reach(p[2], 0) + x.grow * t - r); return 1 / Math.sqrt(Math.max(0.25, 1 - u * u)); }), swirl = (pose.twist ?? 0) * 0.8 + (pose.spin ? 0.25 : 0), flare = pose.spin ? 1 : 0;
  return skirt.map((p) => {
    const a = Math.max(0, depth(high(p))), b = depth(low(p)), n = p.taper ?? 1, rx = p.axes[0][0] + (x.grow + flare) * b, ry = p.axes[1][1] + (y.grow + flare) * b + y.waist, half = p.axes[2][2], c = Math.cos(swirl), s = Math.sin(swirl), own = p.paint;
    return { ...p, c: [p.c[0] + (x.move * (a + b)) / 2, p.c[1] + (y.move * (a + b)) / 2 + y.waist, p.c[2]], axes: [[rx, 0, 0], [0, ry, 0], [(x.move * (a - b)) / 2, (y.move * (a - b)) / 2, half]], taper: (p.axes[0][0] * n + x.grow * a) / rx,
      // Los pliegues acompañan el giro de la cintura.
      paint: typeof own === 'string' || !swirl ? own : (u, v, w) => own(u * c - v * s, u * s + v * c, w) };
  });
}
/** Pliegues del tronco: dos trazos cortos en la cintura, del lado de la sombra. */
const creases = (x: number, y: number, z: number) => (y > 0 && x > 0.3 && [-0.5, -0.18].some((h, i) => Math.abs(z - h - (x - 0.3) * 0.45) < 0.05 && x > 0.42 + i * 0.16) ? -1 : 0);
/** Elástico: una franja más oscura. */
const ribs = (_x: number, _y: number, z: number) => (z > 0.72 ? -1 : 0);
/** Un solo pliegue en el codo o la rodilla. */
const cloth = (p: Part, bare: boolean, end = false): Part => (bare || end ? p : { ...p, fold: (x, y, z) => (y > 0 && x > -0.2 && Math.abs(z - 0.62 - x * 0.3) < 0.08 ? -1 : 0) });

/** Estampado del pecho: x al costado, y adelante, z de la cintura (-1) a los hombros (1). */
function clothes(k: Look): (x: number, y: number, z: number) => string {
  const { main: m, shade: d, accent: a, outfit: o, pants } = k, w = (x: number, n: number) => Math.abs(x) < n;
  return (x, y, z) => {
    const f = y > 0, belt = z < -0.72;
    switch (o) {
      case 'suit': if (f && z > -0.35 && w(x, 0.12 + (z + 0.35) * 0.3)) return w(x, 0.11) ? a : C.bone; if (f && z > -0.45 && w(x, 0.24 + (z + 0.4) * 0.34)) return d; return f && w(x - 0.02, 0.07) && z < -0.4 ? C.cream : f && x > 0.5 && x < 0.76 && z > 0.18 && z < 0.34 ? C.white : belt && y < 0 && w(x, 0.05) ? d : m;
      case 'tux': if (f && z > -0.5 && w(x, 0.2 + (z + 0.5) * 0.24)) return z > 0.66 && w(x, 0.36) ? a : w(x, 0.06) && Math.floor(z * 6) % 2 ? C.ink : C.white; return f && x > 0.5 && x < 0.72 && z > 0.3 && z < 0.52 ? C.coral : f && w(x, 0.5) && z > -0.4 ? d : m;
      case 'vest': if (f && z > 0.05 && w(x, 0.1 + z * 0.42)) return w(x, 0.12) ? a : C.bone; return w(x, 0.86) || z < 0.4 ? (f && w(x, 0.06) && z < 0 ? C.cream : f && !w(x, 0.4) && z > -0.4 && z < -0.24 ? d : m) : C.bone;
      case 'shirt': return f && w(x, 0.07) ? (Math.floor((z + 1) * 5) % 2 ? C.white : d) : f && z > 0.72 && w(x, 0.5) ? C.white : f && x < -0.3 && x > -0.7 && z > 0.1 && z < 0.42 ? d : m;
      case 'hoodie': return f && ((Math.abs(z + 0.12) < 0.035 && w(x, 0.42)) || (z < -0.12 && z > -0.68 && Math.abs(Math.abs(x) - 0.42 + (z + 0.12) * 0.5) < 0.05)) ? d : f && z > (x < 0 ? 0.34 : 0.14) && z < 0.86 && (w(x - 0.28, 0.07) || w(x + 0.28, 0.07)) ? a : m;
      case 'tee': return f && z > -0.3 && z < 0.45 && Math.hypot(x, (z - 0.08) * 0.8) < 0.36 ? (Math.hypot(x, (z - 0.08) * 0.8) < 0.16 ? m : a) : z > 0.86 && w(x, 0.5) ? d : m;
      case 'lab': return f && w(x, 0.3) ? (w(x, 0.08) ? d : a) : f && x > 0.4 && x < 0.74 && z > 0.1 && z < 0.4 ? (z > 0.32 ? C.red : d) : m;
      case 'jacket': return f && w(x, 0.28) ? a : f && w(x, 0.42) ? d : belt ? d : f && z > 0.05 && z < 0.2 && !w(x, 0.55) ? d : m;
      case 'leather': return f && w(x, 0.24) ? a : f && w(x, 0.32) ? C.silver : belt ? C.ink : f && z > 0.35 && w(x, 0.66) ? d : f && z > -0.3 && z < -0.18 ? C.silver : m;
      case 'plaid': return f && w(x, 0.3) ? (w(x, 0.24) ? C.white : d) : f && z > 0.78 && w(x, 0.5) ? d : plaid(k, x, z);
      case 'denim': return f && w(x, 0.05) ? C.silver : f && z > 0.12 && z < 0.44 && !w(x, 0.3) && w(x, 0.74) ? (z > 0.36 ? (w(Math.abs(x) - 0.52, 0.05) ? C.gold : d) : m) : f && Math.abs(z - 0.08) < 0.035 && !w(x, 0.3) ? d : belt ? d : f && w(x, 0.12) ? d : z > 0.8 && w(x, 0.5) ? a : m;
      case 'zip': return f && w(x, 0.055) ? (Math.floor((z + 1) * 8) % 2 ? C.silver : d) : f && z < -0.15 && z > -0.6 && Math.abs(Math.abs(x) - 0.5 + (z + 0.15) * 0.3) < 0.05 ? d : f && z > 0.3 && z < 0.84 && w(Math.abs(x) - 0.26, 0.05) ? a : m;
      case 'sweater': return belt ? d : z > 0.02 && z < 0.4 ? (z < 0.12 || z > 0.3 ? a : d) : z > 0.86 && w(x, 0.5) ? d : m;
      case 'varsity': return f && w(x, 0.06) ? (Math.floor((z + 1) * 5) % 2 ? C.white : d) : belt ? (Math.floor((z + 1) * 14) % 2 ? a : m) : f && Math.hypot(x - 0.46, z - 0.32) < 0.17 ? a : m;
      case 'overalls': return z < 0.1 ? (f && z > -0.5 && z < -0.05 && w(x, 0.42) ? k.shade : m) : (f && w(x, 0.62) && z < 0.5) || (Math.abs(Math.abs(x) - 0.5) < 0.13) ? (f && z > 0.32 && z < 0.5 && Math.abs(Math.abs(x) - 0.5) < 0.13 ? C.gold : m) : a;
      case 'striped': return Math.floor((z + 1) * 3.4) % 2 ? a : m;
      case 'jersey': return z > 0.86 && w(x, 0.5) ? C.white : !w(x, 0.88) ? a : (f ? z > -0.2 && z < 0.5 : z > -0.35 && z < 0.6) && (z > 0.3 ? w(x + 0.05, 0.26) : w(x - 0.16, 0.12)) ? C.white : m;
      case 'coat': return f && z > 0 && w(x, 0.1 + z * 0.4) ? a : z < -0.35 && z > -0.62 ? (f && w(x, 0.18) ? C.gold : d) : f && Math.abs(Math.abs(x) - 0.42) < 0.08 && Math.floor((z + 1) * 4) % 2 ? C.gold : m;
      case 'raincoat': return f && w(x, 0.08) ? d : f && w(x - 0.24, 0.07) && Math.floor((z + 1) * 3.5) % 2 ? C.ink : m;
      case 'kimono': return z < -0.5 ? a : f && Math.abs(x + z * 0.5 - 0.22) < 0.14 ? a : f && w(x, 0.2) && z > 0.5 ? k.skin[0] : m;
      case 'space': return f && w(x, 0.5) && z > -0.35 && z < 0.4 ? (z > 0.05 ? (x < -0.1 ? C.lime : x < 0.2 ? C.gold : C.coral) : C.slate) : z > 0.8 ? C.silver : belt ? a : m;
      case 'dress': return belt ? a : f && z > 0.55 && w(x, 0.34) ? k.skin[0] : f && z > 0.42 && w(x, 0.46) ? a : m;
      case 'pajama': return f && w(x, 0.05) ? (Math.floor((z + 1) * 4) % 2 ? C.white : d) : f && x > 0.3 && x < 0.68 && z > 0.1 && z < 0.44 ? (z > 0.36 ? a : d) : Math.floor((x + 1) * 6) % 3 ? m : mix(m, C.white, 0.45);
      case 'apron': return f && w(x, 0.6) && z < 0.5 ? (Math.abs(x) + Math.abs(z - 0.16) * 0.9 < 0.2 ? C.coral : z < -0.35 && z > -0.42 ? C.silver : C.bone) : (f && Math.abs(Math.abs(x) - 0.46) < 0.09) || (!f && z < -0.55) ? C.bone : m;
      case 'sailor': return f && z > 0.05 && w(x, (z - 0.05) * 0.62) ? (w(x, (z - 0.05) * 0.36) ? C.white : a) : f && z > -0.12 && z < 0.12 && w(x, 0.15) ? a : belt ? a : m;
      case 'karate': return z < -0.5 ? (f && w(x - 0.05, 0.12) ? mix(a, C.ink, 0.3) : a) : f && z > 0.3 && w(x, (z - 0.3) * 0.5) ? k.skin[0] : f && (Math.abs(x + z * 0.5 - 0.15) < 0.07 || (z > 0.1 && Math.abs(x - z * 0.5 + 0.15) < 0.07)) ? d : m;
      case 'santa': return z < -0.36 && z > -0.72 ? (f && w(x, 0.2) ? (w(x, 0.1) && z < -0.44 && z > -0.62 ? C.ink : C.gold) : C.ink) : f && w(x, 0.15) ? C.white : m;
      case 'pirate': return z < -0.55 ? (f && w(x, 0.16) ? C.gold : C.bark) : f && w(x, 0.36) ? (w(x, 0.34) ? (Math.floor((z + 1) * 4.6) % 2 ? C.coral : C.white) : a) : f && w(x, 0.46) ? d : m;
      case 'ninja': return z < -0.45 ? a : f && Math.abs(x + z * 0.55 - 0.2) < 0.08 ? a : f && z > 0.4 && w(x, 0.2) ? C.ink : f && x < -0.35 && Math.abs(z - 0.1 - x * 0.3) < 0.07 ? d : m;
      case 'mariachi': return f && w(x, 0.24) ? (w(x, 0.05) && Math.floor((z + 1) * 4) % 2 ? C.silver : C.white) : f && w(x, 0.32) ? C.gold : f && Math.abs(Math.abs(x) - 0.56) < 0.1 && Math.floor((z + 1) * 4) % 2 ? C.gold : belt ? C.gold : m;
      case 'gala': return belt ? a : f && z > 0.5 + Math.abs(Math.abs(x) - 0.3) * 0.7 ? k.skin[0] : Math.sin(x * 17 + z * 5) + Math.sin(z * 19 - x * 7) > 1.72 ? C.white : m;
      case 'hero': return belt ? C.gold : f && Math.abs(x) * 1.1 + Math.abs(z - 0.18) < 0.42 ? (Math.abs(x) * 1.1 + Math.abs(z - 0.18) < 0.3 ? (Math.abs(x + (z - 0.18) * 0.5) < 0.08 ? C.white : a) : C.gold) : m;
      case 'dino': return f && Math.hypot(x * 1.5, (z + 0.25) * 0.85) < 0.82 ? (Math.floor((z + 1) * 4) % 2 ? C.cream : '#ecd9a0') : Math.sin(x * 9 + 2) + Math.sin(z * 8) > 1.6 ? d : m;
      case 'tank': return z > 0.42 && (!w(x, 0.66) || (w(x, 0.32) && z > (f ? 0.5 : 0.72))) ? k.skin[0] : belt ? d : f && z > -0.25 && z < 0.1 ? a : m;
      case 'turtle': return belt ? d : Math.floor((x + 1) * 7) % 3 ? m : d;
      case 'hawaii': { if (f && w(x, 0.05)) return Math.floor((z + 1) * 5) % 2 ? C.white : d; const u = Math.atan2(x, y) * 1.9 + 20, v = z * 2.6 + 9, r = Math.floor(v), c = u + (r % 2) * 0.5, q = Math.hypot((c % 1) - 0.5, (v % 1) - 0.5); return q < 0.13 ? C.gold : q < 0.36 ? ((Math.floor(c) + r) % 2 ? C.white : a) : m; }
      case 'polo': return f && z > 0.3 && w(x, 0.09) ? (w(x, 0.04) && z > 0.46 && z < 0.6 ? C.ink : a) : f && x > 0.42 && x < 0.62 && z > 0.18 && z < 0.36 ? a : z > -0.35 && z < -0.12 ? a : m;
      case 'sundress': return z > 0.56 ? (Math.abs(Math.abs(x) - 0.46) < 0.09 ? m : k.skin[0]) : belt ? a : dots(x, y, z, 2.2, 2.4, 0.24) ? C.white : m;
      // Tejido acanalado: canales finos, cuello redondo y la tela arrugada en la cintura.
      case 'ribbed': { const neck = (f ? 0.5 : 0.7) + x * x * 1.5, arm = 0.94 - Math.max(0, z - 0.3) * 0.5; if (z > neck || (z > 0.3 && !w(x, arm))) return k.skin[0]; return z > neck - 0.13 || (z > 0.3 && !w(x, arm - 0.1)) ? d : f && [-0.1, -0.36, -0.6].some((h, i) => Math.abs(z - h - x * (i % 2 ? -0.14 : 0.14)) < 0.035 && (i % 2 ? x < 0.35 : x > -0.35)) ? mix(m, d, 0.75) : ((x + 1) * 6) % 1 < 0.36 ? mix(m, d, 0.28) : m; }
      case 'crop': return belt ? pants : z < -0.14 ? k.skin[0] : f && z > 0.72 && w(x, 0.36) ? k.skin[0] : f && Math.abs(x) + Math.abs(z - 0.3) < 0.2 ? a : m;
      case 'ruffle': return f && w(x, 0.06) ? (Math.floor((z + 1) * 5) % 2 ? C.white : d) : m;
      case 'cardigan': return f && w(x, 0.3) ? (z > 0.78 && w(x, 0.24) ? k.skin[0] : C.white) : f && w(x, 0.4) ? d : f && x < 0 && w(x, 0.5) && Math.floor((z + 1) * 4) % 2 ? a : f && z > -0.5 && z < -0.4 && !w(x, 0.5) ? d : m;
      // Chaleco de diva virtual: cuello en V y sisas con borde turquesa.
      case 'diva': { if (f && z > 0.8 + x * x * 0.3 && w(x, 0.3)) return k.skin[0]; return Math.abs(x) > 0.84 && z > 0.05 ? (Math.abs(x) > 0.92 ? DIVA.glow : DIVA.edge) : f && Math.abs(Math.abs(x) - 0.5 - z * 0.12) < 0.05 && z < 0.5 ? d : z > 0.02 && z < 0.24 ? mix(m, d, 0.45) : m; }
      // Blusa de fresa: cuello ancho y la fruta con dos hojas en el pecho.
      case 'berry': { if (z > (f ? 0.66 : 0.84) + x * x * 0.7) return k.skin[0]; if (z > (f ? 0.52 : 0.72) + x * x * 0.7) return mix(m, d, 0.5); if (!f) return m; const v = (z - 0.06) * 0.86, r = Math.abs(x) * 0.86; if (v > 0.2 && v < 0.42 && (r < 0.06 || (v < 0.3 && r < 0.17))) return BERRY.leaf; if (v <= 0.22 && v > -0.3 && r < 0.27 - Math.max(0, 0.02 - v) * 0.75) return (r > 0.08 && r < 0.17 && v > 0.02 && v < 0.12) || (r < 0.05 && v > -0.14 && v < -0.05) ? BERRY.pink : BERRY.hot; return Math.hypot((r - 0.47) * 1.1, (v - 0.04) * 1.4 - (r - 0.47) * 0.4) < 0.16 ? BERRY.leaf : m; }
      case 'polka': return belt ? a : f && z > 0.68 && w(x, 0.24) ? k.skin[0] : dots(x, y, z, 2, 2.4, 0.27) ? C.white : m;
      case 'pinafore': return z < 0.1 ? (belt ? d : m) : (f && w(x, 0.56) && z < 0.5) || Math.abs(Math.abs(x) - 0.5) < 0.13 ? (f && z > 0.32 && z < 0.5 && Math.abs(Math.abs(x) - 0.5) < 0.1 ? C.gold : m) : C.white;
      case 'princess': return belt ? C.gold : f && z > 0.6 && w(x, 0.56) ? k.skin[0] : f && z > 0.5 && w(x, 0.62) ? C.gold : f && w(x, 0.26) ? (Math.abs(((z * 2.6 + 9) % 1) - 0.5) < Math.abs(x) * 1.6 + 0.08 ? C.cream : C.gold) : m;
      case 'night': return z > 0.4 + x * 0.5 ? k.skin[0] : dots(x, y, z, 3, 4, 0.17) ? mix(m, C.white, 0.6) : belt ? d : m;
      case 'ballet': return z > 0.56 ? (Math.abs(Math.abs(x) - 0.46) < 0.08 ? m : k.skin[0]) : f && w(x, 0.05) ? mix(m, C.white, 0.5) : belt ? a : m;
      case 'cheer': return belt ? C.white : f && Math.abs(z - 0.1 - Math.abs(x) * 0.7) < 0.1 && w(x, 0.8) ? C.white : f && Math.abs(z - 0.36 - Math.abs(x) * 0.7) < 0.06 && w(x, 0.8) ? a : f && z > 0.76 && w(x, (z - 0.7) * 1.4) ? k.skin[0] : m;
      case 'fairy': return z > 0.5 - Math.abs(Math.sin(x * 5)) * 0.14 ? k.skin[0] : belt ? a : f && w(x, 0.07) ? a : m;
      case 'witch': return belt ? (f && w(x, 0.2) ? C.gold : C.ink) : f && z > -0.5 && w(x, 0.2) ? (Math.abs(((z * 2.6 + 9) % 1) - 0.5) < Math.abs(x) * 1.8 + 0.08 ? d : a) : m;
      case 'flamenco': return f && z > 0.55 && w(x, (z - 0.35) * 0.9) ? k.skin[0] : belt ? a : dots(x, y, z, 2.4, 2.4, 0.25) ? C.white : m;
      case 'linen': return f && z > 0.3 && w(x, (z - 0.3) * 0.62) ? k.skin[0] : f && w(x, 0.05) ? (Math.floor((z + 1) * 5) % 2 ? C.white : d) : Math.floor((x + 1) * 7) % 3 ? m : mix(m, C.white, 0.42);
      case 'basket': return z > 0.42 && (!w(x, 0.7) || (w(x, 0.32) && z > (f ? 0.52 : 0.74))) ? k.skin[0] : z > 0.36 && (!w(x, 0.6) || w(x, 0.42)) ? a : !w(x, 0.86) ? a : z > -0.4 && z < 0.22 && ((x > -0.4 && x < -0.24) || (Math.abs(x - 0.18) < 0.24 && (Math.abs(x - 0.18) > 0.1 || z > 0.08 || z < -0.26))) ? C.white : m;
      case 'henley': return belt ? d : f && z > 0.16 && w(x, 0.13) ? (w(x, 0.045) && Math.floor((z + 1) * 7) % 2 ? C.ink : d) : z > 0.84 && w(x, 0.5) ? d : Math.floor((x + 1) * 8) % 4 ? m : mix(m, d, 0.4);
      case 'bomber': return f && w(x, 0.05) ? C.silver : f && w(x, 0.1) ? d : belt ? (Math.floor((x + 1) * 9) % 2 ? d : mix(d, C.ink, 0.3)) : f && Math.abs(z + 0.28 - Math.abs(x) * 0.5) < 0.05 && !w(x, 0.34) ? d : f && x > 0.36 && x < 0.66 && z > 0.24 && z < 0.4 ? a : m;
      case 'argyle': { if (f && z > 0.22 && w(x, (z - 0.22) * 0.62)) return C.bone; if (f && z > 0.12 && w(x, (z - 0.08) * 0.72)) return d; if (belt) return d; const u = Math.abs(((x * 1.5 + 9) % 1) - 0.5), v = Math.abs(((z * 1.25 + 9.3) % 1) - 0.5); return Math.abs(u + v - 0.5) < 0.05 ? C.white : u + v < 0.36 ? a : m; }
      case 'blazer': if (f && z > -0.45 && w(x, 0.16 + (z + 0.45) * 0.3)) return z > 0.82 && w(x, 0.3) ? k.skin[0] : C.white; return f && z > -0.5 && w(x, 0.28 + (z + 0.45) * 0.34) ? d : f && w(x - 0.05, 0.06) && Math.abs(z + 0.62) < 0.08 ? C.gold : f && x > 0.52 && x < 0.76 && z > 0.14 && z < 0.28 ? a : m;
      case 'offshoulder': return z > 0.4 ? k.skin[0] : belt ? d : m;
      case 'wrap': return belt ? a : f && z > 0.24 && w(x, (z - 0.24) * 0.6) ? k.skin[0] : f && Math.abs(x + 0.02 + z * 0.42) < 0.05 && z < 0.4 ? d : dots(x, y, z, 2.6, 3, 0.2) ? mix(m, C.white, 0.7) : m;
      case 'knit': return belt ? a : Math.floor((x + 1) * 8) % 3 ? m : d;
      case 'halter': return z > 0.16 ? (f ? (w(x, 0.86 - (z - 0.16) * 0.78) ? (w(x, 0.78 - (z - 0.16) * 0.78) ? (z > 0.66 && w(x, 0.2) ? k.skin[0] : m) : d) : k.skin[0]) : k.skin[0]) : belt ? d : m;
      case 'peasant': { if (f ? z > 0.62 && w(x, 0.62) : z > 0.8) return k.skin[0]; const u = Math.atan2(x, y) * 2.4 + 20, r = Math.hypot((u % 1) - 0.5, (z - 0.4) * 2.6); return f && z > 0.2 && z < 0.6 && r < 0.42 ? (r < 0.17 ? C.gold : a) : z > 0.54 ? a : belt ? d : m; }
      case 'jumpsuit': return belt ? (f && w(x, 0.16) ? C.gold : a) : f && z > 0.3 && w(x, (z - 0.3) * 0.62) ? k.skin[0] : f && z > 0.2 && w(x, (z - 0.2) * 0.72) ? d : m;
      case 'romper': return belt ? a : z > 0.56 ? (Math.abs(Math.abs(x) - 0.44) < 0.16 ? m : k.skin[0]) : f && w(x, 0.05) ? (Math.floor((z + 1) * 6) % 2 ? C.white : d) : dots(x, y, z, 2.4, 2.8, 0.18) ? C.white : m;
      case 'bowblouse': return belt ? d : f && w(x, 0.05) ? (Math.floor((z + 1) * 5) % 2 ? C.white : d) : m;
      case 'denimdress': return belt ? (f && w(x, 0.14) ? C.gold : '#7c5540') : f && z > 0.6 && w(x, (z - 0.5) * 0.7) ? k.skin[0] : f && w(x, 0.05) ? (Math.floor((z + 1) * 5) % 2 ? C.gold : d) : f && z > 0.08 && z < 0.4 && !w(x, 0.3) && w(x, 0.7) ? (z > 0.32 ? d : mix(m, d, 0.35)) : m;
      case 'guayabera': return f && w(x, 0.05) ? (Math.floor((z + 1) * 5) % 2 ? C.silver : d) : [0.34, 0.44, 0.54].some((v) => Math.abs(Math.abs(x) - v) < 0.03) ? d : f && !w(x, 0.28) && w(x, 0.6) && Math.abs(z - 0.24) < 0.04 ? a : m;
      case 'ivory': if (f && z > -0.5 && w(x, 0.2 + (z + 0.5) * 0.24)) return z > 0.66 && w(x, 0.36) ? C.ink : w(x, 0.06) && Math.floor(z * 6) % 2 ? C.ink : C.white; return f && x > 0.5 && x < 0.74 && z > 0.26 && z < 0.5 ? a : f && w(x, 0.5) && z > -0.4 ? d : m;
      case 'ranger': return belt ? (f && w(x, 0.17) ? C.gold : '#4a2f26') : f && w(x, 0.34) ? (w(x, 0.05) && Math.floor((z + 1) * 5) % 2 ? C.wood : '#e2cfa8') : f && w(x, 0.4) ? d : f && x < -0.44 && Math.abs(x + 0.6) + Math.abs(z - 0.24) < 0.17 ? C.gold : m;
      case 'knight': return belt ? (f && w(x, 0.15) ? C.gold : '#5e3428') : w(x, 0.62) ? (Math.abs(x) > 0.54 ? C.gold : f && ((w(x, 0.08) && z > -0.4 && z < 0.5) || (Math.abs(z - 0.16) < 0.09 && w(x, 0.3))) ? C.white : a) : Math.floor((z + 1) * 5) % 2 ? m : d;
      case 'prince': return belt ? C.gold : f && Math.abs(x + z * 0.62 - 0.06) < 0.15 ? (Math.abs(x + z * 0.62 - 0.06) > 0.1 ? C.gold : a) : f && Math.abs(Math.abs(x) - 0.3) < 0.06 && Math.floor((z + 1) * 4.5) % 2 ? C.gold : m;
      case 'firefighter': return Math.abs(z + 0.3) < 0.15 || Math.abs(z - 0.42) < 0.13 ? (Math.abs(z + 0.3) < 0.06 || Math.abs(z - 0.42) < 0.05 ? C.silver : C.lime) : f && w(x, 0.07) ? (Math.floor((z + 1) * 5) % 2 ? C.gold : d) : m;
      case 'scrubs': return f && z > 0.42 && w(x, (z - 0.42) * 0.72) ? k.skin[0] : f && z > 0.3 && w(x, (z - 0.28) * 0.8) ? d : f && x > 0.3 && x < 0.68 && z > -0.06 && z < 0.24 ? (z > 0.17 ? C.white : d) : belt ? d : m;
      case 'racer': return f && w(x, 0.05) ? C.silver : belt ? a : Math.abs(Math.abs(x) - 0.62) < 0.1 ? C.white : z > 0.2 && z < 0.44 && w(x, 0.5) ? (f ? (x < 0 ? C.white : a) : Math.floor((x + 1) * 7) % 2 === (z > 0.32 ? 1 : 0) ? C.ink : C.white) : m;
      case 'trench': return belt ? (f && w(x, 0.16) ? C.gold : '#7d5c38') : f && z > 0.32 && w(x, (z - 0.32) * 0.6) ? a : f && z > 0.1 && w(x, 0.1 + (z - 0.1) * 0.7) ? d : f && Math.abs(Math.abs(x) - 0.34) < 0.06 && Math.floor((z + 1) * 4) % 2 ? C.bark : f && w(x - 0.14, 0.03) ? d : m;
      case 'bee': return Math.floor((z + 1) * 2.9 + 0.4) % 2 ? m : '#37344a';
      case 'samurai': return belt ? a : f && z > 0.6 && w(x, (z - 0.4) * 0.6) ? '#3a3852' : (((z + 1) * 3) % 1) < 0.24 ? C.gold : Math.floor((x + 1) * 9) % 3 ? m : d;
      case 'mermaid': { if (z > 0.46 - Math.abs(Math.sin(x * 4)) * 0.1) return k.skin[0]; if (z > -0.12) return Math.abs(Math.sin(x * 14)) < 0.3 ? mix(a, C.ink, 0.25) : a; return belt ? C.gold : scales(x, y, z, 2.4) ? d : m; }
      case 'bride': return z > 0.48 - Math.abs(Math.sin(x * 5)) * 0.1 ? k.skin[0] : belt ? a : dots(x, y, z, 3, 3.4, 0.2) ? d : m;
      case 'qipao': return belt ? m : f && Math.abs(x - 0.55 + (0.9 - z) * 0.55) < 0.05 && z > 0.2 ? C.gold : z > 0.9 ? C.gold : dots(x, y, z, 1.7, 2.1, 0.2) ? C.gold : m;
      case 'greek': return z > 0.34 - x * 0.62 ? k.skin[0] : z > 0.24 - x * 0.62 ? C.gold : belt ? C.gold : f && Math.abs(((x * 2.4 + z * 1.5 + 9) % 1) - 0.5) < 0.1 ? d : m;
      case 'folk': { if (f && z > 0.66 && w(x, 0.4)) return k.skin[0]; if (belt) return a; const r = Math.hypot(Math.abs(x) - 0.34, z - 0.22); return f && r < 0.24 ? (r < 0.1 ? C.gold : C.coral) : f && Math.hypot(x, z + 0.24) < 0.17 ? C.pink : f && Math.abs(Math.abs(x) - 0.3) < 0.07 && z < -0.05 ? C.leaf : m; }
      case 'gothic': return z > 0.78 && w(x, 0.5) ? a : f && z > -0.72 && w(x, 0.26) ? (w(x, 0.2) ? (Math.abs(((z * 2.6 + 9) % 1) - 0.5) < Math.abs(x) * 1.8 + 0.08 ? mix(a, C.ink, 0.45) : a) : C.silver) : belt ? C.ink : m;
      case 'sequin': return z > 0.52 ? (Math.abs(Math.abs(x) - 0.44) < 0.09 ? m : k.skin[0]) : belt ? mix(d, C.ink, 0.2) : glitter(m, d, x, y, z, 5);
      case 'quince': return z > 0.46 - Math.abs(Math.sin(x * 4)) * 0.12 ? k.skin[0] : belt ? C.gold : f && w(x, 0.3) ? (dots(x, y, z, 5, 4, 0.22) ? C.white : mix(m, C.white, 0.45)) : m;
      case 'sari': return f ? (x > -0.62 + z * 0.75 && x < 0.1 + z * 0.75 ? (Math.abs(x + 0.56 - z * 0.75) < 0.09 ? C.gold : a) : z > 0.62 && w(x, 0.42) ? k.skin[0] : z < -0.2 && z > -0.62 ? k.skin[0] : m) : z > -0.1 && x > -0.2 ? a : z < -0.2 && z > -0.62 ? k.skin[0] : m;
      case 'skirt': return belt ? d : f && w(x, 0.06) && z < 0.5 ? (Math.floor((z + 1) * 4) % 2 ? C.silver : C.white) : C.white;
      default: return belt && o !== 'poncho' ? pants : m;
    }
  };
}
/** El calzado de un pie. `at` = tobillo. */
function shoeOf(k: Look, at: V3, g: number, leg: number, skin: string): Part[] {
  const c = k.shoes, t = k.shoe, pump = t === 'heel' || t === 'flat', white = c === C.white, boot = t === 'boot' || t === 'tall' || t === 'fur', cap = t === 'high' || t === 'skate' ? '#e6e4e8' : white ? '#e6e4e8' : c, lace = white ? '#c3c6d4' : C.silver, sole = t === 'mary' ? BERRY.deep : t === 'stage' ? DIVA.glow : pump ? mix(c, C.ink, 0.35) : t === 'sandal' ? '#5e3428' : t === 'slipper' ? '#e6e4e8' : white || t === 'high' ? '#b3b7ca' : boot ? c : C.ink;
  const seams = (x: number, y: number, h: number) => (t !== 'sneaker' && t !== 'high' ? 0 : h > -0.42 && Math.abs(y - 0.58) < 0.06 ? -2 : 0);
  const paint: Paint = t === 'stage' ? (_x, y, h) => (h < -0.45 ? DIVA.edge : y > 0.5 && h > 0.25 ? '#5a5666' : c) : t === 'mary' ? (x, y, h) => (h > -0.2 && y > -0.02 && y < 0.2 ? BERRY.leaf : h > -0.05 && y >= 0.2 && y < 0.48 && Math.abs(x) < 0.68 ? C.white : h > 0.2 && y > 0.6 && Math.abs(x + 0.2) < 0.25 ? BERRY.pink : c) : pump ? (x, y, h) => (h > -0.1 && y < 0.36 && y > -0.75 && Math.abs(x) < 0.86 ? skin : c) : t === 'duo' ? (_x, y) => (y > 0.42 || y < -0.45 ? c : C.white) : boot || t === 'formal' ? (_x, y) => (t === 'formal' && Math.abs(y - 0.45) < 0.06 ? C.ink : c) : t === 'slipper' ? (_x, y, h) => (y < -0.2 && h > 0.1 ? skin : c) : t === 'sandal' ? (x, y, h) => (Math.abs(y - 0.3) < 0.16 || (h > 0.1 && Math.abs(x) < 0.16 && y > 0.3) || Math.abs(y + 0.55) < 0.14 ? c : skin)
    : (x, y, h) => (y > 0.62 ? cap : h > 0.3 && Math.abs(x) < 0.5 && y > -0.1 && Math.floor((y + 1) * 7) % 2 ? lace : c);
  const w = (t === 'slipper' ? 1.1 : t === 'formal' || t === 'duo' ? 0.93 : pump ? 0.86 : 1) * (1 + (leg - 1) * 0.5), out = [ball(add(at, [0, 1.15, -0.35]), [2.12 * w, t === 'formal' || t === 'duo' ? 3.4 : pump ? 3 : 3.15, t === 'slipper' ? 1.8 : 1.6], paint, g, { flat: true, fold: seams })];
  if (t === 'skate') for (const y of [-0.7, 2.9]) out.push(ball(add(at, [0, y, -1.15]), [1.5, 1.05, 1.05], (x, u, v) => (Math.hypot(u, v) < 0.45 ? C.white : C.coral), g + 2));
  else if (t === 'heel') out.push(ball(add(at, [0, 2.5, -1.2]), [1.7, 1.8, 0.5], sole, g), limb(add(at, [0, -1.2, -0.3]), add(at, [0, -1.5, -1.7]), 0.85, sole, g + 1, 0.6));
  else out.push({ ...column(0, 0, -0.45, 0.45, 2.17 * w, 3.35, sole, g), c: add(at, [0, 1.15, -1.25]) });
  if (t === 'tall') out.push(limb(add(at, [0, 0.3, 4.6]), add(at, [0, 0, 2]), 2.3 * leg, (_x, _y, h) => (h < -0.7 ? mix(c, C.ink, 0.3) : c), g));
  if (t === 'stage') out.push(limb(add(at, [0, 0, 2.7]), at, 2.15 * leg, (_x, _y, h) => (h < -0.7 ? '#5a5666' : c), g), ball(add(at, [0, 2 * leg, 1.5]), [0.75, 0.5, 0.85], DIVA.glow, g));
  if (t === 'fur') out.push(ball(add(at, [0, 0, 3]), [2.75 * leg, 2.75 * leg, 1.2], (x, y, z) => (Math.sin(x * 11) + Math.sin(y * 11) + z > 1.5 ? C.silver : C.white), g + 1));
  if (boot) out.push(limb(add(at, [0, 0, 2.6]), at, 2.05 * leg, c, g));
  if (t === 'high' || t === 'skate') out.push(limb(add(at, [0, 0, 2]), at, 2.05 * leg, (_x, y, h) => (h < -0.55 ? '#e6e4e8' : y > 0.5 && Math.floor((h + 1) * 4) % 2 ? lace : c), g));
  // Pantuflas de conejo.
  if (t === 'slipper') for (const x of [-0.8, 0.8]) out.push(limb(add(at, [x, 2.6, 0.7]), add(at, [x * 1.5, 1.7, 3]), 0.62, C.white, g + 1, 0.7));
  return out;
}

/** Cuadros: dos rayas que se cruzan. */
const plaid = (k: Look, x: number, z: number) => { const a = Math.abs(((x * 2 + 9) % 1) - 0.5) < 0.17, b = Math.abs(((z * 2 + 9) % 1) - 0.5) < 0.17; return a && b ? mix(k.shade, '#1a1423', 0.45) : a || b ? k.shade : Math.abs(((z * 2 + 9) % 1)) < 0.09 ? k.accent : k.main; };
/** Falda suelta, para combinar con cualquier prenda. */
const slipOf = (k: Look, lap = false): Part[] => (k.cut === 'tiers' ? ruffles(k, lap) : k.cut !== 'skirt' ? [flowing(k, lap)] : [column(0, 0, -4.2, 1, 6, 5, (x, y, z) => (z > 0.82 ? k.pantsDark : z < -0.84 ? k.pantsDark : (Math.atan2(y, x) * 4 + 30) % 1 < 0.2 ? k.pantsDark : k.pants), G.body, { taper: 0.64 })]);
/** Faldas de una pieza: a cuadros, larga, de tul y floreada. */
function flowing({ cut, pants: m, pantsDark: d }: Look, lap = false): Part {
  if (cut === 'tartan') return tier(-4, 1, 6.2, (x, y, z) => { const u = Math.atan2(y, x) * 3 + 30, a = u % 1 < 0.2, b = Math.abs(z + 0.45) < 0.1 || Math.abs(z - 0.2) < 0.1; return z > 0.84 ? d : a && b ? C.ink : Math.abs((u % 1) - 0.6) < 0.05 || Math.abs(z + 0.12) < 0.04 ? C.cream : a || b ? d : m; }, 0.62);
  if (cut === 'tulle') return tier(-5.2, 1, 7.4, (x, y, z) => (z > 0.8 ? d : z < -1 + Math.abs(Math.sin(Math.atan2(y, x) * 5)) * 0.14 ? null : pleat(x, y, 5, 0.18) ? mix(m, d, 0.6) : dots(x, y, z, 2.6, 2.2, 0.12) ? C.white : z < -0.3 ? mix(m, C.white, 0.4) : m), 0.48);
  if (cut === 'bloom') return tier(-7.2, 1, 6.6, (x, y, z) => { if (z > 0.86 || z < -0.93) return d; const v = z * 2.8 + 9, u = Math.atan2(x, y) * 1.9 + 20 + (Math.floor(v) % 2) * 0.5, r = Math.hypot((u % 1) - 0.5, (v % 1) - 0.5); return r < 0.12 ? C.gold : r < 0.32 ? (Math.floor(u) % 2 ? C.pink : C.white) : pleat(x, y, 3, 0.1) ? d : m; }, 0.56);
  if (cut === 'berry') return tier(-4.5, 1, 7.4, (x, y, z) => { const t = Math.atan2(x, y); return z > 0.7 ? mix(m, C.white, 0.18) : z > 0.6 ? BERRY.deep : z < -1 + (1 + Math.sin(t * 6)) * 0.05 ? null : dots(x, y, z, 1.9, 2.1, 0.17) ? BERRY.deep : z < -0.86 ? d : (t * 1.9 + 20) % 1 < 0.17 ? mix(m, d, 0.6) : m; }, 0.5);
  if (cut === 'diva') return tier(/* Sentada, la tela llega hasta las rodillas. */ lap ? -4.9 : -3.5, 1, 7, (x, y, z) => { const t = Math.atan2(x, y) / TAU + 1, p = (t * 9 + 0.5) % 1; return z > 0.74 ? d : z < -0.72 ? (p < 0.12 ? DIVA.edge : DIVA.glow) : p < 0.14 ? d : Math.floor(t * 9 + 0.5) % 2 && lamps(Math.max(0, (p - 0.3) / 0.13) + (p < 0.3 || p > 0.95 ? 5 : 0), (z + 0.62) / 0.42) ? DIVA.lamp : m; }, 0.54);
  return tier(-7.4, 1, 6, (x, y, z) => (z > 0.86 || z < -0.95 || pleat(x, y, 3, 0.16) ? d : m), 0.62);
}
/** Tela del pantalón cuando no es lisa. */
function fabric({ cut, pants: m, pantsDark: d }: Look): Paint {
  if (cut === 'formal') return (x, y) => (y > 0.3 && Math.abs(x) < 0.12 ? d : m);
  if (cut === 'camo') return (x, y, z) => { const n = Math.sin(x * 4 + z * 3) + Math.sin(z * 6 - y * 3) + Math.sin(x * 3 - y * 5); return n > 1.1 ? '#8a5f42' : n > 0.35 ? d : n < -1.2 ? '#a9ad78' : m; };
  if (cut === 'checks') return (x, y, z) => { const a = Math.abs(((Math.atan2(x, y) * 1.6 + 9) % 1) - 0.5) < 0.16, b = Math.abs(((z * 1.8 + 9) % 1) - 0.5) < 0.16; return a && b ? d : a || b ? mix(m, d, 0.55) : m; };
  if (cut === 'shine') return (x, y) => (Math.abs(x + 0.35) < 0.13 && y > 0 ? mix(m, C.white, 0.5) : m);
  if (cut === 'pin') return (x, y) => ((Math.atan2(x, y) * 2.2 + 20) % 1 < 0.3 ? d : m);
  return m;
}
/** Escamas, y lentejuelas que brillan salteado. */
const scales = (x: number, y: number, z: number, n: number) => { const v = z * n * 1.5 + 30, u = Math.atan2(x, y) * n + 20 + (Math.floor(v) % 2) * 0.5; return Math.abs(Math.hypot((u % 1) - 0.5, 1 - (v % 1)) - 0.62) < 0.14; };
const glitter = (m: string, d: string, x: number, y: number, z: number, n: number) => { const i = Math.floor(Math.atan2(x, y) * n + 40), j = Math.floor(z * n + 40), r = (i * 7 + j * 13 + i * j) % 9; return r === 0 ? C.white : r < 3 ? mix(m, C.white, 0.45) : r < 5 ? d : m; };
/** Falda de dos volados, con la cintura fruncida. Sentada es una sola pieza, que se dobla entera. */
function ruffles(k: Look, lap: boolean): Part[] {
  const { pants: m, pantsDark: d } = k, line = mix(d, '#6e5a58', 0.45), soft = mix(m, d, 0.55);
  /** Pliegues desparejos, como de tela suelta. */
  const fall = (x: number, y: number, at: number) => { const u = (Math.atan2(x, y) * 2.6 + 20 + at) % 1; return u < 0.16 ? d : u < 0.4 ? soft : m; };
  const waist: Paint = (x, _y, z) => (Math.abs(((z * 1.7 + x * x * 0.5 + 9) % 1) - 0.5) < 0.16 ? soft : m);
  if (lap) return [column(0, 0, -4.4, 1, 6.2, 5.2, (x, y, z) => (z < -0.9 || (z < -0.16 && z > -0.26) ? d : z < -0.2 ? fall(x, y, z < -0.5 ? 0.3 : 0) : waist(x, y, z)), G.body, { taper: 0.66 })];
  return [column(0, 0, -1.6, 1, 4.9, 4, waist, G.body, { taper: 0.84 }), column(0, 0, -4.5, -2, 6.6, 5.6, (x, y, z) => (z < -0.78 ? line : fall(x, y, 0.3)), G.body, { taper: 0.84 }), column(0, 0, -2.9, -0.7, 6.2, 5.2, (x, y, z) => (z < -0.74 ? line : fall(x, y, 0)), G.body, { taper: 0.76 })];
}
/** La misma falda con la persona sentada: el ruedo va hacia las rodillas, y lo que sobra cuelga por delante. `long` = cuánto mide. */
function seated(p: Part, long: number, low: boolean, leg: number): Part[] {
  const y0 = -2.4, y1 = Math.min(low ? 9.5 : 7, long + 1.8), hang = !low && long > 5.5, paint = p.paint as Exclude<Paint, string>;
  const out: Part[] = [{ ...p, c: [0, (y0 + y1) / 2, 0.35], axes: [[5.3, 0, 0], [0, 0, 2.75 * leg + (leg > 1 ? 0.3 : 0)], [0, (y0 - y1) / 2, 0]], taper: 0.86, paint: hang ? (x, y, z) => paint(x, y, Math.max(-0.1, z * 0.6 + 0.3)) : /* La tela que cae sobre las rodillas: lisa, con el ruedo en la orilla. */ (x, y, z) => (z > -0.995 ? paint(x, y, Math.max(-0.6, z)) : y < -0.55 || Math.hypot(x, y) > 0.88 ? paint(x, y, -0.93) ?? paint(x, y, -0.3) : paint(x, y, -0.3 + y * 0.3)) }];
  if (hang) out.push(column(0, 5, 3 - long, 1.6, 5.4, 2.5, (x, y, z) => paint(x, y, z * 0.5 - 0.5), G.body, { taper: 0.96 }));
  return out;
}
/** Una vuelta de falda: de `lo` a `hi`, con ese ancho abajo. */
const tier = (lo: number, hi: number, r: number, paint: Paint, taper: number) => column(0, 0, lo, hi, r, r * 0.86, paint, G.body, { taper });
/** Pliegue de la tela, según el ángulo. */
const pleat = (x: number, y: number, n = 4, w = 0.22) => (Math.atan2(y, x) * n + 30) % 1 < w;
/** Motitas repartidas alrededor. */
const dots = (x: number, y: number, z: number, n: number, m: number, r: number) => { const v = z * m + 9, u = Math.atan2(x, y) * n + 20 + (Math.floor(v) % 2) * 0.5; return Math.hypot((u % 1) - 0.5, (v % 1) - 0.5) < r; };
/** Lo que cuelga o sobresale de la ropa. */
function dress(k: Look, out: Part[], top: number, lap = false) {
  const { main: m, shade: d, accent: a, outfit: o } = k, open = (x: number, y: number) => y > 0 && Math.abs(x) < 0.14;
  if (o === 'dress') out.push(column(0, 0, -5, 1, 6.6, 5.6, (x, y, z) => (z < -0.74 ? a : (Math.atan2(y, x) * 5 + 30) % 2 < 0.35 ? d : m), G.body, { taper: 0.56 }));
  if (o === 'lab' || o === 'coat' || o === 'raincoat') out.push(column(0, 0, o === 'coat' ? -5 : -4, 1, 5, 4.1, (x, y, z) => (open(x, y) ? null : z < -0.8 ? d : y > 0 && Math.abs(Math.abs(x) - 0.62) < 0.16 && z > 0.05 && z < 0.24 ? d : m), G.body, { taper: 0.84 }));
  if (o === 'kimono') out.push(column(0, 0, -3.6, 0.6, 5, 4, (x, y, z) => (y > 0 && Math.abs(x - 0.16) < 0.09 ? d : z < -0.8 ? a : m), G.body, { taper: 0.82 }), box([0.6, 3.3, -1], [0.7, 0.4, 1.6], a, G.extra));
  if (o === 'hoodie' || o === 'zip' || o === 'jacket' || o === 'varsity' || o === 'sweater' || o === 'denim') out.push(column(0, 0, -1.9, -0.1, 4.45, 3.45, o === 'hoodie' || o === 'zip' ? m : o === 'varsity' ? a : d, G.body, { fold: ribs }));
  if (o === 'plaid') out.push(column(0, 0, -2.4, 0.6, 4.5, 3.5, (x, y, z) => (y > 0 && Math.abs(x) < 0.3 ? null : plaid(k, x, z * 0.4 - 0.9)), G.body, { taper: 0.94 }));
  if (o === 'suit' || o === 'tux') out.push(column(0, 0, -2, 0.6, 4.5, 3.5, (x, y) => (open(x, y) ? null : m), G.body, { taper: 0.94 }));
  if (o === 'poncho') out.push(column(0, 0, -1.6, top + 0.2, 7.2, 5, (_x, _y, z) => (z < -0.86 ? d : (z > -0.62 && z < -0.44) || (z > -0.1 && z < 0.06) ? a : z > -0.4 && z < -0.18 ? C.cream : m), G.extra, { taper: 0.42 }));
  if (o === 'skirt') out.push(column(0, 0, -3.8, 1, 6.2, 5.2, (x, y, z) => (z < -0.78 ? a : (Math.atan2(y, x) * 4 + 30) % 1 < 0.22 ? d : m), G.body, { taper: 0.62 }), ball([-1.2, 2.9, top - 0.8], [1.2, 0.6, 0.9], m, G.extra), ball([1.2, 2.9, top - 0.8], [1.2, 0.6, 0.9], m, G.extra));
  if (o === 'gala') out.push(column(0, 0, -6.2, 1, 7.4, 6.4, (x, y, z) => (z < -0.86 ? a : (Math.atan2(y, x) * 4 + 30) % 1.6 < 0.24 ? d : Math.sin(Math.atan2(y, x) * 11) + Math.sin(z * 13) > 1.75 ? C.white : m), G.body, { taper: 0.5 }));
  if (o === 'sundress') out.push(tier(-4.8, 1, 6.4, (x, y, z) => (z < -0.84 ? a : dots(x, y, z, 2.2, 1.8, 0.24) ? C.white : pleat(x, y, 3, 0.14) ? d : m), 0.6));
  if (o === 'polka') out.push(tier(-4.6, 1, 6.6, (x, y, z) => (z < -0.86 ? d : dots(x, y, z, 2, 1.7, 0.27) ? C.white : m), 0.58), column(0, 0, top - 0.7, top + 0.7, 3.1, 2.8, (x, y) => (y > 0.3 && Math.abs(x) < 0.3 ? null : C.white), G.back, { taper: 0.82 }));
  if (o === 'pinafore') out.push(tier(-4.4, 1, 6.1, (x, y, z) => (z < -0.82 ? d : pleat(x, y, 3, 0.16) ? d : m), 0.64), column(0, 0, top - 0.7, top + 0.8, 2.9, 2.6, (x, y) => (y > 0.25 && Math.abs(x) < 0.35 ? null : C.white), G.back, { taper: 0.8 }));
  if (o === 'princess') { out.push(tier(-7.4, 1, 8, (x, y, z) => (z < -0.88 ? C.gold : y > 0 && Math.abs(x) < 0.2 - z * 0.12 ? (Math.abs(x) > 0.15 - z * 0.12 ? C.gold : C.cream) : pleat(x, y, 3, 0.15) ? d : m), 0.46)); for (const x of [-1, 1]) out.push(ball([x * 4.9, 0, top - 1.2], [2.3, 2.3, 2], (_x, _y, z) => (z < -0.55 ? C.gold : m), G.extra)); }
  if (o === 'night') out.push(tier(-7.6, 1, 5, (x, y, z) => (y > 0 && z < -0.1 && x > 0.3 && x < 0.34 - (z + 0.1) * 0.35 ? k.skin[0] : dots(x, y, z, 3, 4, 0.16) ? mix(m, C.white, 0.6) : z < -0.9 ? d : m), 0.84));
  if (o === 'ballet') out.push(tier(-1.6, -0.9, 8, (x, y) => (pleat(x, y, 4, 0.2) ? m : mix(m, C.white, 0.6)), 0.92), tier(-1, 0, 7.2, (x, y) => (pleat(x, y, 4, 0.25) ? m : mix(m, C.white, 0.4)), 0.7), ball([0, 3.1, 0.4], [1, 0.5, 0.7], a, G.extra));
  if (o === 'cheer') out.push(tier(-3.2, 1, 6.1, (x, y, z) => (z < -0.8 ? C.white : (Math.atan2(y, x) * 2.4 + 30) % 1 < 0.42 ? C.white : m), 0.64));
  if (o === 'fairy') { out.push(tier(-4.6, 1, 6.6, (x, y, z) => { const u = (Math.atan2(y, x) * 1.6 + 30) % 1; return z < -1 + Math.abs(u - 0.5) * 1.3 ? null : u < 0.09 || u > 0.91 ? d : m; }, 0.55)); for (const x of [-1, 1]) for (const [w, h, r] of [[4.4, 6.6, 3.4], [3.6, 2.6, 2.4]] as const) out.push(turn(ball([x * w, -3.5, h], [r, 0.6, r * 0.62], (u, _v, q) => (Math.hypot(u, q) > 0.78 ? C.white : u * x > 0.1 && Math.abs(q) < 0.2 ? '#f6c8e4' : C.ice), G.back + (h > 5 ? 2 : 1)), [x * w, -3.5, h], 0, 0, h > 5 ? -x * 0.45 : x * 0.35)); }
  if (o === 'witch') out.push(tier(-6, 1, 6.8, (x, y, z) => { const u = (Math.atan2(y, x) * 2.2 + 30) % 1; return z < -1 + Math.abs(u - 0.5) * 0.8 ? null : pleat(x, y, 3, 0.16) ? d : z < -0.35 && z > -0.45 ? a : m; }, 0.54), column(0, 0, top - 0.7, top + 0.9, 3.2, 2.9, a, G.back, { taper: 0.8 }));
  if (o === 'flamenco' && lap) out.push(tier(-7, 1, 6.6, (x, y, z) => { const v = ((z + 1) * 1.5) % 1; return v < 0.24 ? C.white : dots(x, y, z, 2.4, 3, 0.24) ? C.white : m; }, 0.7));
  if (o === 'flamenco') { if (!lap) for (const [lo, hi, r] of [[-7, -4, 7.8], [-4.6, -1.8, 6.6], [-2.4, 1, 5.4]] as const) out.push(tier(lo, hi, r, (x, y, z) => (z < -0.62 ? C.white : dots(x, y, z, 2.4, 1.1, 0.24) ? C.white : m), 0.76)); for (const x of [-1, 1]) out.push(column(x * 5, 0, top - 4, top - 2.4, 2.5, 2.5, (_x, _y, z) => (z < -0.4 ? C.white : m), G.extra, { taper: 0.7 })); }
  // Vestidos: cada uno, una falda; sentado se dobla entera.
  if (o === 'wrap') out.push(tier(-4.8, 1, 6.3, (x, y, z) => (y > 0 && z < -0.55 - x * 0.4 ? null : y > 0 && Math.abs(x + 0.1 - z * 0.3) < 0.05 ? d : dots(x, y, z, 2.6, 2.2, 0.2) ? mix(m, C.white, 0.7) : m), 0.6), limb([-2.6, 3, 0.2], [-3.4, 4, -3.2], 0.7, a, G.extra, 0.8));
  if (o === 'knit') out.push(tier(-4.8, 1, 5.1, (x, y, z) => (z < -0.84 ? a : pleat(x, y, 4, 0.3) ? d : m), 0.86), column(0, 0, top - 0.6, top + 1.3, 2.7, 2.6, m, G.back, { fold: ribs }));
  if (o === 'denimdress') out.push(tier(-4.4, 1, 6, (x, y, z) => (z < -0.86 ? d : y > 0 && Math.abs(x) < 0.05 ? (Math.floor((z + 1) * 4) % 2 ? C.gold : d) : Math.abs(z + 0.74) < 0.03 ? C.amber : m), 0.64));
  if (o === 'mermaid') out.push(tier(-7.4, 1, 5.4, (x, y, z) => (z < -0.62 ? (pleat(x, y, 5, 0.25) ? mix(m, C.white, 0.6) : mix(m, C.sky, 0.45)) : scales(x, y, z, 2.4) ? d : m), 0.82), ...(lap ? [] : [-1, 1].map((x) => ball([x * 4.6, 0.6, -7.2], [3.4, 1.7, 1.5], (u) => (Math.abs(Math.sin(u * 8)) < 0.3 ? m : mix(m, C.sky, 0.45)), G.extra))));
  if (o === 'bride') out.push(tier(-7.8, 1, 8.2, (x, y, z) => (z < -0.86 ? (Math.abs(Math.sin(Math.atan2(y, x) * 9)) < 0.4 ? d : C.white) : dots(x, y, z, 2.6, 3, 0.15) ? d : pleat(x, y, 3, 0.12) ? d : m), 0.45), ball([-1.3, 3.2, 0.2], [1.2, 0.6, 0.8], a, G.extra), ball([1.3, 3.2, 0.2], [1.2, 0.6, 0.8], a, G.extra));
  if (o === 'qipao') out.push(tier(-7, 1, 4.9, (x, y, z) => (Math.abs(y) < 0.34 && x > 0 && z < -0.1 ? k.skin[0] : z < -0.93 || (Math.abs(y) < 0.44 && x > 0 && z < -0.05) ? C.gold : dots(x, y, z, 1.7, 2.2, 0.2) ? C.gold : m), 0.88), column(0, 0, top - 0.6, top + 1.3, 2.4, 2.3, (_x, _y, z) => (z > 0.5 ? C.gold : m), G.back));
  if (o === 'greek') out.push(tier(-7.4, 1, 5.8, (x, y, z) => (z < -0.9 ? C.gold : pleat(x, y, 4, 0.24) ? d : m), 0.7), limb([-3.4, -2.4, top - 1], [-4.4, -3.6, -4.6], 1.5, m, G.back, 1.4));
  if (o === 'folk') { const band = (z: number) => [C.coral, C.gold, C.leaf, C.sky][Math.floor(z) % 4]; out.push(tier(-6.4, 1, 7.4, (x, y, z) => { const v = (z + 1) * 3.4; return (lap ? v % 1 > 0.7 : v % 1 < 0.42) && v < 5 ? band(v) : pleat(x, y, 3, 0.12) ? d : m; }, 0.48)); for (const x of [-1, 1]) out.push(column(x * 5, 0, top - 4, top - 2.6, 2.3, 2.3, a, G.extra, { taper: 0.76 })); }
  if (o === 'gothic') out.push(tier(-5.6, 1, 7.2, (x, y, z) => { const u = Math.abs(Math.sin(Math.atan2(y, x) * 5)); return z < -1 + u * 0.16 ? null : z < -0.72 ? a : z < -0.62 ? C.ink : pleat(x, y, 3, 0.18) ? d : m; }, 0.5), column(0, 0, top - 0.6, top + 0.9, 2.8, 2.6, C.ink, G.back, { taper: 0.85 }));
  if (o === 'sequin') out.push(tier(-3.8, 1, 5.2, (x, y, z) => (z < -0.88 ? d : glitter(m, d, x, y, z, 5)), 0.8));
  if (o === 'quince') out.push(tier(-7.8, 1, 9, (x, y, z) => { const v = ((z + 1) * 1.7 + Math.sin(Math.atan2(y, x) * 5) * 0.09) % 1; return v < 0.16 ? C.white : v < 0.28 ? d : dots(x, y, z, 3, 3.4, 0.13) ? C.gold : pleat(x, y, 4, 0.12) ? d : m; }, 0.4), ball([0, 3.2, 0.3], [1.1, 0.6, 1], C.gold, G.extra));
  if (o === 'sari') out.push(tier(-7.4, 1, 5.7, (x, y, z) => (z < -0.86 ? C.gold : y > 0 && x > z * 0.5 ? (Math.abs(x - z * 0.5) < 0.08 ? C.gold : a) : pleat(x, y, 4, 0.18) ? d : m), 0.72), limb([3, -2.7, top - 0.9], [3.6, -3.8, -3.4], 1.9, (_x, _y, z) => (z > 0.8 ? C.gold : a), G.back, 1.15));
  // Volados y mangas globo.
  if (o === 'offshoulder') { out.push(column(0, 0, top - 4.7, top - 2.5, 4.9, 3.9, (x, y, z) => (z < -0.62 ? C.white : pleat(x, y, 4, 0.22) ? d : m), G.extra, { taper: 0.84 })); for (const x of [-1, 1]) out.push(column(x * 4.9, 0, top - 4.9, top - 2.8, 2.5, 2.4, (u, v, z) => (z < -0.55 ? C.white : pleat(u, v, 3, 0.25) ? d : m), G.extra, { taper: 0.82 })); }
  if (o === 'peasant') for (const x of [-1, 1]) out.push(ball([x * 4.9, 0, top - 2.2], [2.25, 2.25, 2], (_x, _y, z) => (z < -0.6 ? a : m), G.extra));
  if (o === 'bowblouse') out.push(ball([-1.7, 3.3, top - 0.7], [1.8, 0.8, 1.2], a, G.extra), ball([1.7, 3.3, top - 0.7], [1.8, 0.8, 1.2], a, G.extra), limb([-0.3, 3.5, top - 1], [-1.2, 3.8, top - 4.4], 0.75, a, G.extra, 1.3), limb([0.3, 3.5, top - 1], [1.1, 3.8, top - 3.9], 0.75, a, G.extra, 1.3), ball([0, 3.8, top - 0.8], [0.7, 0.6, 0.8], mix(a, C.ink, 0.25), G.extra + 1));
  // Trajes y uniformes.
  if (o === 'blazer' || o === 'ivory' || o === 'prince' || o === 'ranger') out.push(column(0, 0, o === 'ranger' ? -1 : -2.4, 0.6, 4.5, 3.5, (x, y, z) => (y > 0 && Math.abs(x) < (o === 'ranger' ? 0.36 : 0.12) ? null : o === 'prince' && z < -0.6 ? C.gold : o === 'ranger' && z < 0.2 && pleat(x, y, 5, 0.4) ? null : m), G.body, { taper: 0.94 }));
  if (o === 'bomber') out.push(column(0, 0, -1.7, 0, 4.5, 3.5, d, G.body, { fold: ribs }), column(0, 0, top - 0.7, top + 0.8, 3, 2.7, (x, y) => (y > 0.25 && Math.abs(x) < 0.3 ? null : d), G.back, { taper: 0.84 }));
  if (o === 'trench' || o === 'firefighter') out.push(column(0, 0, o === 'trench' ? -5.6 : -3, 1, 5.1, 4.2, (x, y, z) => (y > 0 && Math.abs(x - 0.1) < 0.05 ? null : o === 'firefighter' ? (Math.abs(z + 0.5) < 0.2 ? (Math.abs(z + 0.5) < 0.08 ? C.silver : C.lime) : m) : z < -0.86 ? d : y > 0 && Math.abs(Math.abs(x) - 0.6) < 0.16 && Math.abs(z - 0.1) < 0.05 ? d : m), G.body, { taper: 0.84 }));
  if (o === 'trench') for (const x of [-1, 1]) out.push(ball([x * 4.6, 0, top - 0.7], [1.7, 1.7, 0.7], d, G.extra));
  if (o === 'prince') for (const x of [-1, 1]) out.push(ball([x * 4.8, 0, top - 0.7], [2.2, 2.1, 0.8], C.gold, G.extra, { shiny: true }), column(x * 5.1, 0, top - 2.2, top - 0.9, 1.9, 1.9, (u, v) => (pleat(u, v, 4, 0.35) ? null : C.amber), G.extra));
  if (o === 'knight') { for (const x of [-1, 1]) out.push(ball([x * 5, 0, top - 1.1], [2.5, 2.5, 1.9], (_x, _y, z) => (z < -0.45 ? C.gold : m), G.extra, { shiny: true })); out.push(column(0, 0, -4.4, 0.4, 4.6, 3.7, (x, _y, z) => (Math.abs(x) > 0.62 ? null : Math.abs(x) > 0.54 || z < -0.84 ? C.gold : a), G.body, { taper: 0.92 }), column(0, 0, top - 0.6, top + 0.8, 3, 2.7, d, G.back)); }
  if (o === 'samurai') { for (const x of [-1, 1]) out.push(turn(box([x * 5.6, 0, top - 2.6], [0.9, 2.4, 2.3], (_x, _y, z) => (((z + 1) * 2) % 1 < 0.3 ? C.gold : m), G.extra), [x * 5.6, 0, top - 1], 0, 0, x * 0.14)); out.push(column(0, 0, -3.6, 0.2, 5.3, 4.3, (x, y, z) => ((Math.atan2(y, x) * 1.6 + 30) % 1 < 0.12 ? null : ((z + 1) * 2) % 1 < 0.28 ? C.gold : m), G.body, { taper: 0.8 }), box([0, 3.4, 0.3], [0.8, 0.4, 0.9], a, G.extra)); }
  if (o === 'bee') { for (const x of [-1, 1]) for (const [w, h, r] of [[4, 6.2, 3.2], [3.4, 2.9, 2.2]] as const) out.push(turn(ball([x * w, -3.6, h], [r, 0.6, r * 0.6], (u, _v, q) => (Math.hypot(u, q) > 0.8 ? C.white : C.ice), G.back + (h > 5 ? 2 : 1)), [x * w, -3.6, h], 0, 0, h > 5 ? -x * 0.5 : x * 0.3)); out.push(limb([0, -2.8, 0.4], [0, -5.4, -1], 1.4, '#37344a', G.back, 0.1)); }
  if (o === 'scrubs') { for (const x of [-1, 1]) out.push(limb([x * 2.2, 2.2, top + 0.1], [x * 1.4, 3.6, top - 3.4], 0.42, '#37344a', G.extra)); out.push(ball([1.4, 3.9, top - 3.9], [0.85, 0.5, 0.85], C.silver, G.extra + 1, { shiny: true })); }
  if (o === 'ranger') { out.push(column(0, 0, top - 1, top + 1, 3.1, 2.8, a, G.back, { taper: 0.86 }), ball([0, 2.9, top - 1.2], [1.6, 0.8, 1.3], (x, _y, z) => (dots(x, 1, z, 3, 2, 0.2) ? C.white : a), G.extra)); }
  if (o === 'racer') out.push(column(0, 0, top - 0.6, top + 1, 2.7, 2.6, (x, y) => (y > 0.4 && Math.abs(x) < 0.2 ? null : C.white), G.back));
  if (o === 'linen' || o === 'guayabera' || o === 'firefighter' || o === 'trench' || o === 'blazer' || o === 'ivory' || o === 'argyle') out.push(column(0, 0, top - 0.7, top + 0.8, 2.9, 2.6, (x, y) => (y > 0.25 && Math.abs(x) < 0.4 ? null : o === 'argyle' || o === 'ivory' ? C.white : o === 'linen' || o === 'guayabera' ? m : d), G.back, { taper: 0.8 }));
  if (o === 'linen' || o === 'guayabera') out.push(column(0, 0, -2.2, 0.4, 4.6, 3.6, (x, y) => (y > 0 && Math.abs(x) < 0.06 ? d : m), G.body, { taper: 0.94 }));
  if (o === 'halter') out.push(column(0, 0, top - 0.8, top + 0.5, 2.3, 2.2, m, G.back));
  if (o === 'halter' || o === 'argyle' || o === 'henley') out.push(column(0, 0, -1.2, 0.3, 4.3, 3.3, d, G.body, { fold: ribs }));
  if (o === 'ribbed') out.push(column(0, 0, -0.8, 0.5, 4.35, 3.35, (x, _y, z) => (z < -0.5 ? d : ((x + 1) * 6) % 1 < 0.36 ? mix(m, d, 0.28) : m), G.body));
  // Chaleco de diva virtual: faldón en picos, solapas y corbata larga con dos broches.
  if (o === 'diva') {
    out.push(column(0, 0, -1.9, 2.4, 4.95, 3.9, (x, y, z) => { const e = -1 + Math.abs(((Math.atan2(x, y) / TAU + 1) * 6 + 0.5) % 1 - 0.5) * 0.9; return z < e ? null : z < e + 0.3 ? DIVA.glow : Math.abs(Math.abs(x) - 0.55) < 0.05 ? d : m; }, G.body, { taper: 0.84 }));
    for (const x of [-1, 1]) out.push(turn(ball([x * 1.5, 2.7, top + 0.1], [1.75, 0.7, 1.15], (_x, _y, z) => (z < -0.3 ? DIVA.glow : m), G.extra), [x * 1.5, 2.7, top + 0.1], 0, 0, x * 0.5));
    out.push(ball([0, 3.35, top - 0.5], [0.95, 0.7, 0.8], DIVA.glow, G.extra + 1), limb([0, 3.6, top - 1], [0, 4.25, -1.4], 0.85, (x, _y, z) => (Math.abs(x) > 0.82 ? DIVA.edge : (z > 0.36 && z < 0.48) || (z > 0.6 && z < 0.72) ? DIVA.dark : DIVA.glow), G.extra + 1, 1.3), limb([0, 4.25, -1.4], [0, 4.3, -2.5], 1.1, DIVA.glow, G.extra + 1, 0.1));
  }
  if (o === 'berry') { out.push(column(0, 0, -1, 2.6, 4.65, 3.6, (_x, _y, z) => (z < -0.74 ? mix(m, d, 0.7) : m), G.body, { taper: 0.9 })); for (const x of [-1, 1]) out.push(ball([x * 4.9, 0, top - 1.9], [2.5, 2.45, 2.2], (_x, _y, z) => (z < -0.62 ? mix(m, d, 0.7) : m), G.extra)); }
  if (o === 'crop') out.push(column(0, 0, top * 0.42, top * 0.42 + 0.9, 4.3, 3.3, d, G.body));
  if (o === 'ruffle') out.push(column(0, 0, top - 2.6, top - 0.2, 4.7, 3.8, (x, y, z) => (z < -0.6 ? C.white : pleat(x, y, 4, 0.25) ? d : m), G.extra, { taper: 0.66 }), column(0, 0, -1.6, 0.4, 4.7, 3.7, (x, y, z) => (z < -0.6 ? C.white : pleat(x, y, 4, 0.2) ? d : m), G.body, { taper: 0.86 }));
  if (o === 'cardigan') out.push(column(0, 0, -3, 0.6, 4.8, 3.8, (x, y, z) => (y > 0 && Math.abs(x) < 0.3 ? null : y > 0 && Math.abs(x) < 0.4 ? d : z < -0.75 ? d : m), G.body, { taper: 0.92 }));
  if (o === 'karate' || o === 'ninja') out.push(column(0, 0, -2.6, 0.6, 4.7, 3.7, (x, y, z) => (y > 0 && Math.abs(x - 0.1) < 0.07 ? d : z < -0.8 ? d : m), G.body, { taper: 0.88 }), box([0.9, 3.5, -0.8], [0.55, 0.35, 1.7], a, G.extra), box([-0.5, 3.5, -0.5], [0.5, 0.35, 1.4], a, G.extra));
  if (o === 'santa') out.push(column(0, 0, -2.8, 0.4, 5.1, 4.1, (x, y, z) => (z < -0.4 || (y > 0 && Math.abs(x) < 0.13) ? C.white : m), G.body, { taper: 0.88 }), column(0, 0, top - 0.8, top + 1, 3.5, 3.2, C.white, G.back, { taper: 0.86 }));
  if (o === 'pajama') out.push(column(0, 0, -2.2, 0.2, 4.7, 3.7, (_x, _y, z) => (z < -0.7 ? a : m), G.body, { taper: 0.95 }));
  if (o === 'apron') out.push(column(0, 0.2, -4.4, 0.6, 4.8, 4, (_x, y, z) => (y < 0.2 ? null : z < -0.84 ? C.coral : z > 0.1 && z < 0.2 ? C.silver : C.bone), G.extra, { taper: 0.9 }), ball([0, -3.4, 0.4], [1.8, 0.6, 1], C.bone, G.back));
  if (o === 'pirate' || o === 'mariachi') out.push(column(0, 0, -1.8, 0.6, 4.5, 3.5, (x, y, z) => (y > 0 && Math.abs(x) < 0.3 ? null : z < -0.6 && o === 'mariachi' ? C.gold : m), G.body, { taper: 0.94 }));
  if (o === 'mariachi') for (const x of [-1, 1]) out.push(ball([x * 1.6, 3.4, top - 0.7], [1.7, 0.8, 1.2], a, G.extra)); if (o === 'mariachi') out.push(ball([0, 3.8, top - 0.7], [0.6, 0.6, 0.7], C.gold, G.extra + 1));
  if (o === 'sailor') out.push(box([0, -3.1, top - 1.6], [3.4, 0.4, 1.7], (x, _y, z) => (z < -0.5 && z > -0.75 ? C.white : a), G.back), ball([0, 3.3, 3.2], [1, 0.6, 1.1], a, G.extra));
  if (o === 'turtle') out.push(column(0, 0, top - 0.6, top + 1.5, 2.7, 2.6, m, G.back, { fold: ribs }));
  if (o === 'polo' || o === 'hawaii' || o === 'pajama') out.push(column(0, 0, top - 0.7, top + 0.8, 2.9, 2.6, (x, y) => (y > 0.25 && Math.abs(x) < 0.4 ? null : o === 'hawaii' ? m : a), G.back, { taper: 0.8 }));
  if (o === 'hero') out.push(column(0, -0.7, -5.6, top + 0.4, 6.4, 4.7, (x, y, z) => (y > -0.12 ? null : z < -0.9 ? C.gold : Math.abs(Math.sin(Math.atan2(x, y) * 5)) < 0.2 ? mix(a, C.ink, 0.25) : a), G.back, { taper: 0.66 }));
  if (o === 'dino') { out.push(limb([0, -2.6, 0.6], [0, -5.4, -2.4], 2.3, m, G.back, 0.72), limb([0, -5.4, -2.4], [0, -8, -3], 1.6, m, G.back, 0.25)); for (const [y, h] of [[-3.5, 5.4], [-3.7, 3], [-4.6, 0.6], [-6.4, -0.8]]) out.push(limb([0, y, h], [0, y - 1.7, h + 0.8], 1.2, a, G.back + 1, 0.15)); }
  // Capucha: el rollo alrededor del cuello, abierto adelante, y la bolsa atrás.
  if (o === 'hoodie' || o === 'zip' || o === 'raincoat') { out.push(ball([0, -2.5, top + 0.2], [4, 2.7, 2.3], m, G.back)); for (let i = 0; i < 11; i++) { const t = ((i - 5) / 5) * 2.55 + Math.PI, x = Math.sin(t), y = Math.cos(t); out.push(ball([x * 3.5, y * 3 + 0.1, top + 0.55 - Math.max(0, y) * 1.5], [1.5, 1.4, 1.25], m, G.back)); } }
  if (o === 'suit' || o === 'plaid' || o === 'denim' || o === 'varsity' || o === 'shirt' || o === 'lab' || o === 'jacket' || o === 'leather' || o === 'coat' || o === 'tux') out.push(column(0, 0, top - 0.7, top + 0.9, 2.9, 2.6, (x, y) => (y > 0.25 && Math.abs(x) < 0.4 ? null : o === 'suit' || o === 'tux' || o === 'shirt' ? C.white : d), G.back, { taper: 0.8 }));
  if (o === 'space') out.push(box([0, -3.8, 4.4], [3.2, 1.6, 3.6], (x, y, z) => (y < 0 && Math.abs(x) < 0.7 && z > -0.2 && z < 0.5 ? (x < 0 ? C.coral : C.lime) : C.silver), G.back), column(0, 0, top - 0.6, top + 1, 3.6, 3.4, C.silver, G.back));
}

/** Lo que se lleva en la espalda, el cuello o el hombro. `wide` y `deep` = cuánto sobresale el cuerpo. */
function carry(k: Look, body: Part[], top: number, wide: number, deep: number) {
  const { extra: e, more } = k, out: Part[] = [], /** La capucha abulta: lo del cuello va por encima. */ hood = k.outfit === 'hoodie' || k.outfit === 'zip' || k.outfit === 'raincoat' ? 1 : 0, back = (1 - deep) * 3.2, front = -back;
  const [mid, lo, hi] = k.bag ?? [C.red, C.wine, C.coral], gem = k.bag ? C.white : C.gold;
  if (e === 'backpack' || more === 'backpack') out.push(box([0, -4, 3.6], [3.3, 1.7, 3.8], (x, _y, z) => (z > 0.55 ? hi : z < 0 && z > -0.75 && Math.abs(x) < 0.72 ? lo : mid), G.back), box([0, -5.9, 2.2], [2.2, 0.6, 1.4], (_x, _y, z) => (z > 0.5 ? gem : lo), G.back), ...[-1, 1].map((x) => box([x * 2.9, 2.7, 4.6], [0.6, 0.5, 3], lo, G.extra)));
  if (e === 'wings') for (const x of [-1, 1]) for (const [n, r, w] of [[6.2, 4.4, 3], [4, 3.6, 0.6], [2.4, 2.8, -1.4]] as const) out.push(turn(ball([x * (2 + n * 0.55), -3.6, 4.6 + w], [r, 0.8, 1.9], (u) => (u * x > 0.55 ? C.ice : C.white), G.back + 30 + Math.round(n)), [0, -3.6, 4.6], x * 0.35, 0, -x * 0.35));
  if (e === 'scarf' || more === 'scarf') out.push(column(0, 0, top - 0.9, top + 1.2 + hood * 0.6, 3.5 + hood * 1.7, 3.2 + hood * 1.6, (x, y) => (Math.floor(Math.atan2(y, x) * 4 + 20) % 3 ? (k.bag ? mid : C.coral) : k.bag ? hi : C.peach), G.extra, { taper: 0.9 }), box([-1.7, 3.2 + hood * 0.9, top - 3.4], [1.1, 0.5, 2.6], (_x, _y, z) => (z < -0.7 ? (k.bag ? lo : C.red) : z > -0.2 && z < 0.2 ? (k.bag ? hi : C.peach) : k.bag ? mid : C.coral), G.extra));
  if (more === 'pearls') for (let i = 0; i < 9; i++) { const t = ((i - 4) / 4) * 1.45; out.push(ball([Math.sin(t) * 3.1, Math.cos(t) * 2.7 + 0.7 + hood, top - 0.2 - Math.cos(t) * 1.7], [0.62, 0.6, 0.62], k.bag ? (i % 2 ? mid : lo) : C.white, G.extra + 1, { shiny: true })); }
  if (more === 'kitten') { const f = '#f0a050'; out.push(ball([7.6, -0.2, top + 1.6], [2, 2.7, 1.8], (_x, y) => (Math.floor((y + 1) * 4) % 2 ? f : '#c97a34'), G.extra + 1), ball([7.6, 2, top + 3.6], [2.2, 2, 1.9], (x, y, z) => (y > 0.5 && Math.abs(Math.abs(x) - 0.42) < 0.15 && z > -0.05 && z < 0.35 ? C.ink : y > 0.6 && z < -0.2 ? C.white : f), G.extra + 2), limb([7.6, -2.4, top + 1.4], [8.8, -3.6, top + 4], 0.7, f, G.extra + 1, 0.6)); for (const x of [-1, 1]) out.push(limb([7.6 + x * 1.3, 1.8, top + 4.7], [7.6 + x * 1.7, 1.8, top + 6.6], 0.95, f, G.extra + 2, 0.15)); }
  if (more === 'cape') out.push(column(0, -0.7, -6.4, top + 0.4, 6.7, 4.9, (x, y, z) => (y > -0.12 ? null : z < -0.86 ? (k.bag ? hi : C.gold) : Math.abs(Math.sin(Math.atan2(x, y) * 5)) < 0.2 ? lo : mid), G.back, { taper: 0.68 }), column(0, -0.2, top - 0.5, top + 0.8, 3.7, 3.3, (_x, y, z) => (y > 0.72 ? C.gold : z > 0.6 ? lo : mid), G.extra, { taper: 0.84 }));
  if (more === 'satchel') out.push(limb([-3.4, 2.7, top + 0.1], [-0.2, 3.9, 3.9], 0.7, (k.bag ? lo : C.brown), G.extra), limb([-0.2, 3.9, 3.9], [3.4, 3.7, 0], 0.7, (k.bag ? lo : C.brown), G.extra), limb([-3.5, -2.2, top - 0.2], [3.4, -3.2, 0], 0.6, (k.bag ? lo : C.brown), G.extra), box([3.3, 3.7, -1.5], [2.3, 0.9, 1.9], (x, _y, z) => (z > -0.1 ? (Math.abs(x) < 0.16 && z < 0.2 ? C.gold : (k.bag ? mid : C.tan)) : (k.bag ? lo : C.wood)), G.extra));
  // Bolso de fresa: correa trenzada, solapa redonda, y una flor con su fruta.
  if (more === 'purse') { const braid: Paint = (_x, _y, z) => (Math.floor((z + 1) * 5) % 2 ? BERRY.leaf : BERRY.lime); out.push(limb([2.7, 2.2, top + 0.4], [3.2, 3.6, top - 2.6], 0.6, braid, G.extra), limb([3.2, 3.6, top - 2.6], [3.6, 3.9, -0.2], 0.6, braid, G.extra), limb([2.7, 2.2, top + 0.4], [2.8, -2.2, top + 0.3], 0.6, braid, G.extra), limb([2.8, -2.2, top + 0.3], [4.2, -3.3, -1], 0.6, braid, G.extra), box([3.6, 3.9, -1.9], [3, 1.15, 2.4], (x, _y, z) => { const q = z - (x * x * 0.75 - 0.45); return Math.abs(x) + Math.max(0, -z) > 1.72 ? null : Math.abs(q) < 0.1 ? BERRY.deep : q > 0 ? BERRY.pink : BERRY.hot; }, G.extra + 1), ball([4.5, 5.1, -2.3], [1.1, 0.5, 1.25], (x, _y, z) => (z > 0.62 ? BERRY.leaf : z < -0.2 && Math.abs(x) > 1 + z * 0.75 ? null : Math.abs(Math.abs(x) - 0.35) < 0.16 && Math.abs(z - 0.1) < 0.16 ? BERRY.pink : C.red), G.extra + 2)); for (let i = 0; i < 5; i++) { const t = (i / 5) * TAU; out.push(ball([2.9 + Math.sin(t) * 0.75, 5.1, -0.6 + Math.cos(t) * 0.75], [0.6, 0.35, 0.6], C.white, G.extra + 3)); } out.push(ball([2.9, 5.4, -0.6], [0.5, 0.35, 0.5], C.gold, G.extra + 3)); }
  if (more === 'guitar') { const at: V3 = [0, -4.4, 3], lean = (p: Part) => turn(p, at, 0, 0, 0.5); out.push(...[ball([0, -4.4, 0.4], [3.5, 1, 3], (x, y, z) => (y < 0 && Math.hypot(x, z - 0.35) < 0.3 ? C.bark : y < 0 && Math.abs(x) < 0.3 && z < -0.35 && z > -0.55 ? C.bark : C.amber), G.back), ball([0, -4.4, 4.2], [2.6, 1, 2.3], (_x, _y, z) => (z < -0.4 ? C.amber : C.gold), G.back), box([0, -4.8, 9], [0.65, 0.5, 4], (_x, _y, z) => (Math.floor(z * 6 + 9) % 3 ? C.brown : C.silver), G.back + 1), box([0, -4.8, 13.6], [1.1, 0.5, 1.2], C.bark, G.back + 1)].map(lean), limb([-3.4, 2, top - 0.4], [3.6, 2.9, 0.2], 0.5, C.bark, G.extra)); }
  if (more === 'medal') out.push(limb([-2.2, 2.4, top - 0.2], [0, 3.6, 3.6], 0.5, C.red, G.extra), limb([2.2, 2.4, top - 0.2], [0, 3.6, 3.6], 0.5, C.blue, G.extra), ball([0, 3.9, 2.9], [1.5, 0.7, 1.5], (x, _y, z) => (Math.hypot(x, z) < 0.45 ? C.cream : C.gold), G.extra + 1, { shiny: true }));
  if (more === 'bow') out.push(ball([-1.5, 3.1 + hood * 1.2, top - 0.5 - hood], [1.5, 0.8, 1.15], (x) => (x > 0.35 ? C.wine : C.coral), G.extra), ball([1.5, 3.1 + hood * 1.2, top - 0.5 - hood], [1.5, 0.8, 1.15], (x) => (x < -0.35 ? C.wine : C.coral), G.extra), ball([0, 3.5 + hood * 1.2, top - 0.5 - hood], [0.7, 0.7, 0.8], C.red, G.extra + 1));
  if (more === 'bird') out.push(ball([8, 0.6, top + 2], [2.3, 2.5, 2.3], (x, y, z) => (y > 0.5 && Math.abs(Math.abs(x) - 0.42) < 0.14 && z > 0.1 && z < 0.45 ? C.ink : z < -0.5 ? C.amber : C.gold), G.extra + 1), ball([8, 3.2, top + 1.8], [0.9, 1.1, 0.6], C.coral, G.extra + 2), limb([8, -1.4, top + 1.8], [8, -3.1, top + 2.9], 1, C.amber, G.extra + 1, 0.4), limb([8, 0.6, top + 3.8], [8.2, 0.2, top + 5.4], 0.6, C.amber, G.extra + 1, 0.3));
  const hug = more === 'satchel' || more === 'purse' || more === 'bow' || more === 'scarf' || more === 'cape' || more === 'pearls' || e === 'scarf';
  for (const p of out) body.push(hug ? widen(p, 1 + (wide - 1) * 0.9, 1 + (deep - 1) * 0.95) : { ...p, c: [p.c[0] * (more === 'bird' || more === 'kitten' ? wide : 1), p.c[1] + (p.c[1] < -2.5 ? back : p.c[1] > 1.5 ? front : 0), p.c[2]] });
}

function faceOf(k: Look, pose: Pose, out: Stamp[]) {
  const mood = pose.face ?? k.mood;
  const [skin, dim] = k.skin, brow = k.style === 'bald' ? '#5e3428' : k.hair[0], e = k.extra;
  const at = (x: number, z: number): V3 => [x, 4.9 * Math.sqrt(Math.max(0, 1 - (x / 5.3) ** 2 - (z / 5.2) ** 2)) + 0.1, z], stamp = (x: number, z: number, draw: Stamp['draw']) => { const p = at(x, z); out.push({ at: p, n: [p[0] / 28, p[1] / 24, p[2] / 27], draw }); };
  if (e === 'glasses' || e === 'sunglasses') stamp(0, -0.8, (dot) => dot(-3, -1, 7, 1, C.ink));
  for (const x of [-2.2, 2.2]) stamp(x, -1.15, (dot, f) => {
    if (Math.abs(f) > 0.85) return; // De perfil va el otro, más abajo.
    // El ojo que se aleja se ve más angosto. `out` = para dónde queda la sien.
    const far = Math.abs(f) > 0.42, w = far ? 4 : 5, l = -2, out = x > 0 ? 1 : -1, iris = far || mood === 'wow' ? 2 : 3, ix = mood === 'think' ? l + w - iris : out > 0 ? l : l + w - iris, shut = pose.blink || mood === 'smile' || (mood === 'happy' && x > 0), eye = k.hair[0] === '#2f5aa0' || k.hair[0] === '#27717a' ? '#2c4a78' : '#4a2c3c';
    const brows = () => {
      // Enojo: bajan hacia la nariz. Tristeza: suben. Sorpresa: arriba de todo.
      if (mood === 'angry' || mood === 'sad') { for (let i = 0; i < w; i++) { const t = (out > 0 ? i : w - 1 - i) / (w - 1), y = mood === 'angry' ? -6 - Math.round(t * 2) : -9 + Math.round(t * 2); dot(l + i, y, 1, k.gender === 0 || mood === 'angry' ? 2 : 1, brow); } return; }
      if (mood === 'wow' || (mood === 'think' && x > 0)) { dot(l, -10, w, 1, brow); if (k.gender === 0) dot(l, -9, w, 1, brow); return; }
      dot(l, -8, w, 1, brow); dot(out > 0 ? l + 1 : l, -9, w - 1, 1, brow); dot(out > 0 ? l + w : l - 1, -7, 1, 1, brow); };
    if (e === 'glasses') dot(l - 1, -4, w + 2, 8, mix(skin, '#e4f4ff', 0.5));
    if (e === 'patch' && x < 0) { dot(l - 1, -4, w + 2, 8, C.ink); dot(l, -5, w, 1, C.ink); return; }
    if (e === 'sunglasses') { dot(l - 1, -3, w + 2, 6, C.ink); dot(l, 3, w, 1, C.ink); dot(l, -2, 2, 1, C.sky); dot(l, -1, 1, 1, C.sky); dot(l - 3, -3, w + 6, 1, C.ink); brows(); return; }
    if (shut && (mood === 'smile' || mood === 'happy' || mood === 'laugh')) { dot(l + 1, -1, w - 2, 1, '#3a2030'); dot(l, 0, 1, 2, '#3a2030'); dot(l + w - 1, 0, 1, 2, '#3a2030'); }
    else if (shut) { dot(l, 1, w, 1, '#3a2030'); dot(out > 0 ? l + w : l - 1, 0, 1, 1, '#3a2030'); }
    else {
      dot(l, -4, w, 1, '#3a2030'); dot(out > 0 ? l + w : l - 1, -3, 1, 2, '#3a2030');
      dot(l, -3, w, 1, '#b9b4c4'); dot(l, -2, w, 5, '#f7f3f4');
      dot(ix, -3, iris, 6, '#33202e'); dot(ix, 1, iris, 1, eye); dot(ix, -2, 1, 1, C.white);
      dot(l + 1, 3, w - 2, 1, dim);
      if (mood === 'angry') dot(l, -3, w, 1, '#3a2030');
      if (mood === 'sad') dot(out > 0 ? l + w - 1 : l, 3, 1, 2, C.sky);
    }
    if (k.gender === 1 && !shut && e !== 'glasses') { dot(out > 0 ? l + w : l - 1, -4, 1, 1, '#3a2030'); dot(out > 0 ? l + w + 1 : l - 2, -5, 1, 1, '#3a2030'); dot(out > 0 ? l + w + 1 : l - 2, -3, 1, 1, '#3a2030'); }
    brows(); if (k.gender === 0 && (mood === 'calm' || mood === 'happy' || mood === 'smile' || mood === 'laugh')) dot(l, -7, w, 1, brow);
    if (e === 'glasses') { dot(l - 1, -5, w + 2, 1, C.ink); dot(l - 1, 4, w + 2, 1, C.ink); dot(l - 2, -4, 1, 8, C.ink); dot(l + w + 1, -4, 1, 8, C.ink); }
  });
  // De perfil exacto los ojos de frente quedan escondidos: se dibuja uno angosto, que mira hacia adelante.
  for (const x of [-4.2, 4.2]) stamp(x, -1.15, (dot, f) => {
    if (f * x > 0 || Math.abs(f) < 0.45) return;
    const ahead = f > 0 ? 1 : -1, line = '#3a2030', px = (i: number, y: number, h: number, c: string) => dot(i * ahead, y, 1, h, c), row = (i0: number, i1: number, y: number, h: number, c: string) => { for (let i = i0; i <= i1; i++) px(i, y, h, c); };
    if (e === 'patch' && x < 0) { row(-1, 2, -4, 8, C.ink); return; }
    row(-1, 2, mood === 'wow' ? -10 : -8, 1, brow); if (k.gender === 0) row(0, 2, -7, 1, brow);
    if (e === 'sunglasses') { row(-2, 3, -3, 6, C.ink); row(-1, 2, 3, 1, C.ink); px(2, -2, 1, C.sky); return; }
    if (e === 'glasses') row(-1, 2, -4, 8, mix(skin, '#e4f4ff', 0.5));
    if (pose.blink || mood === 'smile') row(0, 2, 0, 1, line);
    else { row(0, 2, -4, 1, line); px(-1, -3, 2, line); row(0, 2, -3, 6, '#f7f3f4'); row(1, 2, -3, 6, '#33202e'); px(1, -2, 2, C.white); px(2, 1, 1, '#8a5a5e'); }
    if (e === 'glasses') { row(-1, 2, -5, 1, C.ink); row(-1, 2, 4, 1, C.ink); px(-2, -4, 8, C.ink); px(3, -4, 8, C.ink); }
  });
  if (e === 'patch') stamp(0, 1.4, (dot) => { dot(-10, 0, 9, 1, C.ink); dot(-1, -1, 10, 1, C.ink); });
  const lips = '#b8604e', warm = mix(skin, '#f0705a', 0.3);
  stamp(0, -2.1, (dot, f) => { dot(f < 0 ? -1 : 0, 0, 1, 1, dim); dot(-1, 1, 3, 1, dim); });
  for (const x of [-3.3, 3.3]) stamp(x, -2.5, (dot) => { dot(-1, 0, 3, 1, warm); dot(0, 1, 2, 1, warm); });
  if (e === 'beard' && mood === 'calm') return void stamp(0, -3.5, (dot) => dot(-2, 0, 4, 1, pose.mouth === 'open' ? C.wine : lips));
  const mouth = pose.mouth ?? (mood === 'laugh' || mood === 'happy' ? 'open' : mood === 'smile' ? 'smile' : mood === 'wow' ? 'o' : mood);
  stamp(0, -3.5, (dot) => { if (mouth === 'o') { dot(-1, -1, 3, 3, C.wine); dot(0, 1, 1, 1, C.coral); } else if (mouth === 'angry' || mouth === 'sad') { dot(-1, -1, 3, 1, lips); dot(-2, 0, 1, 1, lips); dot(2, 0, 1, 1, lips); } else if (mouth === 'think') { dot(0, 0, 3, 1, lips); dot(3, -1, 1, 1, lips); } else if (mouth === 'open') { dot(-3, -1, 6, 1, C.wine); dot(-2, 0, 5, 1, C.wine); dot(-2, 1, 4, 1, C.coral); dot(-2, -1, 4, 1, C.white); } else if (mouth === 'smile') { dot(-3, -1, 1, 1, lips); dot(-2, 0, 5, 1, lips); dot(3, -1, 1, 1, lips); } else { dot(-2, 0, 4, 1, lips); dot(-1, 1, 2, 1, dim); } });
}
const mix = (a: string, b: string, k: number) => { const f = (c: string, s: number) => (parseInt(c.slice(1), 16) >> s) & 255; return `#${[16, 8, 0].map((s) => Math.round(f(a, s) * (1 - k) + f(b, s) * k).toString(16).padStart(2, '0')).join('')}`; };

/** El pelo es un casco con el hueco de la cara, mechones sueltos en el borde y los volúmenes de cada peinado. */
/** Sentado, el pelo largo cae por delante de los hombros y no llega al asiento: si no, de espaldas tapa todo el cuerpo. */
function lift(locks: Part[]) { for (const p of locks) if (p.c[2] < -1.4) { p.c = [p.c[0] * 0.92, p.c[1], -1.4 + (p.c[2] + 1.4) * 0.5]; p.axes = p.axes.map(([x, y, z]) => [x, y, z * 0.66]) as Part['axes']; } }
function hairOf(k: Look, out: Part[]) {
  const [h, hi] = k.hair, s = k.style, g = G.hair;
  if (k.outfit === 'space' || k.outfit === 'dino') return;
  // Pintado a mano: brillo en una corona de puntas, color liso y una sombra que baja en mechones.
  const a = (x: number, y: number) => Math.atan2(x, y), lock = (x: number, y: number) => { const t = a(x, y) * 3.6 + 60, u = t - Math.floor(t); return (0.5 - Math.abs(u - 0.5)) * 2 * (0.68 + 0.32 * Math.sin(Math.floor(t) * 2.4)); };
  const low1 = mix(h, '#1c1030', 0.34), strand = (x: number, y: number, z: number) => { const p = lock(x, y); const n = Math.floor(a(x, y) * 3.6 + 60) % 3; return z > 0.5 - p * 0.42 && z < 0.5 + p * (n ? 0.1 : 0.26) && a(x, y) < 0.95 && a(x, y) > -1.9 ? hi : z < -0.02 - p * 0.3 || (x > 0.62 && z < 0.5 - p * 0.4) ? low1 : h; };
  const hairy = { flat: true };
  /** front: hasta dónde baja adelante; side: en los costados; back: atrás. */
  const cap = (front: number, side: number, r: V3 = [5.75, 5.5, 5.6], back = -0.72) => out.push(ball([0, -0.35, 0.5], r, (x, y, z) => (z > (y > 0.42 ? front : y > -0.05 ? side : back) ? strand(x, y, z) : null), g, hairy));
  /** Un mechón en punta: nace en el ángulo `t` (0 = frente) a la altura z y termina corrido (dx, dz). */
  const tuft = (t: number, z: number, len: number, r = 1.7, lean = 0.5, out2 = 1.06) => { const x = Math.sin(t), y = Math.cos(t), q = Math.sqrt(Math.max(0.05, 1 - (z / 6) ** 2)); out.push({ ...limb([x * 5.1 * q, y * 4.8 * q - 0.3, z], [x * 5.5 * out2 + lean, y * 5.2 * out2 - 0.3, z - len], r, (_x, _y, w) => (Math.abs(t) > 1.8 ? (w > 0.1 ? low1 : h) : w < -0.45 ? hi : h), g, 0.12), ...hairy }); };
  const bangs = (list: number[], z = 3.4, lean = 0.6) => list.forEach((len, i) => len && tuft(-1.15 + (i / (list.length - 1)) * 2.3, z, len, 1.85, lean * (i % 2 ? 1 : 0.4)));
  /** Puntas cortas alrededor de todo el casco, como despeinado. */
  const tousled = () => { for (const [x, z, dx, dz] of [[-5, 1.6, -1.5, -0.3], [-4.9, 3.4, -1.5, 0.6], [-3.6, 5, -1.1, 1.3], [-1.6, 6, -0.6, 1.2], [0.9, 6.1, 0.9, 2], [3, 5.4, 1, 1.2], [4.6, 4, 1.4, 0.9], [5.1, 2.2, 1.4, 0.2]]) for (const y of [0.4, -2.6]) out.push(limb([x * (y < 0 ? 0.85 : 0.95), y, z * 0.93], [x + dx * (y < 0 ? 0.6 : 1), y - 0.2, z + dz * (y < 0 ? 0.7 : 1)], 1.35, h, g, 0.12)); };
  const nape = () => { for (const t of [2.2, 2.7, 3.2, 3.7, 4.1]) tuft(t, -1.4, 2.4, 1.6, 0, 0.98); };
  const low = LOW.has(k.extra), topped = low || k.extra === 'party' || k.extra === 'crown';
  const curl: Paint = (u, _v, w) => (Math.abs(Math.hypot(u + 0.2, w - 0.2) - 0.45) < 0.12 && w > -0.1 ? hi : h);
  switch (s) {
    case 'bald': out.push(ball([0, -0.4, -0.2], [5.5, 5.1, 4.6], (_x, y, z) => (y < 0.1 && z < 0.12 && z > -0.55 ? h : null), g, hairy)); break;
    case 'short': cap(0.42, -0.02, [5.8, 5.6, 6.1]); for (const [t, len] of [[-1.2, 3.6], [-0.9, 2.9], [-0.6, 3.5], [-0.32, 2.6], [-0.05, 3.4], [0.22, 2.5], [0.5, 3.3], [0.78, 2.7], [1.05, 3.4]]) tuft(t, 3.3, len, 1.25, 0.25); tuft(-1.45, 1, 3); tuft(1.45, 1, 3); nape(); if (!low) tousled(); break;
    case 'swept': cap(0.44, 0); bangs([3.6, 3, 2.2, 1.6, 1, 0, 0], 3.6, -1.2); if (!low) { out.push(turn(ball([1.4, 1.4, 4.9], [4.6, 3.8, 2.3], strand, g, hairy), [0, 0, 0], 0, 0, 0.2)); for (const [x, y] of [[4.6, 2.6], [5, 0.4], [3, 4]]) out.push(limb([x - 1.6, y, 4.8], [x + 1.6, y + 0.4, 6.6], 1.5, hi, g, 0.12)); } nape(); break;
    case 'fringe': cap(0.36, -0.35); bangs([4.8, 4.2, 4.4, 3.9, 4.3, 4.1, 4.8], 3.6, 0.2); tuft(-1.5, 0.6, 4, 1.7, 0); tuft(1.5, 0.6, 4, 1.7, 0); nape(); break;
    case 'undercut': out.push(ball([0, -0.35, 0.2], [5.45, 5.15, 5.3], (_x, y, z) => (y < 0.4 && z > -0.45 && z < 0.55 ? mix(h, k.skin[1], 0.35) : null), g)); cap(0.52, 0.4, [5.6, 5.3, 5.6], 0.3); if (!low) { out.push(ball([0, 0.6, 4.8], [4.4, 4.6, 2.1], strand, g, hairy)); for (const [x, y] of [[-2.6, 4], [0, 4.6], [2.6, 4]]) out.push(limb([x, y - 1.6, 5], [x + 0.9, y + 1.1, 5.6], 1.6, hi, g, 0.12)); } break;
    case 'long': cap(0.4, -0.6); bangs([4.2, 3.4, 2.4, 1.4, 2.2, 3.2, 4.2], 3.8, 0); out.push(ball([0, -2.2, -4], [5.4, 3.2, 8], (x, y, z) => (y > 0.62 ? null : strand(x, y, z * 0.5 + 0.2)), g, hairy)); for (const x of [-1, 1]) out.push(ball([x * 4.9, 0.5, -3.6], [1.5, 2, 5], (u, v, w) => strand(u, v, w * 0.5), g, hairy), limb([x * 4.9, 0.8, -6.6], [x * 4.5, 1.2, -10.4], 1.5, h, g, 0.1)); for (const x of [-3.2, -1, 1.2, 3.4]) out.push(limb([x, -3.4, -9], [x * 1.05, -3.4, -13], 1.8, h, g, 0.12)); break;
    case 'bob': cap(0.36, -0.6); bangs([4.4, 3.8, 3.4, 3.2, 3.4, 3.8, 4.4], 3.6, 0); out.push(ball([0, -1.4, -1.6], [6.1, 4.7, 4], (x, y, z) => (y > 0.5 ? null : strand(x, y, z * 0.5 + 0.1)), g, hairy)); for (const x of [-1, 1]) out.push(limb([x * 5.2, 0.6, -2.4], [x * 3.9, 2, -5.8], 1.7, h, g, 0.12)); break;
    case 'bun': cap(0.42, -0.05); bangs([3.4, 2.4, 1.2, 0, 1.2, 2.4, 3.4], 3.6, 0); if (!topped) out.push(ball([0, -1.8, 6.8], [3, 3, 2.7], (x, y, z) => (z > 0.1 && z < 0.5 && Math.sin(a(x, y) * 5) > 0 ? hi : h), g + 40, hairy), column(0, -1.8, 4.5, 5.5, 2.3, 2.3, k.accent, g + 41)); break;
    case 'ponytail': cap(0.42, -0.05); bangs([3.4, 2.6, 3, 1.6, 2.6, 2, 3.4], 3.6, 0.5); out.push(ball([0, -5.6, 2.4], [1.7, 1.4, 1.7], k.accent, g + 41), ball([0, -7, -1.8], [2.2, 2.2, 5], (x, y, z) => strand(x, y, z * 0.5 + 0.2), g + 40, hairy), limb([0, -7.1, -4.6], [0.4, -7, -9], 1.9, h, g + 40, 0.1)); break;
    case 'braids': cap(0.42, -0.2); bangs([3.6, 2.6, 1.6, 0, 1.6, 2.6, 3.6], 3.7, 0); for (const x of [-1, 1]) { for (let i = 0; i < 4; i++) out.push(ball([x * (5.1 + i * 0.1), 0.8, -3.4 - i * 2.1], [1.6, 1.6, 1.4], (_x, _y, z) => (z > 0.3 ? hi : h), g + 40 + i)); out.push(ball([x * 5.4, 0.8, -11.2], [1, 1, 0.8], k.accent, g + 46), limb([x * 5.4, 0.8, -11.6], [x * 5.6, 0.8, -14], 1.2, h, g + 47, 0.2)); } break;
    case 'afro': if (low) cap(0.3, -0.3, [6.6, 6.2, 5.8]); else { out.push(ball([0, -0.9, 1.9], [7.8, 7, 6.8], (x, y, z) => (y > 0.12 && z < 0.16 && Math.abs(x) < 0.74 ? null : Math.sin(x * 13) + Math.sin(z * 14 + 1) + Math.sin(y * 13) > 1.5 && z > -0.2 ? hi : h), g, { fold: (x, y, z) => (Math.sin(x * 15 + 2) + Math.sin(z * 16) + Math.sin(y * 15) > 1.9 ? -1 : 0) })); for (let i = 0; i < 13; i++) { const t = (i / 13) * TAU; out.push(ball([Math.sin(t) * 7.1, -0.9, 2 + Math.cos(t) * 6.2], [1.5, 1.8, 1.5], h, g)); } } break;
    case 'curly': cap(0.35, -0.3); for (const [x, y, z] of [[-4, 2.8, 3.2], [-1.5, 4.2, 3.6], [1.4, 4.3, 3.4], [4, 2.8, 3.2], [-5.3, 0, 1.4], [5.3, 0, 1.4], [-5.2, 0.6, -1.4], [5.2, 0.6, -1.4], [-2.8, 0.4, 5.6], [0.2, 1.4, 6], [2.8, -0.4, 5.6], [0, -4.8, 3.4], [-3.8, -3.8, 1], [3.8, -3.8, 1], [0, -5.2, -0.6], [-4.4, -2.6, -2], [4.4, -2.6, -2], [-1.8, -4.6, -2.6], [1.8, -4.6, -2.6]] as V3[]) if (!low || z < 3.4) out.push(ball([x, y, z], [2.1, 2, 1.9], (u, _v, w) => (Math.abs(Math.hypot(u + 0.2, w - 0.2) - 0.45) < 0.12 && w > -0.1 ? hi : h), g + 40 + Math.round(x + z))); break;
    case 'spiky': cap(0.44, 0); bangs([2.8, 3.6, 2.4, 3.4, 2.4, 3.6, 2.8], 3.6, 0); nape(); if (!low) for (const [x, y, dx, dz] of [[0, 2.4, 0.3, 5], [-3, 1.4, -2.2, 4], [3, 1.4, 2.4, 4], [-4.4, -1, -3.2, 2.2], [4.4, -1, 3.2, 2.2], [-1.6, -1.8, -1, 4.8], [1.8, -2, 1.6, 4.6], [0, -4, 0, 3]]) out.push(limb([x, y, 3.6], [x + dx, y * 1.15, 4 + dz], 2.1, (_x, _y, w) => (w > 0 ? hi : h), g, 0.06)); break;
    case 'wavy': cap(0.4, -0.6); bangs([4.4, 3.2, 1.8, 0.6, 1.8, 3.4, 4.4], 3.8, 0.2); out.push(ball([0, -2.2, -3], [5.8, 3.4, 7], (x, y, z) => (y > 0.62 ? null : strand(x, y, z * 0.5 + 0.2)), g, hairy)); for (const x of [-1, 1]) for (let i = 0; i < 4; i++) out.push(ball([x * (5.1 + (i % 2) * 0.9), 0.5 - i * 0.3, -1.6 - i * 2.4], [1.7, 1.9, 1.75], (_u, _v, w) => (w > 0.25 ? hi : h), g, hairy)); for (let i = 0; i < 5; i++) out.push(ball([-4 + i * 2, -3.6, -8.8 - (i % 2) * 1.2], [1.7, 1.6, 2], (_u, _v, w) => (w < -0.4 ? low1 : h), g, hairy)); break;
    case 'pigtails': cap(0.42, -0.05); bangs([3.6, 3, 3.4, 2.6, 3.4, 3, 3.6], 3.6, 0.2); for (const x of [-1, 1]) out.push(ball([x * 5.2, -1.6, topped ? 0.4 : 3.2], [1.3, 1.4, 1.4], k.accent, g + 41), ball([x * 7, -1.8, topped ? -2 : 0.8], [2, 2, 3.4], (u, v, w) => strand(u, v, w * 0.5 + 0.2), g + 40, hairy), limb([x * 7.1, -1.8, topped ? -4 : -1.4], [x * 7.6, -1.6, topped ? -7.4 : -5.4], 1.8, h, g + 40, 0.1)); break;
    case 'twintails': { cap(0.4, -0.05); bangs([4.6, 2.9, 3.3, 2.7, 3.3, 2.9, 4.6], 3.6, 0.1); const z0 = topped ? -2.6 : 0; for (const x of [-1, 1]) { tuft(x * 1.35, 0.8, 5.4, 1.3, x * -0.3); out.push(ball([x * 5.5, -1.5, 3.9 + z0], [1.1, 1.9, 2.1], (_u, _v, w) => (Math.abs(w) < 0.62 ? '#d8489f' : DIVA.dark), g + 41), ball([x * 7.3, -1.8, 2.4 + z0], [2, 2, 3], strand, g + 40, hairy), ball([x * 8, -2, -5 + z0], [2.5, 2.3, 7.6], (u, v, w) => { const s = Math.sin(Math.atan2(u, v) * 5 + w * 1.5); return u * x < -0.45 ? low1 : s > 0.55 && w > -0.6 ? hi : s < -0.72 ? low1 : h; }, g + 40, hairy)); for (const [i, q, n] of [[-1.3, -1.6, 13.4], [0.1, -2.4, 15], [1.3, -1.8, 13.8]]) out.push(limb([x * 8 + i, q, -8.6 + z0], [x * 8.3 + i * 1.25, q, -n + z0 * 0.6], 1.5, (_u, _v, w) => (w > 0.35 ? low1 : h), g + 40, 0.1)); } break; }
    case 'halfup': cap(0.4, -0.6); bangs([4, 3, 1.4, 0, 1.4, 3, 4], 3.7, 0); out.push(ball([0, -2.2, -3.2], [5.4, 3.2, 6.8], (x, y, z) => (y > 0.62 ? null : strand(x, y, z * 0.5 + 0.2)), g, hairy)); for (const x of [-1, 1]) out.push(ball([x * 5, 0.4, -3.2], [1.4, 1.8, 4.2], (u, v, w) => strand(u, v, w * 0.5), g, hairy)); if (!topped) for (const x of [-1, 1]) out.push(turn(ball([x * 1.7, -4.6, 5.2], [1.8, 0.9, 1.3], (u) => (u * x < -0.4 ? k.shade : k.main), g + 41), [0, -4.6, 5.2], 0, 0, x * 0.2)); break;
    case 'dreads': cap(0.44, -0.3); for (let i = 0; i < 15; i++) { const t = 0.95 + (i / 14) * (TAU - 1.9), x = Math.sin(t), y = Math.cos(t), n = 7 + (i % 3) * 1.6; out.push(limb([x * 5.2, y * 4.9 - 0.3, 1.6], [x * 5.9, y * 5.4 - 0.4, 1.6 - n], 1.15, (_u, _v, w) => (Math.floor((w + 1) * 4) % 2 ? h : i % 2 ? hi : low1), g + 40 + (i % 2), 0.85)); } bangs([2, 1.6, 1, 0, 1, 1.6, 2], 3.6, 0); if (!topped) for (const [x, y] of [[-2.4, 1.6], [0, 2.4], [2.4, 1.6], [-1.2, -1.4], [1.4, -1.4]]) out.push(limb([x, y, 5.2], [x * 1.9, y - 2, 6.4], 1.2, hi, g + 40, 0.8)); break;
    case 'manbun': out.push(ball([0, -0.35, 0.2], [5.45, 5.15, 5.3], (_x, y, z) => (y < 0.4 && z > -0.45 && z < 0.4 ? mix(h, k.skin[1], 0.35) : null), g)); cap(0.5, 0.32, [5.6, 5.3, 5.6], 0.25); if (!topped) out.push(ball([0, -3.6, 5.6], [2.1, 2.1, 2], (_x, _y, z) => (z > 0.2 ? hi : h), g + 40, hairy), column(0, -3.2, 4, 4.8, 1.7, 1.7, C.ink, g + 41)); break;
    case 'buzz': out.push(ball([0, -0.35, 0.2], [5.45, 5.15, 5.35], (x, y, z) => (z > (y > 0.42 ? 0.46 : y > -0.05 ? 0.04 : -0.5) ? mix(h, k.skin[1], Math.sin(x * 31) * Math.sin(z * 29 + y * 23) > 0.35 ? 0.42 : 0.24) : null), g)); break;
    case 'sidepart': cap(0.5, 0, [5.7, 5.45, 5.8]); if (!low) { out.push(turn(ball([-1.2, 0.8, 4.7], [4.9, 4.4, 2], (x, y, z) => (x > 0.72 ? low1 : strand(x, y, z)), g, hairy), [0, 0, 0], 0, 0, -0.14)); for (const y of [3.6, 1.6]) out.push(limb([2, y, 5.2], [-4.6, y + 0.3, 3.9], 1.4, (_u, _v, w) => (Math.abs(w) < 0.3 ? hi : h), g, 0.4)); } bangs([2.6, 1.8, 1, 0.4, 0, 0, 1.4], 3.7, -0.8); nape(); break;
    case 'topcurls': out.push(ball([0, -0.35, 0.2], [5.45, 5.15, 5.3], (_x, y, z) => (y < 0.4 && z > -0.45 && z < 0.5 ? mix(h, k.skin[1], 0.35) : null), g)); cap(0.52, 0.4, [5.6, 5.3, 5.6], 0.3); for (const [x, y, z] of [[-3.6, 3, 4], [-1.3, 4, 4.4], [1.2, 4.1, 4.3], [3.6, 3, 4], [-3.9, 0.4, 5], [-1.4, 1.4, 6.2], [1.4, 1.2, 6.3], [3.9, 0.2, 5], [-2.4, -2.4, 5.4], [0.2, -1.6, 6.2], [2.6, -2.4, 5.4]] as V3[]) if (!low || z < 4.2) out.push(ball([x, y, z], [1.9, 1.8, 1.7], (u, _v, w) => (Math.abs(Math.hypot(u + 0.2, w - 0.2) - 0.45) < 0.13 && w > -0.1 ? hi : h), g + 40 + Math.round(x + z))); break;
    case 'curtain': cap(0.46, -0.35); for (const x of [-1, 1]) { out.push(limb([x * 0.4, 4.4, 4.6], [x * 4.4, 3.6, 0.6], 1.8, (_u, _v, w) => (w > -0.55 && w < -0.2 ? hi : h), g, 0.7), limb([x * 4.3, 3.6, 1], [x * 5.4, 1.6, -2.4], 1.5, h, g, 0.15)); tuft(x * 1.5, 0.8, 4, 1.6, 0); } nape(); break;
    case 'mullet': cap(0.42, -0.02, [5.8, 5.6, 6]); bangs([2.6, 3, 2.4, 3.2, 2.4, 3, 2.6], 3.5, 0.3); if (!low) tousled(); for (const x of [-3.6, -1.8, 0, 1.8, 3.6]) out.push(limb([x, -4.2, 0], [x * 1.25, -4.8, -8.4 + Math.abs(x) * 0.5], 2, (_u, _v, w) => (w > 0.2 ? low1 : w > -0.2 ? hi : h), g, 0.12)); break;
    case 'cornrows': out.push(ball([0, -0.35, 0.25], [5.5, 5.2, 5.4], (x, y, z) => (z < (y > 0.42 ? 0.5 : y > -0.05 ? 0.06 : -0.6) ? null : Math.abs(((x * 3.4 + 9) % 1) - 0.5) < 0.12 ? mix(h, k.skin[1], 0.62) : Math.floor((y + z * 0.6 + 4) * 7) % 2 ? h : hi), g)); for (const x of [-3.4, -1.2, 1.2, 3.4]) for (let i = 0; i < 3; i++) out.push(ball([x, -4.8, -2.6 - i * 1.9], [1.05, 1.05, 1.15], (_u, _v, w) => (w > 0.2 ? hi : h), g + 40 + i)); break;
    case 'shag': cap(0.38, -0.5, [5.9, 5.7, 5.9]); bangs([4.6, 3.6, 4.2, 3, 4, 3.4, 4.6], 3.6, 0.5); if (!low) tousled(); for (let i = 0; i < 11; i++) { const t = 1.2 + (i / 10) * (TAU - 2.4); tuft(t, 0.4, 6.4 + (i % 3) * 1.3, 1.9, Math.sin(t) * 0.8, 1.1); } break;
    case 'sidebraid': cap(0.42, -0.2); bangs([4, 3.4, 2.6, 1.8, 0.8, 1.4, 3], 3.7, -0.4); for (let i = 0; i < 5; i++) out.push(ball([4.6 - i * 0.12, 1.4 + i * 0.5, -3 - i * 2], [1.9 - i * 0.1, 1.8 - i * 0.1, 1.4], (u, _v, w) => (w > 0.3 || Math.abs(u - w * 0.6) < 0.14 ? hi : h), g + 40 + i)); out.push(ball([4, 4, -12.6], [1.1, 1.1, 0.8], k.accent, g + 46), limb([4, 4, -13], [3.9, 4.2, -15], 1.2, h, g + 47, 0.2)); break;
    case 'longbraid': cap(0.42, -0.05); bangs([3.6, 2.6, 1.4, 0, 1.4, 2.6, 3.6], 3.7, 0); for (let i = 0; i < 7; i++) out.push(ball([Math.sin(i) * 0.25, -5.6 - i * 0.12, -1 - i * 2], [2.2 - i * 0.12, 1.7, 1.45], (u, _v, w) => (w > 0.35 || Math.abs(u - w * 0.6) < 0.14 ? hi : h), g + 40 + i)); out.push(ball([0, -6.4, -14.6], [1.2, 1.2, 0.8], k.accent, g + 48), limb([0, -6.4, -15], [0, -6.5, -17], 1.3, h, g + 49, 0.2)); break;
    case 'spacebuns': cap(0.42, -0.05); bangs([3.8, 3, 3.4, 2.4, 3.4, 3, 3.8], 3.6, 0.1); if (!topped) for (const x of [-1, 1]) out.push(ball([x * 4.2, -0.8, 6], [2.7, 2.6, 2.5], (u, v, w) => (Math.abs(Math.sin(Math.atan2(u, w) * 1.5 + v * 3)) < 0.24 ? low1 : w > 0.1 && w < 0.5 ? hi : h), g + 40, hairy), ball([x * 3.4, -0.6, 4.4], [2.2, 2.1, 0.8], k.accent, g + 41)); for (const x of [-1, 1]) tuft(x * 1.35, 0.6, 5, 1.2, 0); break;
    case 'lowbun': cap(0.46, -0.05); bangs([3.4, 2.2, 0.8, 0, 0.8, 2.2, 3.4], 3.7, 0); out.push(ball([0, -6, -2], [2.9, 2.4, 2.6], (u, v, w) => (Math.abs(Math.sin(Math.hypot(u, w) * 7 + v)) < 0.24 ? low1 : w > 0.1 && w < 0.5 ? hi : h), g + 40, hairy), ball([0, -5, -1.4], [2.1, 1, 1.9], k.accent, g + 41)); for (const x of [-1, 1]) tuft(x * 1.4, 0.4, 4.6, 1, x * 0.2); break;
    case 'highpony': cap(0.46, -0.05); bangs([3.2, 2, 0.8, 0, 0.8, 2, 3.2], 3.7, 0); if (!topped) out.push(ball([0, -3.4, 6], [1.9, 1.9, 1.3], k.accent, g + 41), limb([0, -3.8, 6.4], [0, -7, 6], 2, h, g + 40)); for (let i = 0; i < 6; i++) out.push(ball([(i % 2 ? 0.6 : -0.6), -6.9 - (i % 2) * 0.4, (topped ? 1.6 : 5) - i * 2.3], [2.4 - i * 0.12, 2, 1.9], (_u, _v, w) => (w > 0.2 ? hi : w < -0.5 ? low1 : h), g + 40, hairy)); break;
    case 'hime': cap(0.36, -0.6); bangs([3.8, 3.9, 3.8, 3.9, 3.8, 3.9, 3.8], 3.6, 0); out.push(ball([0, 0.1, 1.5], [5.75, 5.35, 2.4], (x, y, z) => (y > 0.3 && z > -0.62 ? strand(x, y, z * 0.4 + 0.3) : null), g, hairy), column(0, -1.2, -12.4, 3.4, 5.9, 4.7, (x, y, z) => (y > 0.25 ? null : Math.abs(((Math.atan2(x, y) * 2.4 + 20) % 1) - 0.5) < 0.08 && z < 0.5 ? low1 : z > 0.4 && z < 0.55 ? hi : h), g, { ...hairy, taper: 0.93 })); for (const x of [-1, 1]) out.push(limb([x * 4.7, 1.5, 1.6], [x * 4.8, 1.8, -5.6], 1.35, (_u, _v, w) => (w > -0.45 && w < -0.2 ? hi : h), g, 0.9)); break;
    case 'longcurly': cap(0.35, -0.5); for (const [x, y, z] of [[-4, 2.8, 3.4], [-1.5, 4.1, 3.9], [1.4, 4.2, 3.8], [4, 2.8, 3.4], [-2.8, 0.4, 5.6], [0.2, 1.2, 6], [2.8, -0.4, 5.6], [0, -4.4, 4]] as V3[]) if (!low || z < 3.6) out.push(ball([x, y, z], [2.1, 2, 1.9], curl, g + 40 + Math.round(x + z))); for (let r = 0; r < 5; r++) for (let i = 0; i < 7; i++) { const t = 1.25 + ((i + (r % 2) * 0.5) / 6.5) * (TAU - 2.5), z = 1.6 - r * 2.7; out.push(ball([Math.sin(t) * (5.6 + (r === 2 ? 0.5 : 0)), Math.cos(t) * 5 - 0.4, z], [2.1, 2, 2], curl, g + 40 + ((i + r) % 3))); } break;
    case 'crownbraid': cap(0.44, -0.05); bangs([3.2, 2.2, 1, 0, 1, 2.2, 3.2], 3.6, 0); for (let i = 0; i < 18; i++) { const t = (i / 18) * TAU; if (!topped) out.push(ball([Math.sin(t) * 5.45, Math.cos(t) * 5 - 0.4, 2.7 + Math.cos(t) * 0.9], [1.2, 1.2, 1.25], (u, _v, w) => (Math.abs(u - w * 0.7) < 0.2 ? hi : h), g + 40 + (i % 2))); } if (!topped) for (const [t, c] of [[0.7, C.pink], [-0.5, C.white], [2.4, C.gold]] as const) out.push(ball([Math.sin(t) * 6, Math.cos(t) * 5.9 - 0.4, 3 + Math.cos(t) * 0.9], [0.9, 0.9, 0.9], c, g + 44)); nape(); break;
    case 'sidelong': cap(0.42, -0.5); bangs([0.6, 1.4, 2.4, 3.2, 3.8, 4.4, 5], 3.8, 0.9); out.push(ball([2.4, -2, -3], [4.6, 3.4, 6.6], (x, y, z) => (y > 0.62 ? null : strand(x, y, z * 0.5 + 0.2)), g, hairy)); for (let i = 0; i < 4; i++) out.push(ball([5.2 - (i % 2) * 0.5, 1.6 + i * 0.4, -1.4 - i * 2.6], [2, 2, 2], (_u, _v, w) => (w > 0.2 ? hi : w < -0.55 ? low1 : h), g, hairy)); out.push(limb([4.6, 2.8, -10], [3.4, 3, -13], 1.6, h, g, 0.12)); tuft(-1.5, 1, 3.4, 1.4, 0); break;
    case 'flipbob': cap(0.38, -0.55); bangs([4, 3.2, 2.2, 1.4, 2.4, 3.4, 4], 3.7, 0.4); out.push(ball([0, -1.4, -1.4], [5.9, 4.6, 3.6], (x, y, z) => (y > 0.5 ? null : strand(x, y, z * 0.5 + 0.1)), g, hairy)); for (let i = 0; i < 9; i++) { const t = 1.25 + (i / 8) * (TAU - 2.5), x = Math.sin(t), y = Math.cos(t); out.push(limb([x * 4.8, y * 4.2 - 0.4, -3.4], [x * 8, y * 6.6 - 0.4, -4.4], 1.7, (_u, _v, w) => (w < 0 ? hi : h), g, 0.12)); } break;
    case 'afropuffs': cap(0.44, -0.05, [5.5, 5.25, 5.4]); for (const x of [-1, 1]) { const at: V3 = topped ? [x * 6.4, -1.6, -2] : [x * 5.4, -0.8, 5.4]; out.push(ball(at, topped ? [3.1, 3.1, 3.2] : [3.7, 3.5, 3.6], (u, v, w) => (Math.sin(u * 11) + Math.sin(w * 12 + 1) + Math.sin(v * 11) > 1.4 ? hi : h), g + 40, { fold: (u, v, w) => (Math.sin(u * 13 + 2) + Math.sin(w * 14) + Math.sin(v * 13) > 1.9 ? -1 : 0) }), ball([x * (topped ? 5 : 3.6), -0.6, topped ? -1.6 : 3.8], [1.6, 1.8, 1.4], k.accent, g + 41)); } break;
    case 'slick': cap(0.5, 0, [5.6, 5.4, 5.8]); if (!low) for (const x of [-3.6, -1.8, 0, 1.8, 3.6]) out.push(limb([x, 4.2 - Math.abs(x) * 0.3, 4], [x * 1.05, -3.6, 4.6], 1.5, (_u, _v, w) => (Math.abs(w + 0.3) < 0.3 ? hi : h), g, 0.7)); nape(); break;
    case 'pixie': cap(0.4, -0.25); bangs([4.6, 4.4, 3.8, 3, 2, 1.2, 0.6], 3.8, -0.9); for (const x of [-1, 1]) tuft(x * 1.5, 0.8, 3.6, 1.4, x * -0.4); nape(); if (!low) for (const [x, y] of [[-2, -2], [1, -2.6], [3, -1]]) out.push(limb([x, y, 5.2], [x + 1, y - 1.6, 6.8], 1.5, h, g, 0.12)); break;
    case 'mohawk': out.push(ball([0, -0.35, 0.3], [5.4, 5.1, 5.3], (_x, y, z) => (y < 0.3 && z > -0.3 && z < 0.75 ? mix(h, k.skin[1], 0.6) : null), g)); for (let i = 0; i < 6; i++) { const y = 4 - i * 1.9; out.push(limb([0, y, 3.4 - Math.abs(i - 2) * 0.4], [0.2, y - 1 + (i < 2 ? 1 : 0), topped ? 4 : 9.4 - Math.abs(i - 1.8) * 1.2], 1.75, (_x, _y, w) => (w > 0.1 ? hi : h), g, 0.25)); } break;
  }
}

/** Lo que va en la cabeza. */
function wear(k: Look, out: Part[]) {
  const { extra: e } = k, [m, d, a] = k.hat ?? [k.main, k.shade, k.accent], g = G.extra, ring = (z0: number, z1: number, r: number, p: Paint, taper = 1) => out.push(column(0, -0.3, z0, z1, r, r * 0.95, p, g, { taper }));
  if (k.outfit === 'space') out.push(ball([0, -0.2, 0.2], [7.2, 6.9, 7], (x, y, z) => (y > 0.3 && Math.hypot(x, (z + 0.02) * 0.95) < 0.76 ? (x < -0.3 && z > 0.3 && x + z < 0.24 && x + z > 0.02 ? C.white : null) : Math.abs(x) > 0.86 ? a : C.white), g, { shiny: true }));
  // La capucha del dinosaurio: deja la cara al aire, con cresta, ojos y dientes.
  if (k.outfit === 'dino') { out.push(ball([0, -0.5, 0.5], [6.5, 6.1, 6.5], (x, y, z) => (y > 0.25 && Math.hypot(x * 0.95, z + 0.24) < 0.76 ? null : z < 0.6 && y > 0.1 && Math.hypot(x * 0.95, z + 0.24) < 0.86 ? C.cream : k.main), g)); for (const x of [-1, 1]) out.push(ball([x * 3, 3.2, 6], [1.5, 1.3, 1.6], (u, v, w2) => (v > 0.3 && Math.hypot(u, w2) < 0.55 ? C.ink : C.white), g + 1)); for (const [y, h] of [[2, 6.8], [-1, 7], [-3.9, 5.2], [-5.6, 2.2]]) out.push(limb([0, y, h - 0.6], [0, y - 1.4, h + 1.7], 1.5, k.accent, g + 2, 0.15)); if (e !== 'glasses' && e !== 'sunglasses' && e !== 'beard' && e !== 'mustache') return; }
  if (k.outfit === 'space' && e !== 'glasses' && e !== 'sunglasses' && e !== 'beard') return; // El casco no deja lugar.
  const first = out.length;
  if (e === 'glasses' || e === 'sunglasses') for (const x of [-1, 1]) for (let i = 0; i < 5; i++) { const on = (t: number): V3 => [x * 5.2 * Math.sin(t), 4.88 * Math.cos(t), -0.6]; out.push(limb(on(0.9 + i * 0.16), on(1.06 + i * 0.16), 0.3, C.ink, g)); }
  if (e === 'cap') { out.push(ball([0, -0.3, 1.9], [6, 5.8, 4.7], (x, y, z) => (z < 0 ? null : z > 0.94 ? a : y > 0.5 && Math.abs(x) < 0.4 && z > 0.2 && z < 0.6 ? a : Math.abs(Math.sin(Math.atan2(x, y) * 2)) < 0.07 ? d : m), g)); out.push(turn(ball([0, 6, 2.6], [4.4, 3.3, 0.7], d, g + 1), [0, 4, 2.6], 0, 0.06)); }
  if (e === 'beanie') { out.push(ball([0, -0.4, 1.8], [6, 5.8, 5.4], (x, y, z) => (z < 0.1 ? null : Math.floor(Math.atan2(x, y) * 5 + 40) % 2 ? m : d), g), ball([0, -0.4, 7.6], [1.9, 1.9, 1.7], a, g + 1)); ring(1.4, 3.6, 6.2, (x, y) => (Math.floor(Math.atan2(x, y) * 7 + 50) % 2 ? a : C.white)); }
  if (e === 'crown') { out.push(column(0, -0.2, 3.6, 5.6, 4.6, 4.4, (x, y, z) => (z > 0.9 ? C.amber : Math.abs(Math.sin(Math.atan2(x, y) * 2.5)) < 0.22 && z < 0.4 ? C.coral : C.gold), g, { shiny: true })); for (let i = 0; i < 7; i++) { const t = (i / 7) * TAU, x = Math.sin(t) * 4.3, y = Math.cos(t) * 4.1; out.push(limb([x, y - 0.2, 5.4], [x * 1.08, y * 1.08 - 0.2, 7.8], 1.05, C.gold, g, 0.3), ball([x * 1.08, y * 1.08 - 0.2, 8], [0.6, 0.6, 0.6], C.cream, g)); } }
  if (e === 'gaucho') { ring(2.9, 3.7, 9, (_x, _y, z) => (z > 0 ? C.wood : C.brown)); out.push(column(0, -0.3, 3.6, 7.4, 5, 4.7, (_x, _y, z) => (z < -0.45 ? C.bark : C.wood), g, { taper: 0.82 })); }
  if (e === 'party') out.push(column(0, 0, 4.2, 12, 3.4, 3.3, (_x, _y, z) => (Math.floor((z + 1) * 3) % 2 ? C.gold : C.coral), g, { taper: 0.08 }), ball([0, 0, 12], [1.3, 1.3, 1.2], C.sky, g + 1));
  if (e === 'cat') for (const x of [-1, 1]) out.push(turn({ ...limb([0, 0, 0], [0, 0, 4.4], 2.3, k.style === 'bald' ? C.coal : k.hair[0], g, 0.05), c: [x * 3.5, 0, 6] }, [x * 3.5, 0, 4], 0, 0, x * 0.3), turn({ ...limb([0, 0, 0], [0, 0, 3], 1.3, C.pink, g, 0.05), c: [x * 3.5, 1.3, 5.6] }, [x * 3.5, 0, 4], 0, 0, x * 0.3));
  const dome = (r: number, p: Paint, z = 1.9, up = 4.7) => out.push(ball([0, -0.3, z], [r, r * 0.97, up], p, g));
  if (e === 'wizard') { const c = '#5a4aa8', s = '#41347f'; ring(2.8, 3.6, 8.8, (_x, _y, z) => (z > 0 ? c : s)); out.push({ ...column(0, -0.3, 3.4, 9.4, 5.2, 4.9, (x, y, z) => { if (z < -0.62) return C.gold; const u = Math.atan2(x, y) * 1.6 + 9, v = z * 2.2 + 9; return Math.abs((u % 1) - 0.5) + Math.abs((v % 1) - 0.5) < 0.24 ? C.gold : c; }, g, { taper: 0.42 }) }, limb([0, -0.3, 8.8], [1.6, -1.2, 13], 2.4, c, g, 0.15)); }
  if (e === 'tophat') { ring(2.8, 3.5, 7.8, (_x, _y, z) => (z > 0 ? '#3a3750' : '#262439')); out.push(column(0, -0.3, 3.4, 10, 4.9, 4.7, (_x, _y, z) => (z < -0.5 ? a : '#3a3750'), g, { taper: 1.08 })); }
  if (e === 'bunny') for (const x of [-1, 1]) out.push(turn({ ...limb([0, 0, 0], [0, 0, 6.6], 1.7, C.white, g, 0.75), c: [x * 2.5, -0.4, 8] }, [x * 2.5, 0, 4.6], 0, 0, x * 0.2), turn({ ...limb([0, 0, 0], [0, 0, 5], 0.95, C.pink, g, 0.7), c: [x * 2.5, 0.8, 7.9] }, [x * 2.5, 0, 4.6], 0, 0, x * 0.2));
  if (e === 'charro') { const c = '#35304a'; out.push(column(0, -0.3, 2.7, 4.7, 8.3, 7.8, (x, y, z) => (z > 0.86 && Math.hypot(x, y) > 0.86 ? C.gold : z > 0.9 ? c : z > 0.5 ? C.gold : Math.floor(Math.atan2(x, y) * 4 + 20) % 2 && z > -0.1 && z < 0.3 ? C.gold : c), g, { taper: 1.25 }), column(0, -0.3, 3.8, 9.6, 5.1, 4.8, (x, y, z) => (z < -0.5 ? C.gold : Math.floor(Math.atan2(x, y) * 3 + 20) % 2 && z > -0.2 && z < 0.1 ? C.gold : c), g, { taper: 0.62 })); }
  if (e === 'santahat') { dome(5.8, (_x, _y, z) => (z < 0.1 ? null : '#d23b46'), 1.9, 5); out.push(limb([0.6, -0.6, 5.8], [4.6, -1.6, 8.2], 3.1, '#d23b46', g, 0.6), limb([4.6, -1.6, 8.2], [7, -1.8, 5.4], 1.8, '#d23b46', g, 0.6), ball([7.4, -1.8, 4.4], [1.6, 1.6, 1.6], C.white, g + 1)); ring(1.5, 3.7, 6.4, C.white); }
  // Ala levantada adelante y atrás, con ribete dorado y calavera.
  if (e === 'tricorn') { const c = '#3a3750', flap = (skull: boolean): Paint => (x, _y, z) => (z < -0.55 ? null : Math.hypot(x, z) > 0.86 ? C.gold : skull && Math.hypot(x * 2.6, z - 0.16) < 0.36 ? (Math.abs(Math.abs(x) - 0.06) < 0.032 && z > 0.08 && z < 0.26 ? c : C.white) : skull && z < -0.1 && z > -0.34 && Math.abs(Math.abs(x) - Math.abs(z + 0.22) * 1.1) < 0.05 ? C.white : c); dome(5.5, (_x, _y, z) => (z < 0 ? null : '#4d4968'), 3, 5.4); ring(2.6, 3.6, 6.3, c); out.push(ball([0, 4.6, 5], [8.6, 1.5, 4.4], flap(true), g + 1), ball([0, -5, 5], [8.6, 1.5, 4.4], flap(false), g + 1)); }
  if (e === 'horns') for (const x of [-1, 1]) out.push(limb([x * 3.2, 0.6, 4.4], [x * 4.6, 0.8, 7], 1.3, C.red, g, 0.75), limb([x * 4.6, 0.8, 7], [x * 3.7, 0.9, 9.2], 0.98, C.coral, g, 0.15));
  if (e === 'viking') { dome(6.1, (x, y, z) => (z < 0 ? null : Math.abs(x) < 0.12 || (Math.abs(y) < 0.1 && z > 0.2) ? C.gold : C.silver), 2, 5); ring(1.8, 3.2, 6.3, (x, y) => (Math.floor(Math.atan2(x, y) * 3 + 20) % 2 ? C.gold : C.amber)); for (const x of [-1, 1]) out.push(limb([x * 5.4, -0.3, 4], [x * 8.6, -0.3, 5], 1.5, C.bone, g + 1, 0.8), limb([x * 8.6, -0.3, 5], [x * 9, -0.3, 9], 1.2, C.cream, g + 1, 0.15)); }
  if (e === 'flowers') for (let i = 0; i < 12; i++) { const t = (i / 12) * TAU, at: V3 = [Math.sin(t) * 5.9, Math.cos(t) * 5.6 - 0.3, 3.5]; out.push(ball(at, [1.5, 1.4, 1.35], [C.pink, C.gold, C.white, C.coral][i % 4], g + (i % 2)), ball([at[0] * 1.18, at[1] * 1.18, 3.6], [0.55, 0.55, 0.55], i % 4 === 1 ? C.coral : C.gold, g + 2)); }
  if (e === 'frog') { const c = '#6cb85a'; dome(6.1, (x, y, z) => (z < 0.05 ? null : y > 0.5 && Math.abs(z - 0.3 - x * x * 0.25) < 0.045 && Math.abs(x) < 0.5 ? '#3d7a3a' : y > 0.5 && Math.abs(Math.abs(x) - 0.58) < 0.1 && z > 0.18 && z < 0.34 ? C.pink : c), 1.8, 5.4); for (const x of [-1, 1]) out.push(ball([x * 3.2, 1.6, 7], [2, 1.9, 2], (u, v, w2) => (v > 0.2 && Math.hypot(u, w2) < 0.62 ? (Math.hypot(u, w2) < 0.36 ? C.ink : C.white) : c), g + 1)); }
  if (e === 'bandana') { dome(6, (x, y, z) => (z < 0.05 ? null : Math.abs(((Math.atan2(x, y) * 2.2 + 9) % 1) - 0.5) + Math.abs(((z * 2.6 + 9) % 1) - 0.5) < 0.2 ? C.white : z < 0.2 ? d : m), 1.8, 4.7); out.push(ball([0, -6.1, 1.8], [1.3, 1, 1.1], d, g + 1), limb([0, -6.2, 1.6], [-1.8, -7.4, -1.6], 1, m, g + 1, 1.2), limb([0, -6.2, 1.6], [1.6, -7.4, -0.8], 1, m, g + 1, 1.2)); }
  if (e === 'headband') ring(1.5, 3.1, 6.35, (x, y, z) => (z > 0.9 && Math.hypot(x, y) < 0.86 ? null : Math.abs(z) < 0.3 ? C.white : m));
  if (e === 'ribbon') { for (const x of [-1, 1]) out.push(turn(ball([3.4 + x * 1.9, 2.2, 5.2], [1.9, 1, 1.5], (u) => (u * x < -0.35 ? d : m), g), [3.4, 2.2, 5.2], 0, 0, 0.5)); out.push(ball([3.4, 2.8, 5.2], [0.85, 0.8, 0.85], a, g + 1)); }
  if (e === 'beret') { ring(2.7, 3.9, 5.7, d); out.push(turn(ball([0.9, -0.5, 5], [6.9, 6.4, 2.2], m, g), [0, 0, 4.6], 0, 0, 0.16), limb([1.4, -0.5, 6.8], [1.6, -0.5, 8.2], 0.5, d, g + 1)); }
  // Gorra de fresa: copa inflada con semillas, cinta blanca y una hoja de visera.
  if (e === 'berrycap') { const seeds: V3[] = [[0, 0.62, 0.78], [-0.45, 0.72, 0.52], [0.45, 0.72, 0.52], [-0.82, 0.5, 0.3], [0.82, 0.5, 0.3], [0, 0.95, 0.3], [-0.95, -0.15, 0.32], [0.95, -0.15, 0.32], [-0.6, 0, 0.8], [0.6, 0, 0.8], [-0.7, -0.62, 0.36], [0.7, -0.62, 0.36], [0, -0.93, 0.36], [0, -0.55, 0.83], [-0.36, -0.75, 0.55], [0.36, -0.75, 0.55]]; ring(2.5, 4.7, 6.1, (_x, _y, z) => (z < -0.6 ? C.silver : C.white)); out.push(ball([0, -0.7, 5.3], [7.3, 6.8, 4.5], (x, y, z) => { if (z < -0.36 + Math.max(0, y) * 0.2) return null; for (const [a1, b1, c1] of seeds) { const r = Math.hypot(x - a1, y - b1, (z - c1) * 0.75); if (r < 0.14) return r < 0.06 ? BERRY.pink : BERRY.deep; } return z < -0.12 ? BERRY.hot : BERRY.pink; }, g), ball([2, 4.9, 3], [3.2, 1.7, 0.5], BERRY.deep, g + 1), turn(ball([-2.6, 5.7, 3.1], [4.4, 2, 0.65], (x, y) => (Math.abs(y - 0.05) < 0.16 && x < 0.7 ? BERRY.lime : BERRY.leaf), g + 2), [-2.6, 5.7, 3.1], -0.45, -0.12, 0.08)); }
  if (e === 'straw') { ring(2.8, 3.5, 9, (x, y, z) => (z < 0 ? C.amber : Math.floor(Math.hypot(x, y) * 9) % 2 ? '#f0cf86' : '#e2b868')); out.push(column(0, -0.3, 3.4, 6.9, 5.1, 4.8, (_x, _y, z) => (z < -0.25 ? a : Math.floor((z + 1) * 6) % 2 ? '#f0cf86' : '#e2b868'), g, { taper: 0.86 })); }
  if (e === 'bigbow') { for (const x of [-1, 1]) out.push(turn(ball([x * 3, -0.6, 7], [3, 1.3, 2.3], (u) => (u * x < -0.4 ? d : m), g), [0, -0.6, 7], 0, 0, x * -0.18), limb([x * 0.6, -1, 6.6], [x * 2.6, -2.2, 3.6], 1, d, g, 1.3)); out.push(ball([0, 0, 7], [1.2, 1.3, 1.3], d, g + 1)); }
  if (e === 'earrings') for (const x of [-1, 1]) out.push(ball([x * 5.7, 0.7, -3], [0.8, 0.8, 0.8], C.gold, g + 1, { shiny: true }), ball([x * 5.7, 0.8, -4.6], [0.95, 0.9, 1.1], a, g + 2, { shiny: true }));
  if (e === 'sunhat') { ring(2.7, 3.4, 10.6, (x, y, z) => (z < 0 ? C.silver : Math.hypot(x, y) > 0.92 ? a : '#efd9a8')); out.push(column(0, -0.3, 3.3, 6.6, 5.3, 5, (_x, _y, z) => (z < 0.1 ? m : '#fbeecb'), g, { taper: 0.94 }), ball([0, -0.3, 6.5], [4.9, 4.6, 1.8], '#fbeecb', g), ball([4.2, 3.2, 4.4], [1.5, 1.2, 1.4], a, g + 1)); }
  if (e === 'butterfly') { for (const x of [-1, 1]) out.push(turn(ball([3.6 + x * 1.5, 3, 4.6], [1.5, 0.7, 1.8], (u, _v, q) => (Math.hypot(u, q) > 0.7 ? d : m), g), [3.6, 3, 4.6], 0, 0, x * 0.35)); out.push(limb([3.6, 3.6, 3.4], [3.6, 3.6, 5.8], 0.5, C.ink, g + 1)); }
  if (e === 'tiara') { for (let i = 0; i < 9; i++) { const t = ((i - 4) / 4) * 1.35, x = Math.sin(t) * 5.3, y = Math.cos(t) * 4.9 - 0.3, h = 2.6 - Math.abs(i - 4) * 0.42; out.push(limb([x, y, 3.4], [x * 1.02, y * 1.02, 4.2 + h], 0.85, C.silver, g, 0.4), ball([x, y, 3.6], [1.1, 0.9, 0.6], C.white, g)); } out.push(ball([0, 5, 4.6], [0.9, 0.7, 1], C.pink, g + 1, { shiny: true })); }
  if (e === 'backcap') { out.push(ball([0, -0.3, 1.9], [6, 5.8, 4.7], (x, y, z) => (z < 0 ? null : z > 0.94 ? a : y > 0.6 && Math.abs(x) < 0.34 && z < 0.34 ? null : y > 0.6 && Math.abs(x) < 0.42 && z < 0.42 ? a : Math.abs(Math.sin(Math.atan2(x, y) * 2)) < 0.07 ? d : m), g), turn(ball([0, -6.2, 2], [4.2, 3, 0.7], d, g + 1), [0, -4, 2.4], 0, -0.16)); }
  if (e === 'flatcap') { ring(2.2, 3.4, 5.9, '#6d6458'); out.push(turn(ball([0, 0.2, 4.4], [6.3, 6.5, 2.4], (x, y) => { const p = Math.abs(((x * 2.4 + 9) % 1) - 0.5) < 0.12, q = Math.abs(((y * 2.4 + 9) % 1) - 0.5) < 0.12; return p || q ? '#6d6458' : '#948a7a'; }, g), [0, 0, 4], 0, 0.14), turn(ball([0, 5.8, 2.9], [4, 2.4, 0.6], '#5a5248', g + 1), [0, 4, 2.9], 0, 0.1)); }
  if (e === 'pearlband') for (let i = 0; i < 13; i++) { const t = ((i - 6) / 6) * 1.5; out.push(ball([Math.sin(t) * 5.9, 0.9, 0.4 + Math.cos(t) * 5.9], [0.95, 0.9, 0.95], i % 3 ? C.white : a, g + (i % 2), { shiny: true })); }
  if (e === 'bear') for (const x of [-1, 1]) out.push(ball([x * 4.2, 0, 5.8], [2.3, 1.3, 2.2], '#9a6844', g), ball([x * 4.2, 1, 5.8], [1.3, 0.8, 1.2], '#e9c39c', g));
  if (e === 'cowboy') { const c = '#b57d48', s = '#8a5a34'; for (const x of [-1, 1]) out.push(turn(ball([x * 6, -0.2, 3.7], [4, 7.4, 0.8], (_x, _y, z) => (z > 0 ? c : s), g), [x * 4, 0, 3.4], 0, 0, x * -0.42)); ring(2.8, 3.6, 7.4, (_x, _y, z) => (z > 0 ? c : s)); out.push(column(0, -0.3, 3.4, 8.2, 5, 4.7, (_x, _y, z) => (z < -0.5 ? a : c), g, { taper: 0.84 }), ball([-2, -0.3, 8.2], [2.4, 3.8, 1.2], c, g), ball([2, -0.3, 8.2], [2.4, 3.8, 1.2], c, g)); }
  if (e === 'firehat') { const c = '#d23b46'; dome(6, (x, y, z) => (z < 0.05 ? null : Math.abs(x) < 0.1 ? C.gold : c), 2, 5.2); out.push(turn(ball([0, -1.4, 2.5], [7.4, 8.4, 0.9], (_x, _y, z) => (z > 0 ? c : '#97283f'), g), [0, 0, 2.5], 0, -0.1), ball([0, 5.3, 5], [1.9, 0.9, 2.2], (x, _y, z) => (Math.hypot(x, z) < 0.45 ? c : C.gold), g + 1)); }
  if (e === 'helm') { dome(6.1, (x, y, z) => (z < 0 ? null : Math.abs(x) < 0.08 ? C.gold : '#b8bfcc'), 1.6, 5.4); out.push(ball([0, -0.4, -0.4], [6.1, 5.9, 5.6], (x, y, z) => (z > 0.36 || y > 0.5 || (y > 0.1 && Math.abs(x) < 0.7) ? null : '#9aa2b2'), g)); ring(1.6, 3, 6.3, (x, y) => (Math.floor(Math.atan2(x, y) * 3 + 20) % 3 ? '#858da0' : C.gold)); out.push(limb([0, 1, 6.8], [0, -3, 9.4], 1.2, a, g + 1, 1.3), limb([0, -3, 9.4], [0, -6.4, 6.4], 1.5, a, g + 1, 0.3)); }
  if (e === 'antennas') for (const x of [-1, 1]) out.push(limb([x * 2, 0.6, 5], [x * 3.4, 1.4, 9], 0.55, C.ink, g), ball([x * 3.5, 1.5, 9.6], [1.3, 1.3, 1.3], C.gold, g + 1));
  if (e === 'veil') { out.push(column(0, -1.2, -11, 4, 7, 6.6, (x, y, z) => (y > -0.34 ? null : z < -0.93 ? C.white : dots(x, y, z, 2.4, 6, 0.14) ? '#d5d2de' : pleat(x, y, 4, 0.14) ? '#dcdae6' : C.white), G.back, { taper: 0.9 }), ball([0, -1.2, 3.6], [6.4, 6, 3.6], (_x, y, z) => (y > 0 || z < -0.2 ? null : C.white), g)); for (let i = 0; i < 7; i++) { const t = ((i - 3) / 3) * 1.2; out.push(ball([Math.sin(t) * 4.8, 1, 0.6 + Math.cos(t) * 5.4], [1.1, 1, 1], i % 2 ? C.white : C.pink, g + 1)); } }
  if (e === 'laurel') for (const x of [-1, 1]) for (let i = 0; i < 6; i++) { const t = 0.35 + i * 0.42, at: V3 = [x * Math.sin(t) * 6, Math.cos(t) * 5.6 - 0.3, 3.2 + (i % 2) * 0.6]; out.push(turn(ball(at, [1.7, 0.8, 0.8], (_x, _y, z) => (z > 0.1 ? C.gold : C.amber), g + (i % 2)), at, x * -t, 0, x * -0.5)); }
  if (e === 'fedora') { const c = '#6e5a48', s = '#54432f'; ring(2.7, 3.4, 8, (_x, _y, z) => (z > 0 ? c : s)); out.push(column(0, -0.3, 3.3, 7.6, 5, 4.8, (_x, _y, z) => (z < -0.4 ? a : c), g, { taper: 0.82 }), ball([0, -0.3, 7.6], [4, 4, 0.8], s, g)); }
  if (e === 'mustache') for (const x of [-1, 1]) out.push(limb([x * 0.2, 5, -2], [x * 2, 4.8, -2.2], 0.85, k.hair[0], G.hair, 0.8), limb([x * 2, 4.8, -2.2], [x * 3.2, 4.4, -1.3], 0.65, k.hair[0], G.hair, 0.2));
  if (e === 'halo') out.push(column(0, 0, 8.4, 9.2, 4.6, 4.4, (x, y) => (Math.hypot(x, y) < 0.7 ? null : C.cream), g));
  if (e === 'chef') { ring(2.6, 5.4, 5.5, C.white); for (const [x, y] of [[-2.8, 1.6], [2.8, 1.6], [-2.8, -2.4], [2.8, -2.4], [0, 3], [0, -0.4]]) out.push(ball([x, y, 7.4], [3.4, 3.3, 2.9], (_x, _y, z) => (z < -0.5 ? C.silver : C.white), g)); }
  if (e === 'fisher') { out.push(ball([0, -0.3, 2.6], [5.7, 5.5, 4.4], (x, y, z) => (z < 0 ? null : z < 0.24 ? C.green : y > 0.4 && Math.abs(x + 0.4) < 0.1 && z < 0.5 ? C.coral : C.leaf), g)); ring(1.8, 3, 8.2, (_x, _y, z) => (z > 0.5 ? C.leaf : C.green), 0.72); }
  if (e === 'headphones') { for (let i = 0; i < 17; i++) { const t = ((i - 8) / 16) * Math.PI; out.push(ball([Math.sin(t) * 6.4, -0.3, 0.2 + Math.cos(t) * 6.4], [1.3, 1.1, 1.1], k.hat ? C.silver : C.slate, g)); } for (const x of [-1, 1]) out.push(ball([x * 6.2, -0.2, -0.7], [1.5, 2.4, 2.6], (u) => (u * x > 0.3 ? (k.hat ? C.white : C.coral) : k.hat ? C.silver : C.coal), g + 1)); }
  if (e === 'flower') { for (let i = 0; i < 5; i++) { const t = (i / 5) * TAU; out.push(ball([4.2 + Math.cos(t) * 1.4, 2.8, 3.4 + Math.sin(t) * 1.4], [1.05, 0.8, 1.05], C.pink, g)); } out.push(ball([4.3, 3.5, 3.4], [0.8, 0.7, 0.8], C.gold, g + 1)); }
  if (e === 'beard') out.push(ball([0, 0.5, -2.3], [4.8, 4.5, 3.9], (x, y, z) => (y > -0.1 && z < 0.12 + Math.abs(x) * 0.3 && !(y > 0.6 && Math.abs(x) < 0.3 && z > -0.34 && z < -0.08) && z < 0.5 ? (Math.floor((x + z) * 6 + 20) % 4 ? k.hair[0] : k.hair[1]) : null), G.hair));
  // Con mucho pelo, lo que va encima se corre hacia afuera para no quedar adentro.
  const [wide, up] = VOLUME[k.style] ?? [1, 0]; if (wide === 1) return;
  for (let i = first; i < out.length; i++) { const p = out[i], [x, y, z] = p.c; if (e === 'headphones') out[i] = { ...p, c: [x * wide, y, z > 0 ? z * (1 + up / 6.4) : z] }; else if (e === 'headband' || e === 'flowers' || e === 'tiara' || e === 'laurel' || e === 'pearlband' || e === 'veil') out[i] = { ...widen(p, wide, wide), c: [x * wide, y * wide, z] }; else if (e === 'flower' || e === 'ribbon' || e === 'butterfly') out[i] = { ...p, c: [x * wide, y * wide * 1.06, z * wide] }; else if (e === 'crown' || e === 'party' || e === 'cat' || e === 'bunny' || e === 'horns' || e === 'bigbow' || e === 'halo' || e === 'bear' || e === 'antennas') out[i] = { ...p, c: [x * (e === 'cat' || e === 'horns' || e === 'bear' ? wide : 1), y, z + up] }; }
}
/** Peinados que abultan: cuánto más anchos y cuánto más altos que una cabeza peinada. */
const VOLUME: Partial<Record<Hair, [number, number]>> = { afro: [1.34, 3.3], curly: [1.2, 1.5], spiky: [1.08, 0.9], short: [1.06, 0.6], swept: [1.07, 0.9], longcurly: [1.18, 1.3], topcurls: [1.06, 1.5], shag: [1.07, 0.7] };
/** Hasta qué altura asoma el pelo debajo de cada gorro. */
const BRIM: Partial<Record<Extra, number>> = { cap: 2.1, beanie: 1.9, chef: 3, gaucho: 3.1, fisher: 2.1, wizard: 3.1, tophat: 3.1, charro: 3, santahat: 2.2, tricorn: 3, viking: 2.3, frog: 2, bandana: 2, beret: 3.2, straw: 3.1, sunhat: 3, backcap: 2.1, flatcap: 2.8, cowboy: 3, firehat: 2.4, helm: 2, fedora: 3, berrycap: 2.8 };
/** Saca de una pieza lo que queda por encima de cierta altura. */
const under = (p: Part, top: number): Part => ({ ...p, paint: (x, y, z) => (p.c[2] + p.axes[0][2] * x + p.axes[1][2] * y + p.axes[2][2] * z > top ? null : typeof p.paint === 'string' ? p.paint : p.paint(x, y, z)) });
