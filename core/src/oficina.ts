import { dayOf } from './life';
import { DESKS, roomOfDesk } from './office';
import type { DepartmentId, Project, TaskKind } from './types';

/** El trabajo de la oficina: tareas cortas en la computadora y un proyecto por día entre todos. El navegador las dibuja y el servidor las corrige, los dos con la misma semilla. */
export const TASKS: Record<TaskKind, { name: string; /** Cuántas respuestas lleva. */ steps: number }> = { code: { name: 'Buscar errores', steps: 6 }, books: { name: 'Ordenar libros', steps: 10 }, papers: { name: 'Revisar papeles', steps: 8 } };
export const KINDS = Object.keys(TASKS) as TaskKind[];
const WHERE: Record<DepartmentId, TaskKind> = { sistemas: 'code', laboratorio: 'code', taller: 'code', biblioteca: 'books', administracion: 'papers', direccion: 'papers' };
/** Qué se hace en ese escritorio. */
export const taskAt = (desk: string): TaskKind => WHERE[roomOfDesk(desk).id];
export const desksFor = (kind: TaskKind) => DESKS.filter((d) => taskAt(d.id) === kind);

/** Cuánto dura una tarea, cuánto suma un café y cuánto se espera una respuesta que viene en camino. */
export const TASK_MS = 30_000, COFFEE_MS = 10_000, LATE_MS = 3000;
/** Menos que esto por respuesta no lo hace nadie jugando. */
export const QUICK_MS = 150;
/** Paga por todo lo acertado, y lo que se suma si no hubo ni un error. */
const PAY = { all: 8, perfect: 4 };
/** Aprobar todos los papeles sin mirar acierta la mitad: por eso en esa tarea cada error descuenta un acierto. */
export const payOf = (kind: TaskKind, right: number) => { const { steps } = TASKS[kind], good = kind === 'papers' ? Math.max(0, right * 2 - steps) : right; return Math.round((good / steps) * PAY.all) + (right === steps ? PAY.perfect : 0); };
/** Cuántas hay que acertar para que sume al proyecto. */
export const ENOUGH: Record<TaskKind, number> = { code: 3, books: 5, papers: 6 };
export const counts = (kind: TaskKind, right: number) => right >= ENOUGH[kind];

/** Números al azar que salen siempre igual con la misma semilla. */
function dice(seed: number) { let a = seed >>> 0; return (n: number) => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }; }

export const MARKS = 4, INKS = 6;
/** Renglones iguales, con un solo cuadrito cambiado. odd = cuál es, contando de izquierda a derecha y de arriba abajo. */
export interface Screenful { cols: number; cells: number[]; odd: number }
/** Un libro va al estante de su dibujo; el color del lomo solo distrae. */
export interface Book { mark: number; ink: number }
/** Un papel está bien si tiene foto, firma y el sello del color de hoy. */
export interface Paper { face: number | null; signed: boolean; seal: number }

export function screens(seed: number): Screenful[] {
  const d = dice(seed);
  return Array.from({ length: TASKS.code.steps }, (_, i) => {
    const cols = 5 + Math.floor(i / 2), rows = 3 + Math.floor(i / 2), line = Array.from({ length: cols }, () => d(INKS)), cells = Array.from({ length: rows * cols }, (_, k) => line[k % cols]), odd = d(cells.length);
    cells[odd] = (cells[odd] + 1 + d(INKS - 1)) % INKS; return { cols, cells, odd };
  });
}
/** Los estantes salen mezclados, así no se juega de memoria. */
export function library(seed: number): { shelves: number[]; books: Book[] } {
  const d = dice(seed), shelves = Array.from({ length: MARKS }, (_, i) => i); for (let i = MARKS - 1; i > 0; i--) { const j = d(i + 1); [shelves[i], shelves[j]] = [shelves[j], shelves[i]]; }
  return { shelves, books: Array.from({ length: TASKS.books.steps }, () => ({ mark: d(MARKS), ink: d(INKS) })) };
}
export function pile(seed: number): { today: number; papers: Paper[] } {
  const d = dice(seed), today = d(INKS);
  return { today, papers: Array.from({ length: TASKS.papers.steps }, () => { const bad = d(2) ? d(3) : -1; return { face: bad === 0 ? null : d(4), signed: bad !== 1, seal: bad === 2 ? (today + 1 + d(INKS - 1)) % INKS : today }; }) };
}
export const fine = (p: Paper, today: number) => p.face !== null && p.signed && p.seal === today;
/** Las respuestas correctas: qué cuadrito, a qué estante, o 1 si el papel está bien. */
export const solve = (kind: TaskKind, seed: number): number[] => { if (kind === 'code') return screens(seed).map((s) => s.odd); if (kind === 'books') { const { shelves, books } = library(seed); return books.map((b) => shelves.indexOf(b.mark)); } const { today, papers } = pile(seed); return papers.map((p) => +fine(p, today)); };
export const grade = (kind: TaskKind, seed: number, answers: number[]) => solve(kind, seed).filter((a, i) => a === answers[i]).length;

/** Lo que hay que lograr entre todos, uno por día. */
export const PROJECTS = ['Lanzar un videojuego', 'Abrir una tienda en línea', 'Hacer una app de recetas', 'Organizar un festival', 'Publicar una revista', 'Diseñar un parque de diversiones', 'Filmar una película', 'Crear un robot que baila', 'Preparar un viaje a la Luna', 'Armar un museo de gatos'];
/** Para cada uno de los que ayudaron, una vez por día. */
export const PRIZE = 60;
/** Cuántas tareas de cada tipo: menos si hay poca gente. */
export const needFor = (people: number) => 1 + Math.min(3, Math.max(1, people));
export const newProject = (date: number, people: number): Project => ({ day: dayOf(date), name: PROJECTS[Math.floor((date - new Date(date).getTimezoneOffset() * 60_000) / 86_400_000) % PROJECTS.length], need: needFor(people), have: { code: 0, books: 0, papers: 0 }, crew: [], done: false });
