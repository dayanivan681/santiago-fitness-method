# QA del rediseño · PR #25 (2026-12-05)

- **PR:** https://github.com/dayanivan681/santiago-fitness-method/pull/25. Rama `claude/rediseno-demo`, commit 91b8c0e. Sin fusionar.
- **Entorno de pruebas (staging):** https://claude-rediseno-demo.santiago-fitness-method.pages.dev
  - Tiene delante Cloudflare Access: hay que entrar con el email del coach.
  - Usa `[env.preview]`: D1 `santiago-staging`, R2 `sfm-fotos-staging`. Build lo confirmó con `wrangler pages download config`.
- **Cómo se probó:** la misma rama en local (`vite`, demo de cliente y de coach), a 390 px y a 1280 px. La pantalla de entrada se pintó desde `functions/lib/paginas.ts` de la rama.
  - El orquestador no pudo entrar en staging: lo impide Access.
- **Comprobaciones de Build:** 1167 pruebas, lint, build y tsc en verde. Sin migraciones ni nota de novedades.

## Funciona igual que en producción (sin regresiones encontradas)

- **Cliente · Entrenar:**
  - Al tocar el peso, el valor se selecciona y se sustituye.
  - 1350 cabe en la caja y avisa: «1350 lb/lado parece un error. Revisa el peso antes de guardar». No deja completar la serie.
  - Enter en el peso pasa a las reps.
  - Reps 10 + Enter guarda 135 × 10 y arranca el descanso (2:59).
  - «Terminar sesión» con 15 series pendientes pide confirmación: «Seguir entrenando» / «Terminar igualmente».
- **Coach:**
  - El buscador de clientes encuentra a Marcos al escribir «mar».
  - La ficha del cliente abre bien.
  - La biblioteca es bilingüe: «squat» encuentra «Hack squat» y «Sentadilla con barra».
  - En portátil (1280 px) se mantiene la barra lateral.
- **Entrada:**
  - Fondo nuevo, «Continuar con Google» y «Entrar con email», que despliega el formulario.
  - La CSP permite los estilos, las fuentes y el fondo.
- **Fidelidad al boceto:** Hoy, Entrenar y Progreso del cliente, y Hoy y Clientes del coach, se parecen mucho al boceto, con los GIF actuales de la app.
- **Consola:** sin errores nuevos. Solo el aviso conocido del service worker en modo `vite dev`.

## Arreglos recomendados antes de producción

1. **Clientes del coach: la insignia de pago «Al día» se lee como lo contrario de «Va tarde».**
   - Alicia sale con «Al día» en verde (pago) y «Va tarde» en amarillo (entrenamiento).
   - Propuesta: llamarla «Pago al día», o enseñar solo las de pago con problema («En gracia», «Sin suscripción»).
2. **Hoy del coach: «1/8 sesiones» junto a «17 % cumplimiento».**
   - Las cifras no cuadran a simple vista (17 % sale de lo que toca hasta hoy, no de 8).
   - Propuesta: usar la misma base o rotular «de lo que toca hoy».
3. **Progreso del cliente: «13 % de tu plan · 4 semanas».**
   - A un cliente que empieza le puede desanimar. El dueño pidió cuidado con lo que ven los clientes.
   - Decisión del dueño: quitarlo, cambiarlo o dejarlo.
4. **Progreso del cliente: el nombre del ejercicio sale dos veces,** en el título y en el selector. El boceto usa un botón «Cambiar».
5. **Tipografía mezclada:** van en Barlow normal, en vez de Barlow Condensed como en el boceto:
   - «Necesita revisión», «Actividad de la semana» y «Tus clientes» (coach);
   - «Tu recorrido» (cliente);
   - la hoja «¿Terminar la sesión?».
6. **Entrada: el icono de Google es un trazo dibujado,** no la «G» de Google, y se ve raro. Mejor la «G» oficial o sin icono.

## Para decidir con Santiago (lista de Build)

- Regla «Va tarde»: menos sesiones de las que tocarían a estas alturas de la semana.
- Cumplimiento del coach contra las sesiones del programa publicado.
- «% de tu plan» del cliente sobre las últimas 4 semanas.

## No comprobado

- Staging con sesión real: lo hace el dueño entrando con Access.
- iPhone físico.
- Datos reales de staging (clientes de QA).
- Estados vacíos: la demo siempre tiene clientes.
- Pantalla `Puerta`.

