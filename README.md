# LA OFI

Una oficina pixel art para pasar el rato con amigos. Cada uno entra con su muñeco, elige un escritorio, le pone nombre a su puesto y anda por el edificio o sale a la ciudad: charlar por texto o por voz, bailar, sentarse, jugar a la pelota y ver videos de YouTube juntos.

![Captura del juego](docs/captura.jpg)

Hecho con React, TypeScript, Vite, Phaser 3, Node y WebSockets. Sin base de datos y sin imágenes: todo el arte se dibuja con código.

¿Querés mejorarlo? Empezá por [CONTRIBUTING.md](CONTRIBUTING.md).

## Jugar

Hace falta [Node](https://nodejs.org) 22.12 o superior.

En Windows, doble clic en `iniciar.bat`. En cualquier sistema:

```
npm install
npm start
```

Abrí http://localhost:8790, armá una sala y pasá el código o el link.

Con `localhost` solo entrás vos. Para que entren tus amigos desde su casa:

- **Para probar:** con el juego prendido, `compartir.bat` (Windows) crea un link temporal a tu PC con Cloudflare. No pide cuenta, pero hace falta el programa [cloudflared](https://github.com/cloudflare/cloudflared/releases/latest). El link cambia cada vez, puede tardar hasta 15 minutos en activarse y deja de andar cuando cerrás la ventana. Quien lo tenga puede entrar.
- **Fijo:** subirlo a Render, que lee `render.yaml` y lo arma solo. En el plan gratis se duerme a los 15 minutos sin uso y puede borrar las salas al reiniciarse; para conservarlas hace falta un disco y `ROOMS_DIR` apuntando ahí.

## Qué hay

- **La oficina:** dos pisos con escritorios propios, comedor, terraza y Salón de Fiestas.
- **La ciudad:** se va por la puerta de calle y se viaja en remis. Tiene avenidas, una rotonda, tránsito y varias zonas: barrio, plaza, municipalidad y terminal, centro comercial, zona industrial, playa, restaurante, biblioteca, cine, discoteca y una cancha con pelota y marcador compartidos.
- **Videos:** la discoteca y el Salón de Fiestas comparten la música. El cine tiene su propia lista de películas, que solo ven y escuchan los que están adentro (se eligen hablando con Rulo, en la boletería); con «Modo cine» se ve en grande.
- **Voz por cercanía:** se prende con el botón Voz. Cuanto más lejos está alguien, más bajito se escucha. Lo que se habla en Reuniones y en el cine no sale de ahí.

La voz va directo entre los navegadores, sin pasar por el servidor. Por eso quienes hablan entre sí podrían ver la dirección IP del otro, y en algunas redes puede no conectar. El micrófono necesita `https` o `localhost`.

## Cómo funciona

| Carpeta | Qué hay |
| --- | --- |
| `core` | El plano, las reglas de una sala y la validación de los mensajes |
| `server` | Las salas, las conexiones y el guardado |
| `web` | El mapa (Phaser) y los menús (React) |

- Una sala admite 16 personas, una por escritorio.
- El puesto queda guardado y se reconoce por el navegador: al volver desde el mismo, sigue siendo tuyo.
- Cada sala es un archivo en `server/salas`. El chat no se guarda: se borra cuando se va el último. Las salas sin uso se borran a los 60 días.
- No hay usuarios ni contraseñas. Quien tenga el código entra, y cualquiera de la sala puede cambiarle el nombre o la música.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor y web con recarga automática, en http://localhost:5190 |
| `npm start` | Compila y sirve todo junto en http://localhost:8790 |
| `npm test` | Pruebas de las reglas y del servidor |
| `npm run typecheck` | Revisión de tipos |

## Licencia

[MIT](LICENSE): podés usarlo, cambiarlo y compartirlo, manteniendo el aviso de autoría.
