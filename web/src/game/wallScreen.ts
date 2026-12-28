/** Medidas reales del reproductor: cada cuadro de 5 px del filtro es un píxel del mapa. */
export const PLAYER_W = 400, PLAYER_H = 225;
/** Esquina de arriba a la izquierda y medidas de frente; la inclinación de la pared la pone `place`. */
export interface ScreenRect { x: number; y: number; w: number; h: number; /** Parte de la pantalla que está a la vista, de 0 a 1. */ seen: number }

/**
 * Une el reproductor de YouTube (HTML) con la pantalla del salón (Phaser). El navegador no deja
 * leer la imagen de un video ajeno, así que el reproductor va detrás del mapa y el mapa le abre un hueco.
 */
class WallScreen {
  private el: HTMLElement | null = null;
  private listeners = new Set<() => void>();
  /** El video se ve en la pared; si no, en la ventana flotante. */
  docked = false;
  /** false = se pidió verlo en grande. */
  wanted = true;
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  attach(el: HTMLElement | null) { this.el = el; if (!el) this.docked = false; }

  /** La escena lo llama en cada cuadro. Devuelve si hay que abrir el hueco. */
  place(r: ScreenRect | null): boolean {
    const el = this.el;
    // Dos umbrales, para que no parpadee cuando la pantalla está justo en el borde.
    const on = !!el && !!r && this.wanted && r.seen > (this.docked ? 0.6 : 0.85);
    if (on !== this.docked) {
      this.docked = on;
      el?.classList.toggle('docked', on);
      if (!on && el) el.style.transform = '';
      for (const f of this.listeners) f();
    }
    // Un píxel de más por lado evita rendijas al redondear.
    if (on) el!.style.transform = `translate(${r!.x - 1}px, ${r!.y - 1}px) skewY(26.565deg) scale(${(r!.w + 2) / PLAYER_W}, ${(r!.h + 2) / PLAYER_H})`;
    return on;
  }
}
export const wallScreen = new WallScreen();