## Segunda vuelta: arreglos de Build (commit 136ef47)

El dueño dijo «Sí, encárgalos». Build aplicó los 6 arreglos en la misma rama, y Cloudflare Pages desplegó staging en verde.
- Build: 1169 pruebas (2 nuevas), lint, build y tsc en verde.
- QA local de la rama, a 390 px:

1. **Pago:** la insignia solo sale si hay un problema. Alicia ya no lleva «Al día»; Marcos lleva «En gracia» y Nora, «Sin suscripción». ✔︎
2. **Cumplimiento:** el anillo se llama «Al ritmo» y debajo dice «1 de 6 hasta hoy». En Clientes: «3 clientes · 17 % de lo que toca hasta hoy». ✔︎
3. **Progreso del cliente:** sin porcentajes; en su lugar, «1 sesión este mes». ✔︎
4. **Progreso:** el nombre sale una sola vez, y el botón «Cambiar ⌄» cambia de ejercicio. Probado con Hip thrust: se actualizan el título, la cifra, la gráfica y el récord. ✔︎
5. **Tipografía:** «Necesita revisión», «Actividad de la semana», «Tus clientes», «Tu recorrido» y la hoja «¿Terminar la sesión?» van en Barlow Condensed 700, medido en el navegador. ✔︎
6. **Entrada:** la «G» oficial de Google, a color sobre blanco, dentro del botón rojo. ✔︎

**Regresión:** 95 × 5 + Enter guarda la serie. «Terminar sesión» con 15 pendientes sigue pidiendo confirmación.

**Sigue sin comprobar:**
- staging con sesión (lo hace el dueño con Access);
- iPhone físico;
- estados vacíos;
- `Puerta`.

## Tour con el dueño en staging (sesión real de coach, clientes de QA)

El dueño entró en staging con Access y el orquestador recorrió con él:
- Hoy y Clientes del coach;
- la vista previa de Lucía: Hoy, Entrenar y Progreso.

Funciona con los datos de staging. Hay 5 detalles nuevos:

1. **Iniciales:** en el círculo de la fila de clientes, «Lucía · QA aislado» sale como «L·». Las iniciales deberían ignorar símbolos.
2. **GIF recortado en pantallas anchas** (Hoy del cliente, a tamaño tablet): se corta la cabeza. En el móvil se ve entero.
3. **Logros en cero:** con racha 0 sale «0 semanas seguidas». Mejor mostrar solo los logros conseguidos, o «Empieza tu racha».
4. **Tarjeta de la gráfica vacía y muy alta** cuando aún no hay gráfica (una sola sesión). Debería encogerse y quedarse con el aviso.
5. **Decimal con punto:** «2.5 lb/lado» en Progreso. En el resto de la app va con coma, «2,5».

**No se pudo ver:** la pantalla de entrada en staging, porque con la sesión de coach abierta `/entrar` redirige al panel. Se comprobó en local.

## Boceto frente a lo construido (el dueño: «faltan cosas que me habías enseñado en el boceto»)

**Faltan o son distintas de verdad:**
1. **Progreso · gráfica.**
   - Boceto: una sola línea limpia, con eje 120/135/150, de «oct» a «hoy», y el punto final marcado.
   - Construido: la gráfica antigua, con dos gráficas (Peso y Repeticiones), cajas de texto («Desde el 4 de noviembre…», «Mejor serie efectiva…») y el tramo discontinuo «3 sem sin entrenar».
2. **Progreso · «Tu recorrido».**
   - Boceto: cada sesión con «16 series · 52 min» y «✓ Completa», o «88 %» si quedó a medias.
   - Construido: «Upper A · Completado · 2026». Faltan las series, los minutos y lo completa que quedó.
3. **Entrenar · cabecera.**
   - Boceto: barra de progreso en segmentos (uno por ejercicio) e icono de lista para ver todos los ejercicios.
   - Construido: puntitos, «…» y el aviso «Desliza a los lados».

**Están hechas, pero en staging no se ven por falta de datos.** Solo hay 2 clientas de QA, sin actividad desde septiembre.
- Coach · Hoy: «Necesita revisión», «Pagos pendientes» y los anillos llenos.
- Coach · Clientes: los filtros «Al día» y «Sin publicar», y las etiquetas de pago.
- Cliente · Hoy: «última vez 135 lb» en la lista de ejercicios. Solo sale con historial.
- Estados vacíos: coach sin clientes y cliente sin entrenamientos.
- Se ven con datos en la demo de staging: https://claude-rediseno-demo.santiago-fitness-method.pages.dev/demo/coach y /demo/cliente.

