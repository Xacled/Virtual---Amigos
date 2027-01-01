import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { type AvatarLook, ENOUGH, KINDS, PRIZE, SEATS, TASKS, type Task, type TaskKind, counts, fine, library, payOf, pile, screens, solve, taskAt, TASK_MS } from '@la-ofi/core';
import { useEvery, useFrom, useStore } from './hooks';
import { Button, Face, Window } from './kit';
import { Coins, Today } from './life';
import { play } from './sound';
import { ui } from './state';

const INK = ['#d8434e', '#3f7fd0', '#f0b92e', '#3d9d5c', '#8a5cc4', '#ef8338'], INK_NAMES = ['rojo', 'azul', 'amarillo', 'verde', 'violeta', 'naranja'];
/** Dibujitos de los estantes, de 9 por 9. */
const MARK_ART: [string, string][] = [
  ['Sol', '....#.....#..#..#....###.....#####..#########..#####.....###....#..#..#.....#....'],
  ['Luna', '..####....###.....###......###......###......###......####...#..#######....####..'],
  ['Estrella', '....#........#.......###...#########.#######...#####...#######..###.###..#.....#.'],
  ['Hoja', '.....####...######..######..######.#.#####.##.####.##..###.###...#####..##.......'],
];
const Mark = ({ n, color = 'currentColor' }: { n: number; color?: string }) => <svg className="mark" viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden>{[...MARK_ART[n][1]].map((c, i) => c === '#' && <rect key={i} x={i % 9} y={Math.floor(i / 9)} width="1" height="1" fill={color} />)}</svg>;
/** Las fotos de los papeles. */
const FACES: AvatarLook[] = [{ skin: 1, hair: 1, style: 1, outfit: 2, color: 2, gender: 1 }, { skin: 3, hair: 0, style: 0, outfit: 1, color: 3, gender: 0 }, { skin: 0, hair: 2, style: 4, outfit: 6, color: 0, gender: 1 }, { skin: 2, hair: 4, style: 8, outfit: 0, color: 6, gender: 0 }];

const HOW: Record<TaskKind, string> = { code: 'Todos los renglones son iguales, pero uno tiene un cuadrito de otro color. Tócalo.', books: 'Mira el dibujo del libro y toca el estante que tiene el mismo. El color no importa.', papers: 'Aprueba los papeles que tienen foto, firma y el sello del color de hoy. Si algo falta o está mal, recházalos.' };
const secs = (ms: number) => Math.max(0, Math.ceil(ms / 1000));

/** Lo que falta para el proyecto de hoy. */
export function ProjectCard() {
  const j = useFrom((s) => s.state?.project), owner = useFrom((s) => s.owner); if (!j) return null;
  const mine = !!owner && j.crew.includes(owner);
  return <section className="project slot"><h4>{j.name}</h4><p className="dim">{j.done ? mine ? '¡Terminado! Ya cobraste tu parte. Mañana hay otro.' : '¡Terminado! Mañana hay otro.' : `Proyecto de hoy, entre todos. Quien ayude recibe ${PRIZE} monedas al terminarlo.`}</p>
    <ul>{KINDS.map((k) => <li key={k} className={j.have[k] >= j.need ? 'ok' : ''}><span className="grow">{TASKS[k].name}</span><span className="pips" aria-hidden>{Array.from({ length: j.need }, (_, i) => <i key={i} className={i < j.have[k] ? 'on' : ''} />)}</span><b>{j.have[k]} de {j.need}</b></li>)}</ul></section>;
}

