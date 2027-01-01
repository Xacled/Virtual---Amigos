/** Los animales sueltos: uno en la oficina y los demás en la ciudad. look = su dibujo. */
export interface PetInfo { id: string; name: string; look: string }
export const PETS: PetInfo[] = [
  ['michi', 'Michi', 'cat0'], ['pancho', 'Pancho', 'dog'], ['canela', 'Canela', 'cat1'], ['nieve', 'Nieve', 'cat2'], ['manchas', 'Manchas', 'cat3'],
  ['sombra', 'Sombra', 'cat4'], ['plata', 'Plata', 'cat5'], ['domino', 'Dominó', 'cat6'], ['tigre', 'Tigre', 'cat7'],
].map(([id, name, look]) => ({ id, name, look }));
