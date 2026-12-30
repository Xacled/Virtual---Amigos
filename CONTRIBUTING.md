# Seguir con LA OFI

Hacé un fork, cloná el tuyo y listo:

```
npm install
npm run dev
```

Abrí http://localhost:5190. Los cambios se ven al guardar. Hace falta Node 22.12 o superior; no hay base de datos ni claves que configurar.

Para probar con dos jugadores en la misma PC usá dos navegadores, o una ventana normal y una privada: el puesto se reconoce por navegador.

Antes de mandar un cambio:

```
npm run typecheck
npm test
npm run build
```

## Cómo viaja un cambio

1. El navegador manda un mensaje (`web/src/net/store.ts`).
2. El servidor lo revisa con `parseMessage` (`core/src/messages.ts`): nada de afuera se usa sin validar.
3. La sala aplica las reglas (`core/src/room.ts`) o devuelve el motivo por el que no se puede.
4. Cada 80 ms el servidor avisa a todos lo que cambió (`server/src/app.ts`).

La sala manda. El navegador solo adelanta el movimiento propio para que se sienta inmediato.

## Dónde tocar

| Quiero... | Archivo |
| --- | --- |
| Mover muebles, salas, puertas o escritorios | `core/src/office.ts` |
| Agregar algo que se pueda usar con E | `THINGS` en `core/src/office.ts` y `onUse` en `web/src/ui/App.tsx` |
| Cambiar la ciudad: calles, zonas, locales, muebles, personajes | `core/src/city.ts` |
| Dibujar un mueble nuevo | `web/src/game/art/hd/indoor.ts`, u `hd/outdoor.ts` y `hd/coast.ts` si es de la ciudad; después `npm run atlas` |
| Cambiar el suelo de afuera (calles, veredas, pasto, arena, mar) | `web/src/game/art/suelo.ts`; se muestra por pedazos desde `web/src/game/Terrain.ts` |
| Cambiar restaurante, cine, discoteca o biblioteca por dentro | `core/src/locales.ts` (cada uno es un mapa aparte: muebles, asientos, puerta y personajes); paredes y pisos en `web/src/game/art/locales.ts` |
| Cambiar las fachadas de esos cuatro | `web/src/game/art/frentes.ts` |
| Dibujar muebles de la discoteca | `web/src/game/art/hd/club.ts`; después `npm run atlas` |
| Cambiar las torres y el suelo de la ciudad | `web/src/game/art/city.ts` |
| Cambiar los carteles | `web/src/game/art/carteles.ts` |
| Dibujar los edificios que sirven para algo (centro comercial, terminal, correo, zona industrial y negocios de la ciudad nueva) | `web/src/game/art/negocios.ts`: cada uno tiene su propio dibujo |
| Dibujar la municipalidad, o cambiar las herramientas para dibujar paredes | `web/src/game/art/buildings.ts` |
| Dibujar autos, colectivos y el perro | `web/src/game/art/hd/moving.ts`; después `npm run atlas` |
| Cambiar la ciudad nueva (de prueba, sin viajes: `npm run dev` y agregar `?nueva` a la dirección) | `core/src/nueva.ts` para el mapa y `web/src/game/art/kenney.ts` para los modelos 3D de `arte/kenney`; después `npm run kenney` |
| Cambiar las casas por dentro: precios, plantas y con qué muebles vienen | `core/src/casas.ts`; los dibujos de paredes, pisos, ventanas y alfombras en `web/src/game/art/texturas.ts` |
| Sumar un mueble, pared o piso al catálogo de las casas | `core/src/muebles.ts` (nombre, precio, medidas y hacia dónde se gira); el dibujo en `web/src/game/art/hd/hogar.ts`, `hd/home.ts` o `hd/wall.ts`, y después `npm run atlas` |
| Cambiar cómo se decora una casa | `web/src/game/Decor.ts` en el mapa y `web/src/ui/build.tsx` en los botones; las reglas en `cantPut`, de `core/src/casas.ts` |
| Cambiar por dónde van los autos y el taxi | `web/src/game/routes.ts` |
| Cambiar autos, palomas, pelota y fuegos | `web/src/game/CityLife.ts` y `core/src/ball.ts` |
| Cambiar precios, topes, peces, entregas, puestos o ropa en venta | `core/src/life.ts` |
| Cambiar las reglas de los trabajos y las compras | `work` en `core/src/room.ts` |
| Cambiar la mochila, la tienda y los carteles de trabajo | `web/src/ui/life.tsx` |
| Cambiar la voz | `core/src/voice.ts` (quién escucha a quién) `web/src/net/voice.ts` y `web/public/voz.js` (el sonido que pasa por el servidor) |
| Cambiar un personaje, su ropa o un movimiento | `web/src/game/art/character.ts`; `solid.ts` convierte los cuerpos en pixel art |
| Cambiar luces y sombras | `web/src/game/art/lighting.ts` y `lightOn` en `OfficeScene.ts` |
| Cambiar el show de la pista | `web/src/game/Party.ts`; el compás sale de `beat.ts` |
| Cambiar pisos, paredes y colores de las salas | `web/src/game/art/world.ts` |
| Agregar una acción nueva entre jugadores | `types.ts`, `messages.ts` y `room.ts` en `core/src` |
| Cambiar la pantalla de juego y el mapa | `web/src/ui/hud.tsx` |
| Agregar o cambiar bailes | `web/src/game/art/dances.ts` y `DANCES` en `core/src/messages.ts` |
| Agregar o renombrar lugares del mapa | `core/src/places.ts` |
| Cambiar menús y ventanas | `web/src/ui/panels.tsx` y `web/src/styles.css` |
| Cambiar cámara, clics y caminata | `web/src/game/OfficeScene.ts` |
| Agregar un tema de 8 bits | `TRACKS` en `core/src/messages.ts` y `web/src/ui/music.ts` |