## Tercera vuelta: igual al boceto + datos de uso (commit d7da8ae), en staging con sesión de coach

Build igualó las pantallas al boceto y cargó 5 clientes sintéticos solo en `santiago-staging` (con respaldo previo). Cloudflare Pages en verde.

**Coincide con el boceto (visto en staging, 390 px):**
- Coach · Hoy: anillos 11/24 · 61 % «Al ritmo» · 1 por revisar; Nora en «Necesita revisión» con «Revisar programa»; actividad de la semana.
- Coach · Clientes: filtros «Al día 3 · Va tarde 3 · Sin publicar 1»; Marcos «Va tarde»; iniciales «LQ» y «MQ» bien.
- Alicia · Hoy: segmentos de sesiones, «Tu semana», «Tu sesión, paso a paso» con «última vez 75 lb/lado» y punto rojo, sin miniaturas.
- Alicia · Progreso con Sentadilla: 145 lb/lado × 4, «+25 lb en 8 semanas», gráfica de una línea 115/132,5/150, «Tu recorrido» con series, minutos y «Completa» / «88 %».

**Por corregir:**
1. **Progreso abre en «Extensión de tríceps» (línea plana a 40 lb)**, no en Sentadilla. Debería abrir en el ejercicio principal o en el que más progresa, como en el boceto.
2. **«31 sesiones · Completas»** cuando una quedó al 88 %: deberían ser 30.
3. **«Tu recorrido» lista las 31 sesiones.** El boceto enseña las últimas 3; mejor unas pocas y «Ver más».
4. **Coach · Hoy · «Tus clientes»** enseña a los 3 que van «Al día». El boceto prioriza a quien necesita atención (Marcos «Va tarde», Nora «Sin publicar»).

**Sin comprobar todavía:** Entrenar en staging; entrar con la cuenta de cliente de Alicia; pagos pendientes (staging no tiene claves de prueba de Stripe: decisión del dueño).

## ¿Se nos olvida algo? Referencia de Dribbble y pantallas fuera del boceto

La referencia del dueño fueron los diseños de Dribbble (BetterFit y GymSync). De ellos propuse 4 cosas:
1. Hoy del coach con anillos y gráfica de actividad: hecho.
2. Lista de clientes con mini anillo: hecho.
3. **Etiquetas de músculo de color en la biblioteca y en el editor de planes: no entró en el boceto ni en la app.** Olvidado.
4. **Gráfica de progreso con línea roja y degradado:** el boceto la dejó blanca y sin degradado, porque el design system prohíbe los degradados y reserva el rojo para la acción principal. Lo decide el dueño.

**Pantallas que siguen con el estilo anterior** (vistas en staging): Biblioteca del coach, con títulos en Barlow normal, sin textura y con miniaturas vacías; y la ficha del cliente (Programa, Actividad, Pago y Perfil).
- No revisadas, pero tampoco estaban en el boceto: editor de programa, «Entrenar juntos», y Medidas y Fotos del cliente.
- Al lado de las pantallas nuevas se nota la mezcla de estilos.

## Cuarta vuelta (commit 27402ae), en staging con la sesión de coach

**Arreglado:**
- «Completas» marca 30; «Tu recorrido» enseña 3 sesiones y «Ver todo (31)».
- En Hoy del coach, «Tus clientes» empieza por los que van tarde. En staging salen las 2 clientas de QA y Marcos; Nora está arriba, en «Necesita revisión».
- Biblioteca con el estilo nuevo, etiquetas de color por músculo, y fotos donde existen. Sin foto, el recuadro lleva el icono en el color del músculo.
- Ficha del cliente (Programa y Actividad) y editor de programa con el estilo nuevo y etiquetas. Salí del editor con «Cancelar», sin cambios.
- Entrenar funciona en staging: segmentos, icono de lista, GIF, peso, reps, RIR, «Completar serie», «1 de 16 series» y descanso de 2:59.

**Por corregir:**
1. **Progreso de Alicia abre en «Press inclinado bajo (15°) en Smith»** (25 lb/lado, +5 lb), no en Sentadilla (+25 lb).
   - El criterio de subida relativa favorece los pesos pequeños.
   - Propuesta: la mayor subida en libras.
