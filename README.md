# LA OFI

Una oficina pixel art para pasar el rato con amigos. Cada uno entra con su muñeco, elige un escritorio, le pone nombre a su puesto y anda por el edificio o sale a la ciudad: charlar por texto o por voz, bailar, sentarse, jugar a la pelota y ver videos de YouTube juntos.

![Captura del juego](docs/captura.jpg)

Hecho con React, TypeScript, Vite, Phaser 3, Node y WebSockets. Sin base de datos y con el arte dibujado con código (salvo unas pocas imágenes sueltas de `arte/gemini` y los modelos de Kenney de las casas y de la ciudad de prueba).

**Casas.** Cada persona puede tener una, y es la misma en todas las salas: se guarda con su personaje (`Profile.house`), con sus muebles. Varias personas pueden comprar el mismo modelo; en la puerta se elige a la de quién entrar, y por dentro cada una es aparte (`Player.home`). Se puede visitar a quienes están en la sala, si no cerraron con llave.

**Salas públicas.** En una sala que está o estuvo en la lista (`guarded`) la voz pasa siempre por el servidor, para que nadie vea la dirección de otro. Cualquiera puede silenciar a una persona, y quien creó la sala (`host`) puede sacarla.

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
- **Fijo:** subirlo a Render, que lee `render.yaml` y lo arma solo. Usa el plan de 0.5 CPU con un disco de 1 GB en `server/salas`, donde quedan las salas y los personajes. También anda en el plan gratis y sin disco, pero se duerme a los 15 minutos sin uso y pierde todo al reiniciarse.

## Qué hay

- **La página de inicio:** lo primero que se ve al llegar sin enlace de sala (`web/src/portada.*`). El juego se va descargando mientras se mira.
- **La oficina:** dos pisos con escritorios propios, comedor, terraza y Salón de Fiestas.
- **La ciudad:** ahí se empieza, en la Plaza Central. A la oficina se va en taxi, desde la parada. Tiene avenidas, una rotonda, tránsito y varias zonas: barrio, plaza, terminal de autobuses, municipalidad, restaurante, cine y disco, centro comercial, paseo costanera con canchita, zona industrial, playa, biblioteca y una cancha con pelota y marcador compartidos.
- **Tu cuenta (opcional):** entrar con Google o con Discord, una de las dos, para seguir con el mismo personaje en cualquier dispositivo. De la cuenta solo se guarda una huella de su número: ni el nombre ni el correo. Hace falta registrar el juego en cada servicio, con `<dirección del juego>/api/cuenta/google` o `/discord` como dirección de regreso, y poner las claves de `.env.example`.
- **Contra los bots:** hay topes por visitante (salas, personajes, pedidos y conexiones) en `server/src/guardia.ts`. Con las claves de Turnstile de Cloudflare, además se comprueba que haya una persona al crear un personaje o una sala. Las salas a las que nadie entró se borran en un día.
- **Tu personaje:** se arma eligiendo silueta, complexión, estatura, expresión, piel, pelo, ropa, calzado, un accesorio y un extra. Se crea una sola vez y es el mismo en todas las salas, con sus monedas, su mochila y su ropa. Se empieza con 250 monedas y, desde el día siguiente, hay un premio de 40 la primera vez que entras cada día.
- **Moverse y expresarse:** se corre con Shift o tocando dos veces el lugar. Hay ocho gestos con su cara, se puede bailar, saludar y sacar la notebook (L).
- **Trabajos:** repartir pedidos para Toni, servir mesas en el restaurante pescar en el muelle para venderle a Don Anchoa y trabajar en la oficina. Cada uno paga hasta unas 250 monedas por día.
- **Puestos:** comida, tragos, flores y jueguitos, de 3 a 25 monedas, para uno o para invitar a un amigo que esté al lado. En la oficina todo es gratis.
- **La Moda:** la tienda de ropa del centro comercial, con 14 prendas y accesorios que ven los demás.
- **Locales:** al restaurante, el cine, la discoteca y la biblioteca se entra por la puerta, con `E` o tocando el edificio. Cada uno es un mapa aparte, que se arma recién la primera vez que entras.
- **Música y cine:** la discoteca y el Salón de Fiestas comparten la música, y se escucha solo adentro. El cine tiene su propia lista de películas, que solo ven y escuchan los que están adentro (se eligen hablando con Rulo, en la boletería); con «Modo cine» se ve en grande.
- **Oficina:** sentado en un escritorio, el botón Trabajar da una tarea de 30 segundos según la sala (buscar errores, ordenar libros o revisar papeles). Cada día hay un proyecto que pide tareas de los tres tipos y paga 60 monedas a todos los que ayudaron; la meta es menor con poca gente. Un café da 10 segundos más. Las reglas están en `core/src/oficina.ts` y las corrige el servidor.
- **Ausente:** a los 5 minutos sin tocar nada (o desde Ajustes) el personaje queda con un 💤 y en Amigos dice "Ausente". Al tocar algo, vuelve. Nadie sale de la sala por estar quieto. En el cine o con el micrófono abierto no se activa solo.
- **Cola de música:** adentro de la discoteca o del Salón de Fiestas, cada uno pide música de YouTube y suena por turnos, así nadie acapara (hasta 5 pedidos por persona). Hasta 3 personas, cualquiera salta la canción; con más, se vota y hace falta más de la mitad. Quien lo pidió puede saltarlo siempre. Cuando la cola se vacía, sigue la música guardada.
- **Voz por cercanía:** se prende con el micrófono de arriba. Cuanto más lejos está alguien, más bajito se escucha. Lo que se habla en Reuniones y en el cine no sale de ahí.
- **Discoteca al compás:** la pista, los focos, los láseres y los que bailan siguen la música. El servidor busca la canción por su título en Deezer, mide el tempo de su fragmento de muestra y lo guarda en la sala. Si no la encuentra, usa un ritmo general.
- **Luces:** sombras según la hora y las lámparas, reflejos en los pisos lustrados y faroles de noche. Se apagan en Ajustes con «Sombras y reflejos».

