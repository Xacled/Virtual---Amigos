import { type Site, paintLand } from './suelo';

/** Pinta pedazos del suelo en segundo plano, para que el juego no se trabe al caminar. */
export interface LandJob { id: number; site: Site; k: number; x: number; y: number; w: number; h: number }
const post = self as unknown as { onmessage: ((e: MessageEvent<LandJob>) => void) | null; postMessage(m: { id: number; data: ArrayBuffer }, t: Transferable[]): void };
post.onmessage = ({ data: { id, site, k, x, y, w, h } }) => { const data = paintLand(site, k, x, y, w, h).buffer; post.postMessage({ id, data }, [data]); };
