import { type RefObject, useEffect, useRef, useState } from 'react';
import { type Finish, GROUNDS, HOME_LEVELS, MAX_PIECES, PIECES, type Placed, RUG_COLORS, type RugColor, SHELVES, STOCK, type Shelf, WALLS, homeAt, homeOf } from '@la-ofi/core';
import type { OfficeScene } from '../game/OfficeScene';
import { finishSample, paintRug } from '../game/art/casas';
import { atlasSprite } from '../game/art/furniture';
import atlasUrl from '../assets/atlas.png';
import { useFrom, useNarrow, useStore, useUi } from './hooks';
import { useFollow } from './hud';
import { Button, Tag, Window } from './kit';
import { Coins, useProfile } from './life';
import { play } from './sound';
import { type BuildTab, ui } from './state';

type Scene = RefObject<OfficeScene | null>;
/** Los muebles de tu casa: los que puso el dueño o, si nunca cambió nada, los que vinieron. */
const useItems = (): Placed[] => useFrom((s) => (s.myHome ? s.myHome.items ?? STOCK[s.myHome.home] : NONE));
const NONE: Placed[] = [];
/** Estás adentro de tu propia casa. */
export const useAtHome = () => useFrom((s) => { const me = s.players.find((x) => x.id === s.me); return !!me && !!s.myHome && homeAt(me.x)?.id === s.myHome.home && s.visit === s.owner; });
const coins = (n: number) => `${n} ${n === 1 ? 'moneda' : 'monedas'}`;

let sheet: Promise<HTMLImageElement> | null = null;
const atlas = () => (sheet ??= new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.src = atlasUrl; }));
/** El mismo dibujo que se ve en el mapa. */
function PieceArt({ kind }: { kind: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let on = true; const c = ref.current!, g = c.getContext('2d')!, d = PIECES[kind];
    if (d.on === 'rug') { const r = paintRug(d.w, d.h, RUG_COLORS[kind.split('-')[2] as RugColor]); c.width = r.width; c.height = r.height; g.drawImage(r, 0, 0); return; }
    const parts = (kind === 'silla' ? ['woodNorth', 'seatWood'] : kind === 'sillaOficina' ? ['backNorth', 'seat'] : d.sit && atlasSprite(`${kind}Front-0`) ? [kind, `${kind}Front`] : [kind]).map((n) => atlasSprite(`${n}-0`)!);
    void atlas().then((im) => {
      if (!on) return; const x0 = Math.min(...parts.map((p) => -p.ox)), y0 = Math.min(...parts.map((p) => -p.oy)), x1 = Math.max(...parts.map((p) => p.W - p.ox)), y1 = Math.max(...parts.map((p) => p.H - p.oy)), k = 3;
      c.width = (x1 - x0) * k; c.height = (y1 - y0) * k; for (const p of parts) g.drawImage(im, p.cut!.x, p.cut!.y, p.W * k, p.H * k, (-p.ox - x0) * k, (-p.oy - y0) * k, p.W * k, p.H * k);
    });
    return () => { on = false; };
  }, [kind]);
  return <canvas ref={ref} width={1} height={1} aria-hidden />;
}
const samples = new Map<string, string>();
const Sample = ({ id }: { id: string }) => { let u = samples.get(id); if (!u) samples.set(id, (u = finishSample(id).toDataURL())); return <i style={{ backgroundImage: `url(${u})` }} aria-hidden />; };

const TITLES: Record<BuildTab, string> = { buy: 'Catálogo', chest: 'Baúl', walls: 'Paredes', floors: 'Pisos' };

export function BuildPanel({ scene }: { scene: Scene }) { const { tab } = useUi(); return tab === 'buy' ? <Catalog scene={scene} /> : tab === 'chest' ? <Chest scene={scene} /> : <Finishes key={tab} part={tab === 'walls' ? 'wall' : 'floor'} />; }

/** En el celular el panel tapa la casa: al elegir algo, se cierra. */
function useTake(scene: Scene) { const narrow = useNarrow(); return (kind: string, id?: number) => { play('click'); if (narrow) ui.close(); scene.current?.decor.take(kind, id); }; }

