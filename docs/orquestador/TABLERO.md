# Tablero del orquestador · Santiago Fitness Method

Actualizado: 2026-12-08. Lo lleva **SFM · Orquestador**, una sesión independiente que coordina el grupo Santiago Fitness.
Este archivo no lleva commit sin el sí del dueño.

## Resumen

| Sesión | Dónde | Estado | Espera del dueño |
| --- | --- | --- | --- |
| Build | Mac (worktree propio) | **Semana en números en producción (2026-12-07).** PR #28 fusionada en main (bd3b335) con el sí del dueño: cada cliente dice «Faltan N · quedan D días» o «Semana completa», con la hora de Puerto Rico; se quitaron «Va tarde» y «Al ritmo». «Revisión» y Cloudflare en verde; el Orquestador lo comprobó en producción. Antes: rediseño en producción el 2026-12-06 (PR #25, 9a725e0) y revisión automática en GitHub fusionada (PR #26, 8596498). Libre | Prueba del dueño en su teléfono (opcional) |
| Gifs (nuevo, bajo el orquestador) | Mac, carpeta principal | Libre | Visto bueno del Goblet pro y del Low-Bar |
| Gifs viejo | Mac | Archivada | — |
| SFM · Local (antiguo) · Goblet pro y design system | Mac | Archivada | — |
| SFM · Consulta D1 del panel (terminada) | Mac (worktree) | Archivada | — |
| Fitness App ☁️ → SFM · Nube · Vídeo MP4 de la biblioteca | Nube | Inactiva | Renombrarla |
| Santiago Fitness App → SFM · Nube · GIF horizontal del coach | Nube | Inactiva | Renombrarla; decidir PR #16 |

## Estado del repositorio

