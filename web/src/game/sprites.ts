import type Phaser from 'phaser';
import { atlasSprite } from './art/furniture';

/** Pone en una imagen un dibujo del atlas que se mueve, apoyado en el centro de su huella. */
export function aim<T extends Phaser.GameObjects.Image>(img: T, key: string, flip = false): T {
  const s = atlasSprite(`${key}-0`) ?? atlasSprite(key)!, { x, y, k, sheet } = s.cut!, t = img.scene.textures.get(sheet);
  if (!t.has(key)) t.add(key, 0, x, y, s.W * k, s.H * k);
  img.setTexture(sheet, key).setScale(1 / k).setFlipX(flip).setOrigin(flip ? 1 - (s.ox + (s.w - s.d) / 2) / s.W : (s.ox + (s.w - s.d) / 2) / s.W, (s.oy + (s.w + s.d) / 4) / s.H);
  return img;
}