2. **La etiqueta dice «Biceps» sin tilde**, mientras que el grupo dice «Bíceps».
3. **Entrenar enseña «RIR».** El boceto decía «¿Cuántas repeticiones más podrías hacer?», que es más claro para el cliente.

**Menor:** en la Biblioteca, con 3 etiquetas por fila, el equipo se corta a 390 px («Peso cor…», «Polea / c…»).

**Sin comprobar:** entrar como Alicia. Hacerlo en este navegador cerraría la sesión del coach; lo prueba el dueño en su teléfono.

## Quinta vuelta (commit 23539d5), en staging con la sesión de coach

1. Progreso de Alicia abre en **Sentadilla con barra**: «145 lb/lado × 4 · tu mejor serie» y «Récord en Sentadilla con barra». ✔︎
2. La etiqueta se lee «Bíceps» con tilde, ahora a 14 px. El texto ya tenía la tilde, pero a 12 px no se veía. ✔︎
3. En Entrenar, **el cliente** ve «¿Cuántas repeticiones más podrías hacer?» con «RIR» pequeño, según Build y sus pruebas.
   - En la **vista previa del coach** sigue saliendo «RIR».
   - Detalle menor: la vista previa no enseña exactamente lo que ve el cliente. Se comprueba entrando como Alicia.
4. En la Biblioteca, el equipo baja de línea y ya no se corta. ✔︎

PR #25 sigue sin fusionar. Antes de producción faltan:
- el tour del dueño, entrando también como Alicia;
- los avisos de novedades;
- que Santiago confirme las reglas «Va tarde» y «Al ritmo»;
- el sí del dueño.

## Fluidez al hacer scroll (pedido del dueño, 2026-12-05)

El dueño nota que, a veces, el scroll «se aguanta un poco», en coach y en cliente.

**Cómo se midió:**
- Staging, vista de 390×844, en el navegador integrado y con la sesión de coach.
- Se revisaron los elementos, los efectos caros, las imágenes, las consultas periódicas y el hilo principal durante 16 s.
- **Límite:** no se pudieron medir fotogramas. El panel del navegador no estaba a la vista y el Mac es mucho más rápido que un teléfono. Hay que confirmarlo en el teléfono del dueño.

**Hallazgos, de más a menos probable:**

1. **El gesto «volver desde el borde» vigila cada toque** (`src/aplicacion/gestos.ts:182`, activado en `src/App.tsx:86`).
   - Solo pasa con la app instalada en la pantalla de inicio, y desde la primera navegación dentro de la app.
   - Registra `touchmove` con `passive: false` en todo el documento.
   - Así, el teléfono espera al JavaScript antes de mover la página en cada arrastre. Si la app está ocupada en ese momento (por ejemplo, con una consulta periódica), el scroll se queda quieto.
   - Afecta a coach y a cliente por igual, y no es del rediseño: ya estaba en `main`.
2. **La Biblioteca pinta los 336 ejercicios de una vez.**
   - Son 5 440 elementos y unos 30 600 px de alto, con 14 cabeceras fijas al subir.
   - Sus 57 fotos miden 850×567 (50–85 KB cada una) y se muestran a 56×56 px.
   - Todo eso se decodifica al hacer scroll.
3. **Consultas cada 4 s.**
   - Coach y vista previa: `/contexto` cada 4 s, más `/clientes` y `/cambios` cada 15 s.
   - Cliente real: sincronización, foto de perfil y fotos de Progreso, cada una cada 4 s.
   - En el Mac, ninguna bloqueó el hilo principal más de 8 ms. En un teléfono cuestan más, y con el hallazgo 1 coinciden con los tirones.
4. **La barra fija de Entrenar desenfoca lo que pasa por debajo** (`.entreno__barra`, `blur(18px)`).
   - Recalcula el desenfoque en cada fotograma del scroll, con el GIF debajo.
   - El rediseño ya quitó el desenfoque a la barra de pestañas y a la barra de progreso de la sesión.
5. **Textura de cabecera:** solo ocupa la cabecera (390×~100 px, al 50 %). No pesa.

**Pantallas ligeras:** Hoy del coach (153 elementos), Clientes (177), ficha de Alicia (175), y Hoy (121) y Progreso (152) de Alicia.

## Sexta vuelta (commits 1ae0f1d y 51191fb): scroll y toque