function Catalog({ scene }: { scene: Scene }) {
  const { held } = useUi(), p = useProfile(), count = useItems().length, take = useTake(scene), [shelf, setShelf] = useState<Shelf>(lastShelf), full = count >= MAX_PIECES;
  const all = Object.entries(PIECES).filter(([, d]) => d.shelf === shelf);
  return <Window title={TITLES.buy} footer={<><p className="grow dim">Tienes</p><Coins n={p?.coins ?? 0} /></>}>
    <div className="shelves" role="group" aria-label="Tipo de mueble">{SHELVES.map((s) => <Button key={s.id} aria-pressed={s.id === shelf} onClick={() => { lastShelf = s.id; setShelf(s.id); }}>{s.name}</Button>)}</div>
    {full && <p className="note">Tu casa está llena: entran {MAX_PIECES} muebles. Vende alguno para comprar otro.</p>}
    {shelf === 'alfombras' ? <Rugs take={take} full={full} /> : <div className="goods pieces">{all.map(([kind, d]) => <button key={kind} type="button" className="box" disabled={full} aria-pressed={held?.kind === kind && held.id === undefined} onClick={() => take(kind)}><span className="shelf"><PieceArt kind={kind} /></span><span>{d.name}</span><Coins n={d.price} /></button>)}</div>}
  </Window>;
}
let lastShelf: Shelf = 'asientos', lastRug: RugColor = 'rojo';
/** Las alfombras se eligen primero por color y después por tamaño. */
function Rugs({ take, full }: { take: (kind: string) => void; full: boolean }) {
  const { held } = useUi(), [color, setColor] = useState<RugColor>(lastRug);
  return <><div className="dots" role="group" aria-label="Color">{Object.entries(RUG_COLORS).map(([id, [a, b]]) => <button key={id} type="button" aria-label={id} title={id} aria-pressed={id === color} style={{ background: `linear-gradient(${a} 70%, ${b} 70%)` }} onClick={() => { play('click'); lastRug = id as RugColor; setColor(lastRug); }} />)}</div>
    <div className="goods pieces">{Object.entries(PIECES).filter(([k, d]) => d.on === 'rug' && k.endsWith(`-${color}`)).map(([kind, d]) => <button key={kind} type="button" className="box" disabled={full} aria-pressed={held?.kind === kind && held.id === undefined} onClick={() => take(kind)}><span className="shelf"><PieceArt kind={kind} /></span><span>{d.w} por {d.h}</span><Coins n={d.price} /></button>)}</div></>;
}

function Chest({ scene }: { scene: Scene }) {
  const store = useStore(), { held } = useUi(), items = useItems(), take = useTake(scene), [ask, setAsk] = useState<'empty' | 'stock' | null>(null), away = items.filter((i) => !i.at), kinds = [...new Set(away.map((i) => i.kind))];
  const tidy = (how: 'empty' | 'stock') => { scene.current?.decor.drop(); store.act({ type: 'work.tidy', how }); setAsk(null); };
  return <Window title={TITLES.chest}>
    {kinds.length ? <div className="goods pieces">{kinds.map((kind) => { const same = away.filter((i) => i.kind === kind); return <button key={kind} type="button" className="box" aria-pressed={same.some((i) => i.id === held?.id)} onClick={() => take(kind, (same.find((i) => !i.free) ?? same[0]).id)}><span className="shelf"><PieceArt kind={kind} /></span><span>{PIECES[kind].name}</span>{same.length > 1 && <Tag tone="gold">{same.length}</Tag>}</button>; })}</div>
      : <p className="empty">El baúl está vacío. Aquí queda lo que guardes.</p>}
    <h3>Toda la casa</h3>
    {ask ? <div className="slot"><p>{ask === 'empty' ? 'Todos los muebles van al baúl.' : 'Los muebles que vinieron con la casa se acomodan solos. Lo que compraste va al baúl.'}</p><div className="line pair asks"><Button onClick={() => setAsk(null)}>Cancelar</Button><Button tone="main" onClick={() => tidy(ask)}>{ask === 'empty' ? 'Guardar todo' : 'Acomodar'}</Button></div></div>
      : <div className="line pair"><Button disabled={!items.some((i) => i.at)} onClick={() => setAsk('empty')}>Guardar todo</Button><Button onClick={() => setAsk('stock')}>Acomodar solos</Button></div>}
  </Window>;
}

