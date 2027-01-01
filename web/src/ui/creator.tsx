import { type KeyboardEvent, type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { AVATAR_DEFAULTS, AVATAR_OPTIONS, type AvatarLook, CLOTHES, type Cloth, MAX, allowed, wearable } from '@la-ofi/core';
import { type Item, SWATCHES, avatarKey, coversLegs, tallness } from '../game/art/character';
import { Doll, Glyph, type GlyphName, Thing } from './creatorArt';
import { fits } from './fits';
import { useFrom, useStore, useUi } from './hooks';
import { Button } from './kit';
import { Recover } from './life';
import { play } from './sound';
import { ui } from './state';

type Full = Required<AvatarLook>;
type Key = keyof AvatarLook;
type Tab = 'general' | 'skin' | 'style' | 'hair' | 'outfit' | 'pants' | 'shoes' | 'extra' | 'more';
const TABS: [Tab, string, GlyphName][] = [['general', 'General', 'general'], ['skin', 'Piel', 'skin'], ['style', 'Peinado', 'hair'], ['hair', 'Color de pelo', 'drop'], ['outfit', 'Ropa', 'shirt'], ['pants', 'Pantalón', 'pants'], ['shoes', 'Calzado', 'shoes'], ['extra', 'Accesorio', 'extra'], ['more', 'Extras', 'more']];
const sold = (part: Cloth['part'], from: number, to: number) => CLOTHES.filter((c) => c.part === part && c.index >= from && c.index < to).sort((a, b) => a.index - b.index).map((c) => c.name);
/** Los nombres siguen el orden de los dibujos en game/art/character.ts. */
const NAMES: Record<Key, string[]> = {
  skin: ['Durazno', 'Clara', 'Trigueña', 'Morena', 'Oscura', 'Rosada'],
  style: ['Corto', 'Largo', 'Melena', 'Moño', 'Rizos', 'Afro', 'Cola de caballo', 'En punta', 'Tupé', 'Calvo', 'Rapado a los lados', 'Trenzas', 'Cresta', 'Flequillo', 'Ondas largas', 'Dos colas', 'Media cola con lazo', 'Rastas', 'Moño masculino', 'Peinado hacia atrás', 'Pixie', 'Rapado', 'Raya al lado', 'Rizos arriba', 'Cortina', 'Largo atrás', 'Trenzas pegadas', 'Despeinado', 'Trenza de lado', 'Trenza larga', 'Dos moños', 'Moño bajo', 'Cola alta', 'Largo con flequillo recto', 'Rizos largos', 'Corona trenzada', 'Largo de lado', 'Puntas hacia afuera', 'Dos pompones', 'Dos colas largas'],
  hair: ['Negro', 'Castaño', 'Pelirrojo', 'Rubio', 'Canoso', 'Turquesa', 'Rosa', 'Violeta', 'Azul', 'Blanco', 'Rubio platino', 'Miel', 'Chocolate', 'Caoba', 'Rojo', 'Durazno', 'Menta', 'Verde', 'Lavanda', 'Fucsia', 'Aguamarina'],
  outfit: ['Traje', 'Sudadera', 'Camisa', 'Bata', 'Chaleco', 'Vestido', 'Camiseta', 'Chaqueta', 'Overol', 'A rayas', 'Uniforme de fútbol', 'Abrigo', ...sold('outfit', 12, 18), 'Camisa a cuadros', 'Chaqueta de jean', 'Sudadera con cierre', 'Suéter', 'Chaqueta universitaria', ...sold('outfit', 23, 34), 'Camiseta sin mangas', 'Cuello alto', 'Camisa hawaiana', 'Polo', 'Blusa y falda', 'Vestido de verano', 'Top corto', 'Blusa con volados', 'Cárdigan', 'Vestido de lunares', 'Overol con falda', ...sold('outfit', 45, 52), 'Camiseta acanalada', 'Camisa de lino', 'Uniforme de básquet', 'Camiseta con botones', 'Chaqueta bomber', 'Chaleco de rombos', 'Blazer', 'Blusa de hombros descubiertos', 'Vestido cruzado', 'Vestido tejido', 'Top de cuello halter', 'Blusa bordada', 'Enterizo', 'Blusa con lazo', 'Vestido de jean', 'Enterizo corto', ...sold('outfit', 68, 88), 'Blusa de fresa', 'Chaleco de diva virtual'],
  color: ['Amarillo', 'Coral', 'Celeste', 'Verde', 'Lila', 'Rosa', 'Gris', 'Crema', 'Turquesa', 'Oscuro', 'Blanco', 'Azul', 'Oliva', 'Vino', 'Rojo', 'Naranja', 'Mostaza', 'Menta', 'Verde bosque', 'Celeste pastel', 'Azul eléctrico', 'Morado', 'Lavanda', 'Fucsia', 'Rosa pastel', 'Marrón', 'Beige', 'Negro'],
  pants: ['Jean', 'Gris', 'Marrón', 'Beige', 'Vino', 'Verde', 'Blanco', 'Negro', 'Jean claro', 'Cargo beige', 'Cargo verde', 'Cargo marrón', 'Short de jean', 'Short negro', 'Short mostaza', 'Deportivo azul', 'Deportivo negro', 'Rosa', 'Falda rosa', 'Falda negra', 'Falda de jean', 'Falda roja', 'Leggings negros', 'Leggings lilas', 'Falda con volados', 'Jean roto', 'Jean oscuro', 'Pantalón de vestir negro', 'Pantalón de vestir gris', 'Camuflado', 'Bermuda a cuadros', 'Jean acampanado', 'Pantalón ancho crema', 'Falda a cuadros', 'Falda larga negra', ...sold('pants', 35, 41), 'Falda de fresa', 'Falda de diva virtual'],
  shoes: ['Clásicas', 'Zapatillas negras', 'Zapatillas rojas', 'Botines azules', 'Botines verdes', 'Botas militares', 'Botas negras', 'Botas de lluvia', 'Zapatos', 'Sandalias', 'Pantuflas', 'Patines', 'Zapatillas azules', 'Botines rojos', 'Botines blancos', 'Botines negros', 'Zapatillas rosas', 'Zapatillas verdes', 'Botas vaqueras', 'Zapatos negros', 'Botines rosas', 'Patines rojos', 'Tacones rojos', 'Tacones negros', 'Bailarinas rosas', 'Bailarinas negras', 'Botas altas', 'Mocasines', 'Zapatillas amarillas', 'Tacones blancos', 'Tacones rosas', 'Botas altas negras', 'Sandalias negras', 'Botas de gamuza', ...sold('shoes', 34, 41), 'Zapatos de fresa con medias', 'Botas de diva virtual con medias'],
  extra: ['Nada', 'Lentes', 'Lentes de sol', 'Auriculares', 'Gorra', 'Gorro de lana', 'Barba', 'Flor', 'Bufanda', 'Mochila', 'Corona', ...sold('extra', 11, 19), 'Gorra gris', 'Gorro violeta', 'Auriculares blancos', 'Gorra azul', ...sold('extra', 23, 33), 'Pañuelo', 'Banda deportiva', 'Lazo para el pelo', 'Boina', 'Sombrero de paja', 'Bigote', 'Moño grande', 'Aretes', 'Pamela', 'Broche de mariposa', ...sold('extra', 43, 44), 'Gorra hacia atrás', 'Boina a cuadros', 'Diadema de perlas', ...sold('extra', 47, 55), 'Gorra de fresa'],
  more: ['Nada', 'Mochila', 'Bufanda', 'Capa', 'Morral', 'Guitarra', 'Medalla', 'Lazo', 'Pollito', 'Mochila gris', 'Bolso blanco', 'Mochila rosa', 'Capa violeta', 'Capa negra', 'Bufanda azul', 'Bufanda verde', 'Collar de perlas', 'Gatito', 'Cartera rosa', 'Cartera negra', 'Cadena dorada', 'Bolso de fresa'],
  gender: ['Masculino', 'Femenino', 'Personalizado'], build: ['Muy delgada', 'Delgada', 'Media', 'Robusta', 'Muy robusta'], height: [], mood: ['Tranquila', 'Contenta', 'Sonriente', 'Risueña', 'Pensativa', 'Sorprendida', 'Enojada', 'Triste'],
};
/** Bufanda y mochila ahora son extras: así se pueden llevar junto con un accesorio. */
const MOVED: Record<number, number> = { 8: 2, 9: 1 };
const SPACE = 17;

function start(look: AvatarLook, wardrobe: string[]): Full {
  const l = { ...AVATAR_DEFAULTS, ...wearable(look, wardrobe) };
  return MOVED[l.extra] && !l.more ? { ...l, more: MOVED[l.extra], extra: 0 } : l;
}
const pick = <T,>(all: T[]) => all[Math.floor(Math.random() * all.length)];

/** Creador de personajes: se usa al entrar y para cambiarse después. Sin `onClose`, todavía no hay a dónde volver. */
export function Creator({ title, action, onDone, onClose, recover = false }: { title: string; action: string; onDone: () => void; onClose?: () => void; recover?: boolean }) {
  const store = useStore(), { avatar } = useUi(), profile = useFrom((s) => s.profile), wardrobe = profile?.wardrobe ?? [];
  const [name, setName] = useState(profile?.name ?? avatar.name), [look, setLook] = useState(() => start(profile?.look ?? avatar.look, wardrobe));
  const [tab, setTab] = useState<Tab>('general'), [step, setStep] = useState(0), [big, setBig] = useState(false), [code, setCode] = useState(false), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null), panel = useRef<HTMLDivElement>(null), id = avatarKey(look), yaw = (step * Math.PI) / 4, drag = useRef<{ x: number; step: number } | null>(null);
  useEffect(() => { panel.current?.scrollTo(0, 0); }, [tab, code]);
  useEffect(() => {
    const key = (e: globalThis.KeyboardEvent) => { if (e.key !== 'Escape') return; if (big) { e.stopPropagation(); setBig(false); } else if (onClose) { e.stopPropagation(); onClose(); } };
    addEventListener('keydown', key, true); return () => removeEventListener('keydown', key, true);
  }, [big, onClose]);

  const set = (p: Partial<Full>) => { play('click'); setLook((l) => ({ ...l, ...p })); };
  /** Lo que se puede elegir: lo que es para todos y lo comprado, según el género. Lo que lleva puesto siempre aparece. */
  const options = (k: Key, gender = look.gender, worn = look[k]) => [...Array(AVATAR_OPTIONS[k]).keys()].filter((i) => (fits(k, i, gender) || i === worn) && (k === 'outfit' || k === 'extra' || k === 'pants' || k === 'shoes' ? allowed(k, i, wardrobe) && !(k === 'extra' && MOVED[i]) : true));
  const random = () => { const gender = look.gender; setLook(Object.fromEntries((Object.keys(AVATAR_OPTIONS) as Key[]).map((k) => [k, (k === 'extra' || k === 'more') && Math.random() < 0.5 ? 0 : k === 'mood' ? pick([0, 0, 1, 2, 3]) : k === 'gender' ? gender : k === 'height' ? 2 + Math.floor(Math.random() * 7) : pick(options(k, gender, -1))])) as unknown as Full); };
  const submit = async () => {
    const n = name.trim(); if (busy) return;
    if (!n) { setCode(false); setTab('general'); setError('Falta tu nombre.'); requestAnimationFrame(() => input.current?.focus()); return; }
    ui.set({ avatar: { name: n, look } });
    // Adentro de una sala alcanza con volver a presentarse; afuera se guarda directo.
    if (store.me) store.join(n, look); else { setBusy(true); const no = await store.saveMe(n, look); setBusy(false); if (no) { setError(no); return; } }
    onDone();
  };
  const spin = {
    onPointerDown: (e: PointerEvent) => { if ((e.target as HTMLElement).closest('button')) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, step }; },
    onPointerMove: (e: PointerEvent) => { if (drag.current) setStep(drag.current.step + Math.round((e.clientX - drag.current.x) / 36)); },
    onPointerUp: () => { drag.current = null; }, onPointerCancel: () => { drag.current = null; },
  };

  /** Una grilla de cosas sueltas, sin el personaje. */
  const grid = (k: Item, label: string) => (
    <div className="tiles" role="group" aria-label={label}>{options(k).map((i) => (
      <button type="button" key={i} aria-pressed={look[k] === i} onClick={() => set({ [k]: i })}><span className="shelf">{(k === 'extra' || k === 'more') && !i ? <Glyph name="none" size={36} /> : <Thing what={k} id={avatarKey({ ...look, ...(k === 'pants' && { outfit: 6 }), [k]: i })} />}</span><span>{NAMES[k][i]}</span></button>
    ))}</div>
  );
  /** Muestras de color: arriba el tono y abajo su sombra. */
  const colors = (k: 'color' | 'skin' | 'hair', label: string) => (
    <div className={`swatches ${k === 'color' ? '' : 'large'}`} role="group" aria-label={label}>{options(k).map((i) => <button type="button" key={i} aria-pressed={look[k] === i} aria-label={NAMES[k][i]} title={NAMES[k][i]} style={{ '--a': SWATCHES[k][i][0], '--b': SWATCHES[k][i][1] } as React.CSSProperties} onClick={() => set({ [k]: i })}><i />{k !== 'color' && <span>{NAMES[k][i]}</span>}</button>)}</div>
  );
  const shop = (k: Cloth['part']) => CLOTHES.some((c) => c.part === k && !wardrobe.includes(c.id)) && <p className="hint">Hay más para comprar con monedas en La Moda, la tienda de la ciudad.</p>;
  const covered = coversLegs(look.outfit);
  const body: Record<Tab, () => ReactNode> = {
    general: () => <>
      <label htmlFor="av-name">Tu nombre</label>
      <div className="named"><input id="av-name" ref={input} value={name} maxLength={MAX.name} onChange={(e) => { setName(e.target.value); setError(''); }} onKeyDown={(e: KeyboardEvent) => { if (e.key === 'Enter') void submit(); }} placeholder="Nombre del personaje..." autoComplete="off" autoFocus={!name} /><span aria-hidden>{name.length}/{MAX.name}</span></div>
      <h4>Género (estilo)</h4>
      <div className="three" role="group" aria-label="Género">{([[0, 'male'], [1, 'female'], [2, 'spark']] as const).map(([i, g]) => <button type="button" key={i} aria-pressed={look.gender === i} onClick={() => set({ gender: i })}><Glyph name={g} size={24} />{NAMES.gender[i]}</button>)}</div>
      <p className="hint">Cambia la silueta y la ropa que aparece. En Personalizado aparece toda.</p>
      <h4>Complexión</h4>
      <div className="builds" role="group" aria-label="Complexión">{options('build').map((i) => <button type="button" key={i} aria-pressed={look.build === i} aria-label={NAMES.build[i]} title={NAMES.build[i]} onClick={() => set({ build: i })}><Doll flat={look.build === i ? '#23478c' : '#a3b4ba'} crop="body" id={avatarKey({ ...look, height: 5, outfit: 6, extra: 0, more: 0, shoes: 0, style: 0, build: i })} /></button>)}</div>
      <h4 id="av-tall">Estatura</h4>
      <div className="tall"><Glyph name="person" size={24} /><input type="range" aria-labelledby="av-tall" aria-valuetext={`${Math.round(tallness(look) * 100)} por ciento`} min={0} max={AVATAR_OPTIONS.height - 1} value={look.height} onChange={(e) => { const height = +e.target.value; setLook((l) => ({ ...l, height })); }} /><Glyph name="person" size={36} /><output>{Math.round(tallness(look) * 100)} %</output></div>
      <h4>Expresión</h4>
      <div className="faces" role="group" aria-label="Expresión">{options('mood').map((i) => <button type="button" key={i} aria-pressed={look.mood === i} onClick={() => set({ mood: i })}><Doll crop="face" id={avatarKey({ ...look, mood: i })} /><span>{NAMES.mood[i]}</span></button>)}</div>
    </>,
    skin: () => colors('skin', 'Piel'), style: () => <>{look.outfit === SPACE && <p className="hint">El casco del traje espacial tapa el pelo.</p>}{grid('style', 'Peinado')}</>, hair: () => colors('hair', 'Color de pelo'),
    outfit: () => <><h4>Color · {NAMES.color[look.color]}</h4>{colors('color', 'Color de ropa')}<h4>Prenda</h4>{grid('outfit', 'Ropa')}{shop('outfit')}</>,
    pants: () => <>{covered && <p className="hint">Con {NAMES.outfit[look.outfit].toLowerCase()} no se ve lo que elijas aquí.</p>}{grid('pants', 'Pantalón')}{shop('pants')}</>,
    shoes: () => <>{grid('shoes', 'Calzado')}{shop('shoes')}</>, extra: () => <>{grid('extra', 'Accesorio')}{shop('extra')}</>, more: () => grid('more', 'Extras'),
  };
  const [, label, icon] = TABS.find(([t]) => t === tab)!, chosen = tab === 'general' ? '' : NAMES[tab][look[tab]];

  return (
    <section className={`maker box ${big ? 'big' : ''}`} role="dialog" aria-label={title}>
      <header>
        <span className="badge"><Glyph name="hanger" size={36} /></span>
        <div className="grow"><h2>{title}</h2><p>Personaliza tu avatar y comienza tu historia en La Ofi</p></div>
        {onClose && <button type="button" className="close" aria-label="Cerrar" onClick={() => { play('click'); onClose(); }}>X</button>}
      </header>
      <div className="look">
        <div className="podium" {...spin}>
          <i className="ground" /><Doll id={id} yaw={yaw} live />
          <button type="button" className="at tl" aria-label={big ? 'Ver más pequeño' : 'Ver en grande'} title={big ? 'Ver más pequeño' : 'Ver en grande'} aria-pressed={big} onClick={() => { play('click'); setBig(!big); }}><Glyph name="expand" /></button>
          <button type="button" className="at tr" aria-label="Al azar" title="Al azar" onClick={() => { play('click'); random(); }}><Glyph name="dice" /></button>
          <button type="button" className="at bl" aria-label="Girar a la izquierda" title="Girar" onClick={() => { play('click'); setStep(step - 1); }}><Glyph name="left" /></button>
          <button type="button" className="at br" aria-label="Girar a la derecha" title="Girar" onClick={() => { play('click'); setStep(step + 1); }}><Glyph name="right" /></button>
        </div>
        <div className="quick"><h4>Vista rápida</h4><div>{([[0, 'De frente'], [2, 'De un lado'], [4, 'De espaldas'], [6, 'Del otro lado']] as const).map(([s, t]) => <button type="button" key={s} aria-label={t} title={t} aria-pressed={((step % 8) + 8) % 8 === s} onClick={() => { play('click'); setStep(s); }}><Doll id={id} yaw={(s * Math.PI) / 4} crop="body" /></button>)}</div></div>
      </div>
      <nav aria-label="Partes del personaje">{TABS.map(([t, text, g]) => <button type="button" key={t} aria-current={tab === t && !code ? 'true' : undefined} onClick={(e) => { play('click'); setCode(false); setTab(t); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' }); }}><Glyph name={g} />{t === 'pants' && look.gender ? 'Pantalón y falda' : text}</button>)}</nav>
      <div className="choice" ref={panel}>
        {code ? <><h3><Glyph name="key" />Tu código personal</h3><Recover onDone={onDone} onBack={() => setCode(false)} /></> : <><h3><Glyph name={icon} />{label}{chosen && <small>{chosen}</small>}</h3>{body[tab]()}</>}
      </div>
      <footer>
        {error && <p className="reason" role="alert">{error}</p>}
        <Button className="roll" onClick={random}><Glyph name="dice" />Al azar</Button>
        {recover && <Button aria-label="Usar mi código personal" aria-pressed={code} onClick={() => setCode(!code)}><Glyph name="key" /><span><span className="long">Usar mi </span>código<span className="long"> personal</span></span></Button>}
        <Button tone="main" className="go-on" disabled={busy} onClick={() => void submit()}><Glyph name="play" />{action}</Button>
      </footer>
    </section>
  );
}