La voz va directo entre los navegadores, así que quienes hablan entre sí podrían ver la dirección IP del otro. En las redes que no dejan conectarse directo, pasa por el servidor del juego, que la reenvía sin guardarla. El micrófono necesita `https` o `localhost`.

## Cómo funciona

| Carpeta | Qué hay |
| --- | --- |
| `core` | El plano, las reglas de una sala y la validación de los mensajes |
| `server` | Las salas, las conexiones y el guardado |
| `web` | El mapa (Phaser) y los menús (React) |

- Una sala admite 16 personas, una por escritorio.
- El personaje es uno por persona y se guarda aparte de las salas; el puesto sí es de cada sala. Se reconocen por el navegador. Para seguir desde otro, o desde otro link, copiá tu código personal desde Ajustes y usalo en «Usar mi código personal». Quien tenga ese código puede usar tu personaje.
- Cada sala es un archivo en `server/salas`. El chat no se guarda en el servidor: cada uno ve lo que se habló desde que entró. Las salas sin uso se borran a los 60 días.
- Las monedas son solo del juego: no se compran ni valen plata real.
- No hay usuarios ni contraseñas. Quien tenga el código entra, y cualquiera de la sala puede cambiarle el nombre. Las salas creadas con «Mostrar en la lista» aparecen al abrir el juego y entra cualquiera; se cambia desde Ajustes. De cada una se ve solo el nombre, el código y cuánta gente hay.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor y web con recarga automática, en http://localhost:5190 |
| `npm start` | Compila y sirve todo junto en http://localhost:8790 |
| `npm test` | Pruebas de las reglas y del servidor |
| `npm run typecheck` | Revisión de tipos |

## Licencia

[MIT](LICENSE): puedes usarlo, cambiarlo y compartirlo, manteniendo el aviso de autoría.

Los modelos de `arte/kenney` son de [Kenney](https://kenney.nl), de dominio público (CC0).