/** El trabajo del escritorio donde estás sentado. */
export function TaskPanel() {
  const store = useStore(), seat = useFrom((s) => s.players.find((p) => p.id === s.me)?.seat ?? null), desk = seat === null ? undefined : SEATS[seat]?.desk, given = useFrom((s) => s.task), name = useFrom((s) => s.myDesk);
  const [task, setTask] = useState<Task | null>(null), [answers, setAnswers] = useState<number[] | null>(null), waiting = useRef(false);
  // Si te levantas, se cierra. Recién sentado, el aviso de tu asiento tarda un momento en llegar.
  useEffect(() => { if (desk) return; const t = setTimeout(() => ui.close(), 900); return () => clearTimeout(t); }, [desk]);
  useEffect(() => { if (given && waiting.current) { waiting.current = false; setAnswers(null); setTask(given); play('start'); } }, [given]);
  const ask = () => { waiting.current = true; store.act({ type: 'work.task' }); };
  const finish = useCallback((list: number[]) => { store.act({ type: 'work.finish', answers: list }); setAnswers(list); }, [store]);
  if (!desk) return null;
  const kind = taskAt(desk);
  if (task && !answers) return <Window title={TASKS[task.kind].name}><Round key={task.seed} task={task} onEnd={finish} /></Window>;
  const right = task && answers ? solve(task.kind, task.seed).filter((a, i) => a === answers[i]).length : 0;
  return <Window title={name?.desk === desk ? name.title : TASKS[kind].name} footer={<Button tone="main" onClick={ask}>{task ? 'Hacer otra' : 'Empezar'}</Button>}>
    {task && answers ? <div className="result slot"><b>{right} de {TASKS[task.kind].steps}</b><p>{right === TASKS[task.kind].steps ? '¡Perfecto, sin errores!' : counts(task.kind, right) ? 'Bien hecho.' : `Para que cuente en el proyecto, acierta al menos ${ENOUGH[task.kind]}.`}</p></div>
      : <><p>{HOW[kind]}</p><p className="line spread task-pay"><span className="dim">Dura {secs(TASK_MS)} segundos. Hasta</span><Coins n={payOf(kind, TASKS[kind].steps)} /></p></>}
    <ProjectCard /><Today job="office" />
    <p className="dim">Con un café, la próxima tarea dura 10 segundos más.</p>
  </Window>;
}

type Play = { step: number; /** Lo que se acaba de responder, mientras se muestra si estaba bien. */ shown: number | null; answer: (n: number) => void };
function Round({ task, onEnd }: { task: Task; onEnd: (answers: number[]) => void }) {
  const store = useStore(), [list, setList] = useState<number[]>([]), [shown, setShown] = useState<number | null>(null), key = useRef(solve(task.kind, task.seed)).current, over = useRef(false), timer = useRef(0), now = useRef(list); now.current = list;
  useEvery(100); const left = task.until - store.now(), all = task.until - (task.coffee ? 10_000 : 0) - TASK_MS, total = task.until - all, steps = TASKS[task.kind].steps;
  const end = useCallback((a: number[]) => { if (over.current) return; over.current = true; onEnd(a); }, [onEnd]);
  useEffect(() => { if (left <= 0) end(now.current); });
  useEffect(() => () => clearTimeout(timer.current), []);
  const answer = (n: number) => {
    if (shown !== null || over.current) return; const ok = n === key[list.length], next = [...list, n]; play(ok ? 'done' : 'alert'); setShown(n); now.current = next;
    timer.current = window.setTimeout(() => { if (next.length === steps) return end(next); setShown(null); setList(next); }, ok ? 220 : 620);
  };
  const p: Play = { step: list.length, shown, answer }, good = shown === null ? null : shown === key[list.length];
  return <div className={`round ${good === null ? '' : good ? 'good' : 'wrong'}`}>
    <div className="clock" role="timer" aria-label={`${secs(left)} segundos`}><i style={{ width: `${Math.max(0, Math.min(100, (left / total) * 100))}%` }} className={left < 7000 ? 'low' : ''} /></div>
    <div className="line spread"><b>{list.length + 1} de {steps}</b><span className="dim">{task.coffee ? 'Con café: ' : ''}{secs(left)} s</span></div>
    {task.kind === 'code' ? <Code seed={task.seed} {...p} /> : task.kind === 'books' ? <Books seed={task.seed} {...p} /> : <Papers seed={task.seed} {...p} />}
    <p className="sr" role="status">{good === null ? '' : good ? 'Correcto' : 'Incorrecto'}</p>
  </div>;
}