/** Paredes o pisos de la planta donde estás. */
function Finishes({ part }: { part: 'wall' | 'floor' }) {
  const store = useStore(), p = useProfile(), { floor } = useUi(), claim = useFrom((s) => s.myHome), [pick, setPick] = useState<Finish | null>(null), l = HOME_LEVELS[floor - 5];
  if (!claim || !p || !l) return null;
  const now = (part === 'wall' ? claim.walls : claim.floors)?.[l.level - 1] ?? null, have = claim.have ?? [], apply = (style: string | null) => store.act({ type: 'work.paint', level: l.level, part, style });
  const buying = pick && !have.includes(pick.id) ? pick : null, short = buying ? buying.price - p.coins : 0;
  return <Window title={TITLES[part === 'wall' ? 'walls' : 'floors']} footer={buying ? short > 0 ? <p className="grow">Te {short === 1 ? 'falta' : 'faltan'} {coins(short)}</p> : <Button tone="main" onClick={() => { play('coin'); apply(buying.id); setPick(null); }}>Comprar {buying.name} por {buying.price}</Button> : <><p className="grow dim">Tienes</p><Coins n={p.coins} /></>}>
    {homeOf(claim.home).levels.length > 1 && <p className="dim">{l.level === 1 ? 'Planta baja' : 'Planta alta'}. Lo que compres sirve para las dos.</p>}
    <div className="goods finishes">
      <button type="button" className="box" aria-pressed={!pick && now === null} onClick={() => { play('click'); setPick(null); apply(null); }}><i className="plain" aria-hidden /><span>De la casa</span>{now === null && <Tag tone="gold">Puesto</Tag>}</button>
      {(part === 'wall' ? WALLS : GROUNDS).map((f) => <button key={f.id} type="button" className="box" aria-pressed={pick ? pick === f : now === f.id} onClick={() => { play('click'); if (have.includes(f.id)) { setPick(null); apply(f.id); } else setPick(f); }}><Sample id={f.id} /><span>{f.name}</span>{now === f.id ? <Tag tone="gold">Puesto</Tag> : have.includes(f.id) ? <Tag tone="good">Tuyo</Tag> : <Coins n={f.price} />}</button>)}
    </div>
  </Window>;
}

/** Los botones del mueble elegido, pegados a él. */
function Handles({ scene }: { scene: Scene }) {
  const { held, size } = useUi(), p = useProfile(), items = useItems(), el = useRef<HTMLDivElement>(null);
  useFollow(() => {
    const at = scene.current?.heldAt(), e = el.current; if (!e || !at) return;
    const w = e.offsetWidth, h = e.offsetHeight, wide = innerWidth / size, side = document.querySelector('.hud > .window') && innerWidth > 760 ? 376 : 0, x = Math.min(Math.max(at.x / size, w / 2 + 12), wide - side - w / 2 - 12), y = Math.min(Math.max(at.y / size - 12, h + 12), innerHeight / size - 90);
    e.style.transform = `translate(${Math.round(x - w / 2)}px, ${Math.round(y - h)}px)`;
  });
  if (!held || !p) return null;
  const d = PIECES[held.kind], d0 = scene.current?.decor, item = items.find((i) => i.id === held.id), fresh = held.id === undefined, stored = !fresh && !item?.at, short = fresh ? d.price - p.coins : 0;
  return <div className="handles" ref={el}>
    <p className="box"><b>{d.name}</b>{held.why ? <span className="no">{held.why}</span> : short > 0 && <span className="no">Te {short === 1 ? 'falta' : 'faltan'} {coins(short)}</span>}</p>
    <div>
      {(fresh || stored) && <Button tone="main" disabled={!!held.why || short > 0} onClick={() => { if (fresh) play('coin'); d0?.confirm(); }}>{fresh ? `Comprar por ${d.price}` : 'Poner aquí'}</Button>}
      {d.turns.length > 1 && <Button onClick={() => d0?.rotate()}>Girar</Button>}
      {!fresh && !stored && <Button onClick={() => d0?.store()}>Guardar</Button>}
      {!fresh && item && !item.free && <Button onClick={() => { play('coin'); d0?.sell(); }}>Vender por {d.price}</Button>}
      <Button onClick={() => d0?.drop()}>{fresh || stored ? 'Cancelar' : 'Listo'}</Button>
    </div>
  </div>;
}

/** La barra de abajo mientras acomodas la casa. */
export function BuildBar({ scene }: { scene: Scene }) {
  const { panel, tab, held } = useUi(), claim = useFrom((s) => s.myHome), away = useItems().filter((i) => !i.at).length, { floor } = useUi(), l = HOME_LEVELS[floor - 5], two = claim && homeOf(claim.home).levels.length > 1;
  const open = (t: BuildTab) => { play('open'); if (panel === 'build' && tab === t) ui.close(); else ui.set({ panel: 'build', tab: t }); };
  return <>
    <Handles scene={scene} />
    <div className="builder">
      {!held && panel !== 'build' && <p className="hint-line">Toca un mueble para elegirlo, o arrástralo para moverlo</p>}
      <nav className="box" aria-label="Decorar la casa">
        {(['buy', 'chest', 'walls', 'floors'] as const).map((t) => <button key={t} type="button" className={panel === 'build' && tab === t ? 'active' : ''} onClick={() => open(t)}>{TITLES[t]}{t === 'chest' && away > 0 && <em>{away}</em>}</button>)}
        {two && l && <button type="button" onClick={() => { play('click'); scene.current?.decor.stairs(); }}>{l.level === 1 ? 'Subir' : 'Bajar'}</button>}
        <button type="button" className="done" onClick={() => { play('done'); scene.current?.decor.stop(); }}>Terminar</button>
      </nav>
    </div>
  </>;
}