**Revisión del 2026-12-07 (orquestador):** `main` en `bd3b335` (PR #28, semana en números). «Revisión» en verde en main y Cloudflare Pages desplegó ese commit en producción. Lo que sigue es el historial.

**Revisión del 2026-11-23 (orquestador):**
- `main` en `7ca582c`, sin cambios desde el 22 nov. Cloudflare Pages: success. Turno libre.
- Repetido sobre `main`: 1129/1129 pruebas; lint, `tsc -b` y build sin errores.
- `npm audit`: 1 vulnerabilidad alta en `zod` 4.5.4 (GHSA-mrhx-c7xc-m3w5: memoria al validar colecciones con `.max()` muy grandes). Se usa en `functions/` para validar peticiones. Se arregla con zod ≥ 4.6.6. Encargado a Build el 2026-11-23: PR #20 (`claude/zod-seguridad`, zod 4.6.7).
  - QA del orquestador: diff mínimo (`package.json` + entrada de zod en el lockfile, con integrity igual a la del registro). Con `npm ci` limpio: 1129/1129, lint, tsc y build sin errores, y `npm audit` con 0 vulnerabilidades. Cloudflare Pages: pass.
  - Falta el sí del dueño para fusionar.
- PR #16 sigue en conflicto y sin tocar desde el 14 nov. La sesión de la nube pedida para él nunca arrancó.

- **Turno en `main`:** libre (`Owner: unassigned`, `Status: complete`, 22:45 UTC del 2026-11-20).
- **Último cambio en producción:** PR #17, animaciones en MP4 además de GIF. Se fusionó y se desplegó hoy.
  Los 3 MP4 oficiales ya están subidos a la biblioteca de producción (ver «Subida de los 3 MP4»). Falta verlos en la app.
- **PR abiertos (borrador):**
  - #15 `diseno/sistema-visual`: sistema visual 3D y pipeline de mocap. Es la rama del portafolio.
  - #16 `claude/animacion-coach-horizontal`, del 14 nov: el GIF apaisado del coach sale en cuadro horizontal.
    Necesita el sí del dueño para fusionarse.
- **Copia local (rama `diseno/sistema-visual`):** sin commit `AGENTS.md` y `CLAUDE.md`. Llevan la nota del traslado a iCloud.
  Sin seguimiento: `arte/sistema-visual/mocap/pro/` (incluye `low-bar-squat/`), `arte/sistema-visual/portafolio/`
  (`index.html`, `low-bar-squat-pro.gif`) y este tablero.

## Sesiones

### Build
- **Id:** `local_3b75b414-ddfa-49b1-a258-6fa25a55a72f`. La creó el orquestador el 2026-11-20 por orden del dueño. Es la sesión de código del producto.
- **Dónde:** worktree propio, con la rama `main`.
- **Tarea actual:** reclamar turno en `main` y registrar en `docs/HANDOFF.md` la subida de los 3 MP4, con `handoff:publish`. El dueño aprobó ese push.
- **Reparto:** Build programa. El orquestador coordina, hace QA y reporta al dueño.
- **Hecho:** entrada publicada en `main` en `d65dafd` (claim `ec41d41`). QA del orquestador correcta: solo cambia `docs/HANDOFF.md`, los datos coinciden y el turno queda libre. 1104/1104 pruebas, lint y build, según Build.
- **Encargo (2026-11-22, aprobado por el dueño):** fallos 1–5 de `QA-2026-11-20.md` (peso, número grande, barras flotantes, confirmación al terminar, scroll del alta) y buscador bilingüe ES/EN. Dos PR en borrador con turno de handoff; sin fusionar ni desplegar.
- **Entregado (2026-11-22):**
  - PR #18 `claude/qa-entrenar` (fallos 1–4).
  - PR #19 `claude/qa-alta-buscador` (fallo 5 + buscador).
  - Handoff publicado en `02ee69b`. Las vistas previas piden Cloudflare Access.
- **QA del orquestador (2026-11-22):** en local con la demo de cada rama, a 375 px. Los dos pasan; detalle en `docs/orquestador/QA-2026-11-22.md`.
- **Encargo (2026-11-22, pedido por el dueño):** quitar el tutorial automático del panel real del coach (`RecorridoCoach`); queda accesible desde Ayuda. Va como commit extra en el PR #19, con la nota de coach actualizada.
- **QA del PR #19 con el tutorial (2026-11-22):**
  - Commits `c868bbc` y `b2f3ea3`. Solo cambia `GuiaAyuda` del coach real, el test y la nota.
  - 1112/1112 y lint sin errores (repetido por el orquestador).
  - «Ver recorrido» sigue en Ayuda.
- **Criterio del dueño (2026-11-22):** las mejoras van al coach; a los clientes solo lo imprescindible y con cuidado.
- **Decisión del dueño (2026-11-22):**
  - PR #19: fusionar hoy con la nota de coach «Tu panel, más ágil» y sin la nota de clientes del buscador.
  - PR #18: solo lo esencial (fallos 1, 2 y 4), sin el cambio de barras (fallo 3). Nota de cliente de 2 puntos, pendiente de aprobación. No se fusiona hasta que el dueño lo pruebe en su iPhone.
- **Hecho (2026-11-22):**
  - **PR #19:** fusionado en `de36fa4`. Cloudflare Pages: success. Handoff `a0c2173`, turno libre.
    El orquestador lo comprobó en producción: el buscador bilingüe responde y la consola está limpia.
  - **PR #18:** recortado. Descanso idéntico a `main`, nota de 2 puntos y fusionable con `main`. Build reporta 1129/1129.
- **2026-11-22:** el dueño probó el #18 en su iPhone y aprobó publicarlo con la nota de 2 puntos y los umbrales.
- **PR #18 en producción:** fusionado en `f8ca827`. Cloudflare Pages: success. Handoff `7ca582c`, turno libre.
- **QA del orquestador en producción:** el peso se selecciona al tocarlo; 500 lb/lado pide «¿Es correcto?»; «Terminar sesión» pide confirmar («Te quedan 15 series»); el descanso queda como antes; consola limpia.
- **Siguiente paso:** ninguno. Pendientes sin encargar en la sección QA.

### Gifs (nuevo)
- **Id:** `local_41c8eb22-ac16-41fb-a9da-07b7b6c57008`, colgado del orquestador. Retomó el trabajo con `RELEVO-GIFS.md` y lo encontró todo en su sitio.
- **Gifs viejo:** `local_3adcc066-…`, archivado el 2026-11-20 con el sí del dueño. Lo que sigue en esta sección es su historial.
- **Dónde:** esta Mac, `~/code/santiago-fitness-method`, rama `diseno/sistema-visual` (PR #15).
- **Tarea:** animaciones 3D con Blender para el portafolio que se le enseñará a Santiago.
  Hechos: Goblet Squat pro y Low-Bar Back Squat (M02-107), este último afinado en manos y hombros.
- **Estado:** trabajando. Hoy subió los 3 MP4 a producción con el sí del dueño. Después los verificó en el simulador de iPhone: funcionan.
  Lo del Lateral Raise era la confusión con la ficha fija.
- **Espera del dueño:** visto bueno del Low-Bar Squat. Decidir si se commitea el trabajo de `mocap/pro/` y `portafolio/` en la rama `diseno/sistema-visual`.
- **Siguiente paso:** con el visto bueno, Heel-Elevated Squat (M02-121).

### SFM · Local (antiguo) · Goblet pro y design system
- **Id:** `local_084ac8e9-c95c-48ed-a676-693213246050`.
- **Dónde:** esta Mac, misma carpeta y rama que la principal.
- **Tarea:** Goblet Squat pro (en pausa: faltaban la vista de perfil y armar los dos GIF). También redactó el prompt del design system,
  que el dueño iba a pegar en otro chat.
- **Estado:** archivada el 2026-11-20 con el sí del dueño. Se puede recuperar desde Archivadas.
- **Nota:** el prompt del design system sigue en su transcripción.

### SFM · Consulta D1 del panel (terminada)
- **Id:** `local_765f5898-41db-4c7c-b2ce-9ff13712eecd`.
- **Dónde:** worktree `.claude/worktrees/silly-maxwell-20bf9e`, rama `claude/silly-maxwell-20bf9e`. Sin cambios ni commits propios.
- **Tarea:** revisar la consulta lenta del panel del coach.
- **Estado:** terminada. La consulta ya no corre en producción, que lee unas 190 mil filas al día (~4 % del límite gratuito de 5 M).
  No cambió código. El mayor consumidor ahora es la etiqueta de la biblioteca de ejercicios, con unas 90 mil filas al día. No es urgente.
  Notas: `side-session-notes/local_084ac8e9-…/d1-lecturas-2026-11-20.md`.
- **Estado final:** archivada el 2026-11-20 con el sí del dueño.

### Fitness App ☁️ → nombre propuesto: SFM · Nube · Vídeo MP4 de la biblioteca
- **Dónde:** nube. No puedo leer su transcripción y no puede contestarme.
- **Tarea:** animaciones en MP4 además de GIF (PR #17). Confirmado por el dueño.
- **Estado:** terminada. El PR #17 se fusionó y se desplegó en producción el 2026-11-20.
- **Espera del dueño:** renombrarla a mano. Los 3 MP4 ya los subió el chat Gifs; falta verlos en el iPhone.
- **Siguiente paso:** ninguno. Ya no tiene tarea; el dueño puede archivarla a mano.

### Santiago Fitness App → nombre propuesto: SFM · Nube · GIF horizontal del coach
- **Dónde:** nube. Mismas limitaciones.
- **Tarea:** hacer que un GIF apaisado del coach salga en un cuadro horizontal (PR #16, en borrador desde el 14 nov). Confirmado por el dueño.
- **Estado:** inactiva. El PR #16 tiene un commit y no se ha fusionado. El PR #17 cambió después el mismo componente, así que la rama choca con `main` en `ImagenConMovimiento.tsx` (comprobado hoy).
- **Espera del dueño:** renombrarla a mano. Decidir si sigue con el PR #16.
- **Instrucción enviada (2026-11-20):** poner la rama al día con `main` (merge, sin rebase), resolver el conflicto, pasar las pruebas y hacer push solo a la rama del PR. Sin fusionar, sin handoff y sin producción. Su resumen va en la descripción del PR #16. Entrega sin confirmar: puede que la nube la retenga hasta que el dueño la apruebe.
- **Revisado 2026-11-20 (noche):** el PR #16 sigue igual que el 14 nov. Un solo commit (`22d9ab1`), choca con `main`, y la descripción no cambió. La instrucción no llegó a ejecutarse.
- **Reenviada (2026-11-20, noche):** misma instrucción. Hay que aprobarla en esa sesión en unos 5 minutos.
- **Sustituida (2026-11-20, noche):** el PR #16 seguía sin cambios. Por orden del dueño, la tarea pasó a una sesión nueva en la nube, creada desde el orquestador: «SFM · Nube · GIF horizontal del coach» (task_8f8dfc3b). Esta sesión antigua ya no tiene tarea; el dueño puede archivarla a mano.

## Subida de los 3 MP4 a producción (2026-11-20, SFM · Local · Portafolio de GIFs 3D)

Con el sí del dueño («tú»), los tres vídeos de iCloud Drive › Descargas › Ejercicios Santiago se subieron a la
biblioteca de producción replicando lo que hace el editor de la app: vídeo en `biblioteca/<id>/animacion.mp4`, primer
cuadro como foto fija (JPEG 834×1112), fila de `ejercicios_coach_animacion` y `actualizado_en` tocados, GIF anterior
borrado de R2.

| Ref | Ejercicio | Vídeo |
| --- | --- | --- |
| M02-111 | Goblet Squat | `goblet-squat-60fps.mp4` |
| M02-177 | Romanian Deadlift con mancuernas | `romanian-deadlift-dumbbells-60fps.mp4` |
| M02-049 | Dumbbell Lateral Raise | `dumbbell-lateral-raise-60fps.mp4` |

- Verificado: R2 tiene los tres vídeos idénticos (SHA-256) a los originales; D1 cuenta 3 MP4 y 241 GIF (244 activos con animación).
- Respaldo de la foto y el GIF anteriores de los tres, y las filas D1 de antes:
  `~/code/sfm-assets/respaldo-biblioteca-2026-11-20/`.
- Verificado en simulador (iPhone 18 Pro, iOS 27.2, Safari, sesión de coach): nota «Movimientos en vídeo», insignias «Tuyo» y «Vídeo», y los tres arrancan solos y en bucle.
- Sin verificar: un iPhone real, la app instalada, el modo sin conexión y «reducir movimiento».
- Mejora posible, no urgente: mostrar la foto fija como póster mientras carga, porque ahora hay 2–5 s de negro.
- Sin código ni commit. Falta la entrada en `docs/HANDOFF.md` en el próximo turno de `main`.

## En curso: sesiones bajo el orquestador (2026-11-20)
- **Nube:** «SFM · Nube · GIF horizontal del coach», pedida a la app. Las sesiones de la nube no avisan al terminar: el QA se hace leyendo el PR #16.
- **Gifs:** la nota de relevo ya está escrita (`side-session-notes/local_3adcc066-…/RELEVO-GIFS.md`). El nuevo Gifs arrancó: `local_41c8eb22-ac16-41fb-a9da-07b7b6c57008`, colgado del orquestador. El Gifs viejo quedó archivado. El simulador de iOS sigue encendido; se apaga con `xcrun simctl shutdown 7D76FEE7-2FF8-4C21-BB69-9A8C6506FBD9`.

## Cómo se prueba (regla del dueño, 2026-12-06)

Cada cambio sube estos escalones en orden. Si uno falla, no se pasa al siguiente.

1. **Local, lo hace Build, siempre.**
   - `npm test`, `npm run lint` y `npm run build`.
   - Después abre la app en local con datos de prueba aislados (`qa:preparar`, `qa:servir`, `qa:acceso`) en los tamaños de la lista.
   - Si algo falla, no sube.
2. **GitHub, automático.** Las pruebas corren solas en cada subida y la PR se pone en rojo si algo falla.
   - En `main` desde el 2026-12-06 (PR #26): el workflow «Revisión» corre `npm ci`, test, lint y build.
3. **Staging, QA del Orquestador.**
   - Se revisa con el servidor real, Access, y la base de datos y las fotos de prueba, siguiendo la lista de tamaños.
   - Cuando el problema es de un aparato concreto, se usa el simulador (en local o en staging).
   - Después, prueba del dueño en su teléfono.
4. **Producción, solo con el sí del dueño.** Antes de publicar:
   - aviso de novedades aprobado;
   - copia de la base de datos si hay migraciones;
   - plan para volver al despliegue anterior.

**Lista fija de tamaños:**
- iPhone normal: 390×844.
- iPhone pequeño: 375×667.
- Duo cerrado: 382×580 en Safari y ≈382×640 con la app instalada.
- Duo abierto en horizontal: 951×537 en Safari y ≈867×669 con la app instalada.
- Duo abierto en vertical: 669×951.
- iPad en vertical: 768×1024.

**Cada entrega trae un solo tema**, para que sea fácil revisarla y deshacerla.

## QA
- **2026-12-04, repaso de bugs:** `docs/orquestador/BUGS-2026-12-04.md`. 2 importantes (reps al vaciar y pulsar Enter, confirmado en producción; MP4 corto de más de 5 MB sin recorte), 2 menores y 1 que ya existía. Bugs 1 y 2 arreglados (#21 y #22) y publicados el 2026-12-05 junto con #20 (zod). El orquestador lo comprobó en producción. Nuevo: aviso de `react-router` en `npm audit`, encargado a Build el 2026-12-05: PR #23 (react-router 7.18.7), publicado el 2026-12-05 (`5b0fc29`). El orquestador revisó producción; `npm audit` en 0. Bugs 3–6: PR #24, publicado el 2026-12-05 (`be81d5c`) y revisado en producción. Repaso del 4 dic cerrado.
- 2026-11-20: `docs/orquestador/QA-2026-11-20.md` (demo pública). Fallos 1, 2, 4 y 5 y mejora A (buscador): en producción el 2026-11-22. El fallo 3 (barras del descanso) se descartó por decisión del dueño. Pendientes sin encargar: fallos 6–8 y mejoras B–E (C la tiene que confirmar Santiago).

## Diseño
- **2026-12-05:** boceto «Hoy del coach» y «Clientes», inspirado en Dribbble (BetterFit, GymSync) y hecho con el design system «Santiago Fitness Method»: https://claude.ai/artifact/Ui55PDnbeY3HaYRmcJB5k5 . Es solo un boceto, sin código. Espera la opinión del dueño (y de Santiago) antes de encargarlo a Build.
- **2026-12-05:** se añade la página «Área de clientes» al mismo lienzo (Hoy, Entrenar y Progreso del cliente). El ejercicio usa el GIF actual de la app (`public/ejercicios/animaciones/sentadilla-barra.gif`), a petición del dueño. Al dueño no le gustan las figuras en la UI y las imágenes de ejercicios son cosa de Gifs. Se retiraron la figura generada con Higgsfield (2,5 créditos) y el fotograma del Low-Bar.
- **2026-12-05, recursos de UI con Higgsfield** (7 imágenes, unos 8,75 créditos): 3 insignias de logros (en Progreso del cliente), 2 ilustraciones de estados vacíos (página «Estados vacíos»), fondo de la pantalla Entrar y textura de las cabeceras de «Hoy».
- **2026-12-05, rediseño a staging:** primero el dueño pidió «publícalo en el demo para verlo primero». Luego corrigió: «solo quiero que sea publicado en nuestro testing environment antes de hacer el push a production».
  - Encargo a Build: rediseño de la app real (coach, cliente, entrada y vacíos) en una rama con su PR, sin fusionar.
  - Entorno de pruebas: la vista previa de Cloudflare de la rama, que usa `[env.preview]` (SFM_ENV=staging, D1 `santiago-staging`, R2 `sfm-fotos-staging`).
  - Producción no se toca hasta el sí del dueño. La nota de novedades se prepara en ese momento.
  - Material en `docs/orquestador/boceto/` (html, recursos, PNG).
  - Siguiente: QA del orquestador en staging → enlace al dueño → sí o no a producción.
  - **Hecho:** PR #25 en staging: https://claude-rediseno-demo.santiago-fitness-method.pages.dev (con Access).
    - QA local de la rama sin regresiones. Hay 6 arreglos recomendados: ver `QA-2026-12-05-rediseno.md`.
    - Espera al dueño: ver staging y decir si Build hace los arreglos.
  - **El dueño dijo «Sí, encárgalos».** Build está con los 6 arreglos en la misma rama. Criterios elegidos por el orquestador:
    - pago: insignia solo si hay problema;
    - cliente: sin % de cumplimiento, en su lugar una cifra positiva;
    - Google: la G oficial o sin icono.
    - Después: QA de los arreglos y aviso al dueño.
  - **Hecho:** arreglos en 136ef47, staging desplegado. La QA local confirma los 6 y no hay regresiones.
    - Espera al dueño: verlo en staging.
    - Antes de producción: notas de novedades (coach y clientes) aprobadas por el dueño, y las reglas «Va tarde» y «Al ritmo» con Santiago. (Resuelto el 2026-12-07: el dueño las quitó por imprecisas; ver la PR #28 más abajo).
  - **Tour con el dueño en staging (5-dic):** todo funciona. Salen 5 detalles nuevos (iniciales «L·», GIF recortado en tablet, logro en cero, tarjeta de gráfica vacía, «2.5» con punto): ver el QA.
  - **El dueño: «modélalo como el boceto. la idea es poder ver el uso final pero en staging antes del deploy».**
    - Encargo a Build: igualar el boceto (gráfica, «Tu recorrido», cabecera de Entrenar, lista de Hoy) más los 5 detalles del tour.
    - Script idempotente de datos sintéticos SOLO en la D1 de staging: 5 clientes como en el boceto, 8 semanas de historial y una cuenta de cliente de prueba (credenciales fuera de git, en las notas compartidas).
- **2026-12-07, semana en números (PR #28):** el dueño pidió que el reloj corra con la hora de Puerto Rico y que nada sea confuso para Santiago: «si no es preciso y es confuso, mejor eliminarlo». Eligió cambiar «Va tarde» por números exactos.
  - Ahora cada cliente dice «Faltan N · quedan D días» (o «queda hoy» el domingo) y sale en ámbar solo si le faltan más sesiones que días. Si hizo todas las de su programa, «Semana completa».
  - Se quitaron «Va tarde», «Al día» (de la semana) y el anillo «Al ritmo». La semana va de lunes a domingo con la hora de Puerto Rico, en el servidor y en el teléfono.
  - QA en staging en verde (undécima vuelta de `QA-2026-12-05-rediseno.md`). Fusionada con el sí del dueño (bd3b335). «Revisión» y Cloudflare en verde, y comprobada en producción.
  - Nota de coach «La semana de cada cliente, en números», aprobada por el dueño. Santiago la verá una vez al abrir su panel real.
- **2026-12-08, iPhone Duo:** el Duo es el teléfono del dueño. Las revisiones en él (incluido el aviso «Desliza a los lados» con el Duo cerrado) eran para su aparato, no un pedido.
  - La app no usa la barra vertical del Duo (la franja derecha con la hora y los botones). Una app web no puede: iOS 27.1 solo deja poner botones ahí a las apps nativas, y la web solo recibe el margen para no quedar debajo.
  - Alternativas descartadas por ahora: un menú lateral propio en pantallas anchas, o envolver la web en una app nativa de la App Store.
  - El dueño eligió «Dejarlo así». No se vuelve a proponer salvo que el dueño lo pida.

## Pendientes del dueño
- ~~Aprobar el aviso de novedades para clientes del rediseño y decidir si Build construye el área de clientes del boceto~~ (publicado con el rediseño el 2026-12-06).
0. ~~PR #18: probar en el iPhone y aprobar la nota~~ (hecho el 2026-11-22).
1. Renombrar las dos sesiones de la nube (nombres arriba).
2. Visto bueno del Low-Bar Squat, para pasar al Heel-Elevated Squat.
3. Decidir sobre el PR #16 (fusionar o cerrar).
4. ~~Subir los 3 MP4~~ (hecho) y ~~verlos en la app~~ (verificado en simulador de iPhone el 2026-11-20). El dueño lo comprobó en su iPhone real y está bien. Falta la app instalada, el modo sin conexión y «reducir movimiento».
   El Lateral Raise no era un fallo: la ficha del coach se llama «Dumbbell Lateral Raise»; la fija «Elevación lateral con mancuernas» sigue con su GIF.
5. ~~Registrar la subida en `docs/HANDOFF.md`~~: hecho en `d65dafd`.
6. Decisiones abiertas: FitForge, las llaves de prueba de Stripe, los extras de Higgsfield y el color de la gráfica de progreso.
   ~~El aviso «Desliza a los lados» en el Duo cerrado~~: no era un pedido (2026-12-08, ver Diseño).
7. Probar la semana en números en su teléfono (opcional).