/** Los números del teclado responden, en vez de abrir el menú. */
function useDigits(n: number, answer: (i: number) => void) { const f = useRef(answer); f.current = answer; useEffect(() => { const on = (e: KeyboardEvent) => { const i = +e.key - 1; if (!e.repeat && i >= 0 && i < n) f.current(i); }; window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on); }, [n]); }

function Code({ seed, step, shown, answer }: Play & { seed: number }) {
  const s = useRef(screens(seed)).current[step];
  return <div className="task-code" style={{ gridTemplateColumns: `repeat(${s.cols}, 1fr)` }}>{s.cells.map((c, i) => <button type="button" key={`${step}-${i}`} style={{ background: INK[c] }} aria-label={`Renglón ${Math.floor(i / s.cols) + 1}, ${INK_NAMES[c]}`} className={shown === null ? '' : i === s.odd ? 'yes' : i === shown ? 'no' : ''} onClick={() => answer(i)} />)}</div>;
}
function Books({ seed, step, shown, answer }: Play & { seed: number }) {
  const { shelves, books } = useRef(library(seed)).current, b = books[step], at = shelves.indexOf(b.mark); useDigits(4, answer);
  return <><div className="desk-top"><div className="book" key={step} style={{ background: INK[b.ink] }} role="img" aria-label={`Libro: ${MARK_ART[b.mark][0]}`}><span><Mark n={b.mark} /></span></div></div>
    <div className="task-shelves">{shelves.map((m, i) => <button type="button" key={m} className={shown === null ? '' : i === at ? 'yes' : i === shown ? 'no' : ''} aria-label={`Estante ${MARK_ART[m][0]}`} onClick={() => answer(i)}><Mark n={m} /><kbd>{i + 1}</kbd></button>)}</div></>;
}
const Slot = ({ empty, children }: { empty: boolean; children: ReactNode }) => <span className={`photo ${empty ? 'empty' : ''}`}>{!empty && children}</span>;
function Papers({ seed, step, shown, answer }: Play & { seed: number }) {
  const { today, papers } = useRef(pile(seed)).current, p = papers[step]; useDigits(2, answer);
  return <><p className="line today">Sello de hoy: <i className="seal" style={{ background: INK[today] }} /> {INK_NAMES[today]}</p>
    <div className="desk-top"><div className="paper" key={step}>
      <div className="line"><Slot empty={p.face === null}><Face look={FACES[p.face ?? 0]} scale={2} /></Slot><span className="grow task-lines"><i /><i /><i /></span></div>
      <span className="task-lines"><i /><i /></span>
      <div className="line spread"><span className="sign-here" role="img" aria-label={p.signed ? 'Con firma' : 'Sin firma'}>{p.signed && <svg viewBox="0 0 26 9" shapeRendering="crispEdges"><path d="M1 6h2v-3h1v-2h2v5h2v-3h2v3h3v-4h1v-2h2v4h1v3h2v-2h2v1h4" fill="none" stroke="#23478c" /></svg>}</span><i className="seal big" role="img" aria-label={`Sello ${INK_NAMES[p.seal]}`} style={{ background: INK[p.seal] }} /></div>
      {shown !== null && <b className={`verdict ${shown ? 'ok' : ''}`}>{shown ? 'Aprobado' : 'Rechazado'}</b>}
    </div></div>
    <p className="why">{shown === null || shown === +fine(p, today) ? '' : p.face === null ? 'Le faltaba la foto.' : !p.signed ? 'Le faltaba la firma.' : p.seal !== today ? 'El sello era de otro color.' : 'Estaba todo en orden.'}</p>
    <div className="line pair"><Button tone="bad" onClick={() => answer(0)}>Rechazar</Button><Button tone="main" onClick={() => answer(1)}>Aprobar</Button></div></>;
}
