import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sameSong } from './tempo';

const track = (artist: string, title: string) => ({ title, artist: { name: artist }, preview: '' });
test('reconoce la canción de un video y descarta las que solo se parecen', () => {
  assert.ok(sameSong('Luis Fonsi - Despacito ft. Daddy Yankee', 'LuisFonsiVEVO', track('Luis Fonsi', 'Despacito')));
  assert.ok(sameSong('Tití Me Preguntó (Video Oficial)', 'Bad Bunny', track('Bad Bunny', 'Tití Me Preguntó')), 'el artista puede estar solo en el canal');
  assert.ok(sameSong('SHAKIRA || BZRP Music Sessions #53', 'Bizarrap', track('Bizarrap', 'Shakira: Bzrp Music Sessions, Vol. 53/66')));
  assert.ok(!sameSong('SHAKIRA || BZRP Music Sessions #53', 'Bizarrap', track('Bizarrap', 'Quevedo: Bzrp Music Sessions, Vol. 52/66')));
  assert.ok(!sameSong('Me at the zoo', 'jawed', track('S. Fidelity', 'Me at the Zoo')));
  assert.ok(!sameSong('PSY - GANGNAM STYLE(강남스타일) M/V', 'officialpsy', track('Psy', 'Gangnam Style (강남스타일) (Diplo Remix)'))); assert.ok(sameSong('PSY - Gangnam Style (Diplo Remix)', '', track('Psy', 'Gangnam Style (Diplo Remix)')));
  assert.ok(!sameSong('Luis Fonsi - Despacito', 'LuisFonsiVEVO', track('Party Karaoke', 'Despacito')));
});
