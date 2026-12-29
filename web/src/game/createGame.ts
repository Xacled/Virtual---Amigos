import Phaser from 'phaser';
import { OfficeScene, type SceneBridge } from './OfficeScene';

export function createGame(parent: HTMLElement, bridge: SceneBridge) {
  const scene = new OfficeScene(bridge);
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, scene, pixelArt: true, transparent: true, roundPixels: true, backgroundColor: '#4d8a45', banner: false,
    audio: { noAudio: true }, scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
    input: { mouse: { preventDefaultWheel: true } },
  });
  // Phaser revisa el tamaño cada tanto; así el mapa llena la ventana apenas cambia.
  const watch = new ResizeObserver(() => { if (!game.isBooted) return; game.scale.getParentBounds(); game.scale.refresh(); });
  watch.observe(parent);
  return { scene, destroy: () => { watch.disconnect(); game.destroy(true); } };
}
