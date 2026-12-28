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
| Dibujar un mueble nuevo | `web/src/game/art/furniture.ts`, o `outdoor.ts` si es de la ciudad |
| Cambiar el suelo de la ciudad, las torres y los carteles | `web/src/game/art/city.ts` |
| Dibujar casas, negocios y otros edificios | `web/src/game/art/buildings.ts` |
| Dibujar autos y colectivos | `web/src/game/art/vehicles.ts` |
| Cambiar por dónde van los autos y el remis | `web/src/game/routes.ts` |
| Cambiar autos, palomas, pelota y fuegos | `web/src/game/CityLife.ts` y `core/src/ball.ts` |
| Cambiar la voz | `core/src/voice.ts` (quién escucha a quién) y `web/src/net/voice.ts` |
| Cambiar pisos, paredes y colores de las salas | `web/src/game/art/world.ts` |
| Cambiar los muñecos y sus animaciones | `web/src/game/art/character.ts` |
| Agregar una acción nueva entre jugadores | `types.ts`, `messages.ts` y `room.ts` en `core/src` |
| Cambiar menús y ventanas | `web/src/ui/panels.tsx` y `web/src/styles.css` |
| Cambiar cámara, clics y caminata | `web/src/game/OfficeScene.ts` |
| Agregar un tema de 8 bits | `TRACKS` en `core/src/messages.ts` y `web/src/ui/music.ts` |

Todo el arte se dibuja con código: no hay imágenes que editar. Si movés algo del plano, las pruebas de `core` avisan si una silla o una sala quedó sin paso.

## Cosas que conviene saber

- El mapa usa coordenadas de baldosas vistas desde arriba. `web/src/game/iso.ts` las pasa a la vista inclinada.
- Los dos pisos y la ciudad comparten una sola grilla: el segundo piso está corrido 200 baldosas (`F2`) y la ciudad 400 (`CITY`). Los unen el ascensor y la puerta de calle, que en la ciudad da a la parada del remis (`CITY_GATE`).
- Quien atiende un puesto (`kiosk`, `choripan`, `iceCream`, `beachBar`) va en la fila de atrás del mueble, así queda detrás del mostrador.
- La pelota la mueve el servidor. Autos, palomas y mascotas los anima cada navegador por su cuenta, así que no todos los ven en el mismo lugar.
- El video de YouTube va detrás del mapa, que le abre un hueco con forma de pantalla (`web/src/game/wallScreen.ts`).
- En desarrollo, la consola del navegador tiene `__store`, `__scene` y `__ui` para mirar qué está pasando.
- El juego está en español rioplatense. Los nombres del código están en inglés y los comentarios en español.

## Ideas pendientes

- Un servidor TURN para la voz, para las redes donde no conecta directo.
- Clave opcional para entrar a una sala.
- Alguien a cargo de cada sala, que pueda sacar a quien moleste.
- Guardar las salas en una base de datos, para servicios sin disco propio.
- Minijuegos en el arcade del comedor.
- Muebles para decorar el puesto.