El arte se dibuja con código. Los muebles y los autos se juntan en una sola imagen, `web/src/assets/atlas.png`, que se rehace con `npm run atlas`: no la edites a mano. Las imágenes sueltas de `arte/gemini` también van ahí adentro, pasadas a colores lisos. El estilo de todo lo que tiene volumen (tres tonos, contorno casi negro y línea entre piezas, como los personajes) sale de `art/solid.ts` y `art/hd/kit.ts`; para copas y matas usá `crown`, que las pinta por mechones. Si movés algo del plano, las pruebas de `core` avisan si una silla o una sala quedó sin paso.

## Cosas que conviene saber

- El mapa usa coordenadas de baldosas vistas desde arriba. `web/src/game/iso.ts` las pasa a la vista inclinada.
- Los dos pisos y la ciudad comparten una sola grilla: el segundo piso está corrido 200 baldosas (`F2`) y la ciudad 400 (`CITY`). Los unen el ascensor y la puerta de calle, que en la ciudad da a la parada del taxi (`CITY_GATE`).
- Quien atiende un puesto (`kiosk`, `choripan`, `iceCream`, `beachBar`) va en la fila de atrás del mueble, así queda detrás del mostrador.
- Los personajes viven en `core/src/people.ts`, uno por persona para todas las salas, y se guardan en `personajes.json`. No viajan en `RoomState`: cada uno le llega solo a su dueño, por `drainMail`, y su clave no se muestra nunca. La plata la calcula siempre el servidor.
- Para vender ropa nueva hay que dibujarla en `character.ts`, subir `AVATAR_OPTIONS` y sumarla a `CLOTHES`, siempre al final: el número de cada prenda es lo que se guarda.
- La pelota la mueve el servidor. Autos, palomas y mascotas los anima cada navegador por su cuenta, así que no todos los ven en el mismo lugar.
- El video de YouTube va detrás del mapa, que le abre un hueco con forma de pantalla (`web/src/game/wallScreen.ts`).
- En desarrollo, la consola del navegador tiene `__store`, `__scene` y `__ui` para mirar qué está pasando.
- Los textos del juego van en español neutral: sin voseo ni modismos de un solo país. Los nombres del código están en inglés y los comentarios en español.

## Ideas pendientes

- Clave opcional para entrar a una sala.
- Alguien a cargo de cada sala, que pueda sacar a quien moleste.
- Guardar las salas en una base de datos, para servicios sin disco propio.
- Minijuegos en el arcade del comedor.
- Muebles para decorar el puesto.
