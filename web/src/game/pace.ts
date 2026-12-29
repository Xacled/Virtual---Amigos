/** Cuántas veces por segundo se puede dibujar el juego. Menos cuadros, menos trabajo para la compu y la batería. */
export const FPS = [30, 60] as const;
export type Fps = (typeof FPS)[number];
/** Cuadros dibujados en el último segundo. */
export const pace = { now: 0 };

/**
 * Deja pasar solo los cuadros que tocan. El límite de Phaser descarta el tiempo que sobra de cada cuadro:
 * en una pantalla de 144 Hz, 60 terminan siendo 48. Acá ese resto se guarda, así el promedio es el pedido.
 */
export function limited(step: (time: number, delta: number) => void, limit: () => Fps) {
  let due = 0, waited = 0, count = 0, since = 0;
  return (time: number, delta: number) => {
    waited += delta;
    const every = 1000 / limit();
    // El margen es para que una pantalla de 60 Hz, que nunca es exacta, no se saltee cuadros.
    if (time < due - 2) return;
    due = Math.max(due + every, time - every);
    if (time - since >= 1000) { pace.now = since ? Math.round((count * 1000) / (time - since)) : 0; count = 0; since = time; }
    count++; step(time, waited); waited = 0;
  };
}
