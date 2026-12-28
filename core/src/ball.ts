import { PITCH } from './city';

/** goals sube con cada gol: así cada navegador festeja una sola vez. */
export interface BallState { x: number; y: number; vx: number; vy: number; score: [number, number]; goals: number }
const R = 0.3, REST = 1.8, MID = { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2 };

/** La pelota de la cancha. No sale nunca de ahí, así siempre se la puede alcanzar. */
export class Ball {
  state: BallState = { ...MID, vx: 0, vy: 0, score: [0, 0], goals: 0 };
  /** Segundos que faltan para volver al medio, después de un gol. */
  private rest = 0;
  near(x: number, y: number, d: number) { return !this.rest && Math.hypot(this.state.x - x, this.state.y - y) < d; }
  kick(x: number, y: number, power: number) {
    const b = this.state; let dx = b.x - x, dy = b.y - y; const d = Math.hypot(dx, dy);
    if (d < 0.05) { dx = 1; dy = 0; } else { dx /= d; dy /= d; }
    b.vx = dx * power; b.vy = dy * power;
  }
  clear() { this.state = { ...this.state, score: [0, 0] }; }
  /** Avanza dt segundos. Devuelve si cambió algo. */
  step(dt: number): boolean {
    const b = this.state;
    if (this.rest) { this.rest = Math.max(0, this.rest - dt); if (this.rest) return false; Object.assign(b, { ...MID, vx: 0, vy: 0 }); return true; }
    if (!b.vx && !b.vy) return false;
    const n = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 0.2)), h = dt / n;
    for (let i = 0; i < n && !this.rest; i++) this.move(h);
    const k = Math.exp(-1.1 * dt); b.vx *= k; b.vy *= k;
    if (this.rest || Math.hypot(b.vx, b.vy) < 0.25) b.vx = b.vy = 0;
    return true;
  }
  private move(h: number) {
    const b = this.state, { x, y, w, goalY, goalH } = PITCH, bottom = y + PITCH.h;
    b.x += b.vx * h; b.y += b.vy * h;
    if (b.y < y + R) { b.y = y + R; b.vy = Math.abs(b.vy) * 0.75; } else if (b.y > bottom - R) { b.y = bottom - R; b.vy = -Math.abs(b.vy) * 0.75; }
    const mouth = b.y > goalY + 0.1 && b.y < goalY + goalH - 0.1;
    if (mouth && (b.x < x - 0.25 || b.x > x + w + 0.25)) {
      const right = b.x > x; b.score = right ? [b.score[0] + 1, b.score[1]] : [b.score[0], b.score[1] + 1]; b.goals++; this.rest = REST; return;
    }
    if (mouth) return;
    if (b.x < x + R) { b.x = x + R; b.vx = Math.abs(b.vx) * 0.75; } else if (b.x > x + w - R) { b.x = x + w - R; b.vx = -Math.abs(b.vx) * 0.75; }
  }
}