Revisado en staging a 390×844 con la sesión de coach. Cloudflare Pages en verde.

**Scroll (1ae0f1d):**
1. El gesto «volver desde el borde» ahora vive en una franja fija de 24 px. El `touchmove` no pasivo ya no está en todo el documento, y los toques cortos en la franja pasan a lo que hay debajo. ✔︎ (revisado en el código)
2. Biblioteca:
   - `content-visibility: auto` en los 13 grupos;
   - miniaturas de 252×168 y 12–19 KB, antes 850×567 y 50–85 KB;
   - las cabeceras fijas siguen funcionando a mitad de la lista, que se pinta bien en el centro;
   - el alto total no cambia (30 620 px), así que la barra de scroll no salta. ✔︎
3. Consultas cada 4 s: solo actualizan la pantalla si la respuesta cambió, y una revocación sigue avisando en el acto. Lo dice Build y lo cubren sus pruebas; no se puede medir desde aquí.
4. La barra de Entrenar tiene fondo sólido (#0b0c0d). No queda ningún `backdrop-filter` en Hoy, Clientes ni Entrenar. ✔︎

**Toque (51191fb):**
- Responden al presionar: Hoy del coach 10 de 10, Clientes 16 de 16, Entrenar de Alicia 30 de 31. Antes eran 4 de 10 y 8 de 17.
  - Las filas se iluminan.
  - Los botones encogen al 0,96 y vuelven con rebote.
  - Los enlaces se apagan.
  - El icono de la pestaña se hunde y salta.
- Falta solo «Más opciones» en la tarjeta de la serie. Menor.
- Vibración en completar serie, guardar/publicar y fin del descanso. En iPhone es un experimento y no funciona al terminar el descanso.
- Ni la sensación ni la vibración se pueden comprobar sin un teléfono: queda para el dueño.

**Lo que Build encontró y no cambió** (botones del coach que esperan a la red sin decir nada):
- «Revisado · Publicar programa» y «Guardar borrador» (`Coach.tsx:291`): guardan y además recargan dos veces antes del mensaje.
- «Guardar perfil» (`Coach.tsx:645`).
- Crear cliente (`Onboarding.tsx:150`).
- Guardar un ejercicio con foto o GIF (`HojaEjercicio.tsx:298`).
- Propuesta: decir «Guardando…» / «Publicando…» al momento, y enseñar el mensaje en cuanto se guarda, sin esperar a la recarga.

## Séptima vuelta (commit e1682a1): los guardados del coach responden al momento

Revisado en staging, contra el servidor real, con «Guardar cambios» de un ejercicio de la Biblioteca sin modificar nada (Ab Wheel Rollout, ejercicio de prueba).
- A los 3 ms del toque, el botón dice «Guardando…», gira el indicador y queda bloqueado. ✔︎
- Un segundo toque inmediato no manda otra petición: un solo guardado. ✔︎
- El guardado tardó 228 ms. La hoja se cerró a los 244 ms y la lista se recargó detrás (183 ms). ✔︎

**Sin probar contra el servidor:**
- «Revisado · Publicar programa», «Guardar borrador», «Guardar perfil» y crear cliente.
- Publicar o guardar un borrador cambiaría el estado de demostración, como Nora en «Necesita revisión»; el perfil es la cuenta de coach del dueño.
- Usan el mismo mecanismo y los cubren las pruebas de Build (`GuardarAlMomento.test.tsx`, 1 209 pruebas en verde).

## iPhone Duo (pedido del dueño, 2026-12-06)

**Medidas:** salen de `capabilities.plist` del tipo de simulador iPhone Duo en Xcode 27.2.
- Pantalla exterior: 466×678 pt.
- Pantalla interior: 669×951 pt, o 951×669 en horizontal.

**Simulador:** el runtime instalado (iOS 27.2, 24B8117) no admite el iPhone Duo, aunque el tipo de dispositivo existe. El SDK espera la compilación 24B8118. Mientras tanto, se prueba en el navegador emulando esos tamaños.

**¿Se ve el botón principal sin hacer scroll?** Staging, commit e1682a1.

| Pantalla | Tamaño | Hoy: «Comenzar entrenamiento» | Entrenar: «Completar serie» | GIF de Hoy |
|---|---|---|---|---|
| iPhone normal | 390×844 | Sí | Sí | 356×237 (boceto) |
| Duo cerrado (exterior) | 466×678 | Faltan 192 px | Faltan 71 px | 432×288 |
| Duo abierto, vertical | 669×951 | Faltan 54 px | Sí | 635×423 |
| Duo abierto, horizontal | 951×669 | Faltan 354 px | Faltan 80 px | 662×441 |

**Otros hallazgos:**
- El GIF de Hoy crece con el ancho, porque mantiene su proporción.
- En la pantalla interior en vertical, la app es la del teléfono estirada: los botones − y + quedan muy separados y el RIR se ensancha.
- En horizontal, el cliente se limita a 720 px centrados y deja aire a los lados.
- El coach ocupa todo el ancho, con las tarjetas muy alargadas.
- El dueño quiere el GIF tal como está en el boceto. En 390×844 no debe cambiar nada.

## Octava vuelta (f4b9759): iPhone Duo

Build adaptó el rediseño al Duo con solo CSS, entre 441 y 959 px de ancho y desde 500 px de alto. Cloudflare Pages en verde. Revisado en staging emulando los tamaños en el navegador.

| Pantalla | Tamaño | Hoy: «Comenzar entrenamiento» | Entrenar: «Completar serie» | GIF de Hoy | GIF de Entrenar |
|---|---|---|---|---|---|
| iPhone normal | 390×844 | Sí, sobran 25 px | Sí, sobran 43 px | 356×237, sin cambio ✔︎ | 130×86, sin cambio ✔︎ |
| Duo cerrado (exterior) | 466×678 | Sí, sobran 43 px | Sí, sobran 9 px | 181×121, junto al título | 94×62 |
| Duo abierto, vertical | 669×951 | Sí, sobran 32 px | Sí, sobran 202 px | 506×337, columna de 540 | 130×86 |
| Duo abierto, horizontal | 951×669 | Sí, sobran 87 px | Sí, sobran 172 px | 386×258, al lado de la sesión | 434×289; ejercicio a la izquierda y serie a la derecha |

**Además:**
- Coach, Hoy, en horizontal (951×669): rejilla de 2 columnas.
  - A la izquierda, los anillos y la actividad.
  - A la derecha, «Necesita revisión» y «Tus clientes».
- Coach, Hoy, en el Duo cerrado (466×678): «Revisar programa» se ve sin scroll; sobran 52 px.
- Al girar no se pierde lo que estás haciendo. Prueba: en Entrenar con el Duo cerrado, reps de 3 a 4; al pasar a 951×669 sin recargar, siguen en 4.
- No hay scroll horizontal en ninguno de los tamaños.
- **Efecto en iPad:** el iPad en vertical (768×1024) cae en el mismo rango y recibe el estilo del Duo abierto. Muestra una columna de 540, el GIF a 482×321 y el botón visible. Se ve bien.

**Pendiente:**
- En el Duo cerrado, en Entrenar, solo sobran 9 px.
  - En el navegador las zonas seguras miden 0.
  - Build dice que resta las zonas seguras en el cálculo, pero eso solo se confirma en el aparato o en el simulador.
- Simulador: hace falta un runtime de iOS que admita el iPhone Duo, cuya descarga decide el dueño.

**Simulador del Duo (2026-12-06):**
- El dueño aprobó la descarga.
- Runtime instalado: `iOS 27.2 (24B91016s)`, identificador `iOS-27-2-iPhone19-4`. Es el único que admite el iPhone Duo. El de 24B8118 no se puede descargar.
- Simulador creado: «QA Duo».
- App servida en local con el build de f4b9759: `wrangler pages dev` sobre una copia de `dist` sin los duplicados de iCloud, más el proxy de QA en `127.0.0.1:8789`. Se renovó la identidad local de QA, que había caducado a las 07:38.
- Primero el panel pidió permiso para usar «QA Duo» y nadie respondió. El dueño lo concedió después («ya») y la prueba se hizo.

## Novena vuelta (f4b9759): el Duo de verdad, en el simulador

Probado en «QA Duo» con el build de f4b9759 servido en local. Se revisaron el cliente (Lucía · QA aislado) y el coach, en Safari y con la app instalada en la pantalla de inicio. Las capturas están en la carpeta de notas compartidas, `duo-simulador/`.

**Hallazgo principal: lo que la web recibe de verdad no coincide con lo que emulamos.**

| Postura | Dónde | Tamaño que recibe la web | ¿Entra el estilo del Duo? |
|---|---|---|---|
| Cerrado | Safari | 382×580 (medido) | **No.** Safari ocupa una columna de 84 pt a la derecha y deja la barra de direcciones flotando abajo |
| Cerrado | App instalada | ≈382 de ancho (por captura) | **No.** iOS reserva la misma columna para cámara, hora y wifi |
| Abierto, horizontal | Safari | 951×537 (medido) | Sí. Pero la barra y las pestañas de Safari se comen 132 pt de alto |
| Abierto, horizontal | App instalada | ≈867×669 (por captura) | Sí. La hora y el wifi van en una columna a la derecha |
| Abierto, vertical | App instalada | 669 de ancho, menos ≈80 pt arriba para la hora | Sí |

**Cliente:**
- **Duo cerrado (Safari y app instalada): se ve el diseño de iPhone normal.**
  - El GIF grande ocupa casi toda la pantalla.
  - «Comenzar entrenamiento» queda debajo y hay que bajar para verlo. En Safari ni siquiera se ve el nombre de la sesión.
  - Los estilos del Duo cerrado de f4b9759 (desde 441 px) nunca se aplican en el aparato real, porque la emulación de 466×678 no existe allí.
- **Duo abierto en horizontal, app instalada:** Hoy y Entrenar, bien.
  - Hoy: GIF al lado de la sesión y el botón visible con margen.
  - Entrenar: dos columnas y «Completar serie» visible.
- **Duo abierto en horizontal, Safari (951×537):**
  - Hoy: «Comenzar entrenamiento» queda pegado a la barra de abajo y se le corta el borde inferior (unos 7 pt). Se lee y se puede tocar, pero no tiene aire.
  - Entrenar: bien. «Completar serie» visible con margen de sobra.
- **Duo abierto en vertical, app instalada:** Hoy y Entrenar, bien. En Hoy el botón queda justo encima de la barra, con unos 20 pt libres.
- Al girar y al abrir o cerrar, la app se queda en la misma pantalla.

**Coach (Safari):**
- Cerrado: diseño de iPhone normal, sin problemas.
- Abierto en horizontal: rejilla de dos columnas, bien.
- Abierto en vertical: una columna, bien.

**Detalles sin importancia:**
- Safari en inglés ofrece «Translation Available» porque la página está en español. En un iPhone en español no sale.
- En el coach, el botón flotante «Ayuda» deja una franja vacía de unos 45 pt encima de la cabecera.

**Qué propondría a Build (lo decide el dueño):**
1. **Duo cerrado:** dejar de usar el ancho para reconocerlo y usar la altura. Por ejemplo, el diseño compacto (GIF pequeño junto al título) para pantallas de hasta 440 de ancho y hasta unos 700 de alto.
   - Efecto lateral: los iPhone pequeños (SE, mini) también lo recibirían.
   - El iPhone normal (390×844) no cambia, como pidió el dueño.
2. **Duo abierto en Safari horizontal (537 de alto):** compactar un poco más Hoy por debajo de unos 600 de alto, para que el botón tenga aire.
3. Volver a probar en el simulador las cinco combinaciones de la tabla.

**Decisión del dueño (2026-12-06):** mandar a Build los puntos 1 y 2, y añadir otro.
- Con el Duo abierto en horizontal, la barra de pestañas pasa a una columna a la izquierda. Es la misma idea que usa iOS, que pone sus controles en una columna a la derecha para no estorbar la pantalla principal.
- La barra sigue abajo con el Duo cerrado, con el Duo abierto en vertical, en el iPhone normal y en el iPad en vertical.

**Estado del simulador:** «QA Duo» queda cerrado, como estaba al empezar. El servidor local y el proxy de QA siguen encendidos por si el dueño quiere seguir probando.

## Décima vuelta (7391d60): notas de novedades y Duo, antes de producción

El dueño pidió el pase a producción con notas para clientes y coach, y aprobó el texto («Sí, apruebo», 2026-12-06).

**Notas:**
- **Coach, «Tu panel, renovado»** (staging, 390×844):
  - Sale una vez con los 3 puntos aprobados y se cierra con «Entendido».
  - Al recargar ya no sale.
- **Clientes, «Tu app, más clara»** (local de Build, cliente de prueba Lucía):
  - Se simuló un cliente que ya había visto las notas anteriores pero no esta.
  - Sale con los 3 puntos aprobados, se cierra y no vuelve.
  - La guía de bienvenida espera a que se cierre la nota.
  - La demo pública no muestra notas a propósito; solo salen a clientes reales.
- El texto coincide palabra por palabra con lo aprobado.

**Duo:**
- **Abierto en horizontal (951×537):** las pestañas forman una columna de 84 px a la izquierda, de alto completo y sin scroll lateral. Se comprobó en el cliente local y en el coach de staging.
- **Cerrado (382×580):** la barra de 76 px queda abajo, sin scroll lateral.

**Resultado:** QA en verde. Se avisó a Build para fusionar la PR #25 en main y publicar producción. La PR #26 (revisión automática) no se fusiona hasta que decida el dueño.

**Producción (2026-12-06):**
- Build fusionó la PR #25 en main (9a725e0) y Cloudflare publicó en verde. El handoff quedó publicado (365e0fc).
- En https://santiago-fitness-method.pages.dev la demo de cliente y la de coach ya muestran el diseño nuevo a 390×844.
- Producción sirve el mismo archivo con las dos notas que se probó en local. Cada cliente y el coach las verán una vez al abrir la app.

## Undécima vuelta (PR #28, 1da6ad2): semana en números y hora de Puerto Rico

Encargo del dueño (2026-12-07): quitar «Va tarde» porque adivinaba, contar la semana con la hora de Puerto Rico y mostrar solo números exactos.

Revisado en staging (https://claude-semana-puerto-rico.santiago-fitness-method.pages.dev) con la sesión de coach. «Revisión» en verde en los dos runs y Cloudflare Pages en verde.

- Lunes 7, hora real: los 6 clientes con programa salen en gris, con «Faltan 4 · quedan 7 días» o «Faltan 3 · quedan 7 días». Nora sale «Sin publicar». ✔︎
- Reloj simulado en el navegador (los datos del servidor son los del lunes):
  - viernes 10 am: los de 4 sesiones pendientes, en ámbar (4 > 3); los de 3, en gris (3 = 3). ✔︎
  - sábado 3 pm: todos en ámbar, primero los de 4 que faltan. ✔︎
  - domingo 9 pm: «Faltan N · queda hoy» en Hoy y en Clientes. ✔︎
- Filtros «Todos · Les faltan · Sin publicar»; «Semana completa» no sale mientras nadie la complete. ✔︎
- Hoy: sin anillo «Al ritmo» y sin «hasta hoy»; queda «2/24 · hechas esta semana». Cabecera de Clientes sin porcentaje. Demo pública sin «Va tarde», «Al día» ni «Al ritmo». ✔︎
- Sin desbordes ni textos cortados a 390×844, 382×580 y 951×537; filas de 90 px. ✔︎
- Nota de coach «La semana de cada cliente, en números»: sale una vez y se cierra con «Entendido». ✔︎

**Sin comprobar en vivo:**
- El domingo por la noche con datos reales del servidor: hoy es lunes. Lo cubren las pruebas de Build con el reloj fijo.
- La pantalla del cliente: entrar como cliente cerraría la sesión de coach. En staging los 7 clientes tienen 4 días y 4 sesiones, así que no cambia nada visible.

**Detalle menor:** «Sin publicar» sigue en ámbar, como antes, con su icono de aviso; el ámbar significa «requiere tu atención».

### Producción (2026-12-07)

El dueño aprobó la nota y dijo «Sí, publícala».

- Fusionada en main (bd3b335). «Revisión» en verde en main (run 47875342362). Cloudflare desplegó bd3b335 en producción.
- Justo después de fusionar, producción todavía servía la versión anterior porque Cloudflare seguía construyendo. A los pocos minutos ya servía la nueva.
- En la demo del coach de https://santiago-fitness-method.pages.dev a 390×844: «Faltan 4 · quedan 7 días» en Clientes, filtros «Todos · Les faltan · Sin publicar · Pagos pendientes» y el anillo «hechas esta semana» en Hoy. ✔︎
- El código de producción ya no tiene «Va tarde» ni «Al ritmo». El único «Al día» que queda es el estado de pago (suscripción activa). ✔︎
- Pantalla del cliente en la demo: «Sesión 1 de 4 esta semana». ✔︎
- La nota de coach va en el código de producción. Solo sale en el panel real, no en la demo, así que Santiago la verá una vez al abrir su panel. No se comprobó en producción porque el Orquestador no entra con la cuenta de Santiago; en staging sí salió.
