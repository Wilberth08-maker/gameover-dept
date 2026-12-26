# GAME OVER DEPT. — Archivo maestro

Web oficial de **GAME OVER DEPT.** (`@gameover.dept`), barbería y tienda de streetwear en Chetumal, Quintana Roo.
Drop actual: `GO-2026-VOL.01`
Publicada como muestra en https://gameover-dept.vercel.app/ (cada `push` a `main` publica).

**Jerarquía del negocio: primero la BARBERÍA, después la ropa.** La portada, el CTA principal y los metadatos hablan de la barbería (`AGENDAR CORTE`). La tienda es el segundo acceso.
**`NO RESPAWN. NO RESTOCK.` es el lema del DROP de ropa, no de la barbería ni de la marca.** Usarlo solo junto al drop (`DROPS`, visor de prendas, acceso `VER DROP 2026`).

Lee este archivo completo al iniciar cada sesión. Idioma de trabajo y de la interfaz: español (México).

---

## 0. Dónde nos quedamos (25-dic-2026)

Actualizar esta sección al cerrar cada sesión de trabajo.

- **Listo y publicado:** barbería, Bodega, visor, `SAVED`, ticket con sonido, enlaces cortos, tráiler (con canción y solo efectos) y panel local con buscador y marcado de cuello.
- **En curso:** venta de la web a sus dueños. La cotización en PDF está en la raíz, fuera de Git; sus precios no se escriben en este repositorio, que solo guarda código. El panel no se entrega: lo usa el desarrollador para actualizar el catálogo.
- **Falta para entregar:** precios reales de servicios, perfumes y productos (quitar los `demo: true`), prueba en iPhone y en el navegador de Instagram, hospedaje que permita uso comercial y dominio.
- **Sin confirmar:** marcar pinzas en el panel y corregir los recortes de la lista de §2.
- **Después:** Fase 7 (control desde el celular con Supabase), solo cuando el usuario la pida.
- **Solo en la laptop, fuera de Git:** PDF del catálogo, `fotos-originales/` (cuando exista), `scripts/.cache/`, `trailer/musica/`, `trailer/salida/` y `trailer/takes/`. Respaldarlos aparte.

## 1. Checklist de fases

- [x] **Fase 0** — `CLAUDE.md`, dirección creativa y recomendaciones (elecciones confirmadas, ver §2)
- [x] **Fase 1** — Setup, tokens, logo SVG, preloader y HUD Dock
- [x] **Fase 2** — Extracción del catálogo PDF, Dock deslizable y panel local del catálogo
- [x] **Fase 3** — Escena 3D del Hero (`STUDIO`)
- [x] **Fase 4** — Rack interactivo (`DROP // ARCHIVE`), visor y `SAVED`
- [x] **Fase 5** — Barbería, perfumería, guardados y WhatsApp
- [ ] **Fase 6** — Auditoría móvil, SEO, despliegue y `ADMIN_DROPS.md`
- [ ] **Fase 7** — Panel en línea para el propietario con Supabase

## 2. Decisiones

Una recomendación NO es una decisión: no implementar nada "pendiente" sin confirmación del usuario.

| Tema | Decisión | Estado |
|---|---|---|
| Pieza 3D del Hero | Espejo de estación `CONTINUE?` | Confirmado |
| Tipografía | Anton + JetBrains Mono (autohospedadas con Fontsource) | Confirmado |
| Extra 1 | Grano editorial | Confirmado, hecho en Fase 1 |
| Extra 2 | Flash de obturador + sonido opcional | Confirmado, hecho en Fase 1 |
| Extra 3 | Contador `LIVES` con stock real de `drops.json` | Confirmado, hecho en Fase 3 |
| Sello `APARTADO` | Ámbar `#F5B301` | Confirmado |
| Marcas en el catálogo | Se publican: el usuario confirma que las prendas son originales | Confirmado |
| Datos que faltan | El usuario autorizó inventar nombres y precios de muestra (§5) | Confirmado |
| Lenguaje | TypeScript | Aplicado en Fase 1 |
| Navegación | Dock deslizable + compacto al bajar | Confirmado, hecho en Fase 2 |
| Deslizar entre secciones | Un deslizón rápido en cualquier parte de la pantalla pasa a la sección de al lado, además del Dock. En un tubo manda la ropa: solo cambia de sección si ya estaba en esa orilla. Un arrastre lento sigue moviendo el reflejo del espejo | Confirmado, hecho antes de la Fase 5 |
| Panel del catálogo | Local, sube fotos y recorta solo | Confirmado, hecho en Fase 2 |
| Mejoras de la Fase 3 | Reflejo que sigue al dedo · prendas reales en el cristal · calidad automática | Confirmado, hecho en Fase 3 |
| Prenda del cristal | Muestra código y precio; al tocarla abre esa pieza | Confirmado, hecho en Fase 3 |
| Sonido del viaje | Apagado del CRT y zumbido de neón, solo con el sonido activado | Confirmado, hecho en Fase 3 |
| Color de la escena | Concreto aparente gris neutro, negros profundos y neón. **Sin azul:** el usuario lo rechazó | Confirmado |
| Entrada al estudio | No entra sola: se perderían las prendas del cristal. Se entra tocando el espejo | Confirmado |
| Apertura de la portada | Película de 7.6 s a pantalla completa: lata que se agita a oscuras, neón que intenta encender, cámara que recorre el grafiti mientras se pinta, cae la estrella GO y entran los botones | Confirmado |
| Sonido de la apertura | Lata que se agita a oscuras (antes del parpadeo) y spray en UN chorro continuo (aprobado), ambos calcados del espectro de grabaciones del usuario. Estrella: fierro agudo y filoso, como navaja, con un rebote (`STEEL` en `metal.ts`), elegido entre tijeras, platillo y yunque. **Rechazado:** ráfagas "pss, pss", spray centrado en 5 kHz ("globo"), lata grave o con mucho cuerpo, golpe de campana y golpe de fierro grave. Se sintetiza en el navegador, sin archivos de audio | Confirmado |
| `PRESS START` | Un toque enciende la película con sonido (el navegador lo exige). Sin toque arranca sola y muda a los 6 s. Hay `SALTAR` | Confirmado |
| Precio del corte | No se muestra en la portada, el estudio, WhatsApp ni los metadatos: ya tienen clientela. **Excepción pedida después:** sí se muestra `$200` en `¿Qué te hacemos?` de `BARBER` | Confirmado, hecho |
| Entrada a la web | La apertura corre siempre la primera vez que se ve la portada en cada carga, aunque se entre por otra sección. Nunca se salta por lentitud ni por salir a otra app en `PRESS START` | Pedido por el usuario, hecho |
| Ubicación | Acceso `MAPA` en la barra superior de todas las secciones. Se quitó el bloque del final de la portada, que ahora mide una sola pantalla. La cinta `CÓMO LLEGAR` de `BARBER` se quitó a petición del usuario: ya está `MAPA` | Confirmado, hecho |
| Instagram | Ícono junto a `MAPA`, en la barra superior de todas las secciones (`INSTAGRAM_URL` en `business.ts`) | Confirmado, hecho |
| Lado de los carteles | Manuel siempre a la izquierda y Wil a la derecha, igual que sus botones. En cada visita solo se turna quién va grande y encima | Pedido por el usuario, hecho |
| Espejo en computadora | Más ancho (1.80 m) y más alto: título y botones van en una sola franja (desde 1024 px) para cederle espacio. No pasa por debajo de las letras: taparía tijeras y prendas. Al salir una prenda, el texto se apaga y ella llena el cristal | Confirmado |
| Grafitis | Collage desordenado de tatuajes tipo flash: tamaños muy distintos, encimados, cortados en la orilla o detrás del espejo. **Rechazado por el usuario:** letras en columna y dibujos alineados del mismo tamaño ("puntos de dominó"). `GAME` / `OVER` acostados solo en computadora y en el estudio. El rosa se usa SOLO en grafitis | Confirmado |
| Parte baja de la portada | El concreto sigue hasta abajo (le gustó). Título en Anton con pintura gastada, botones neón sólidos y cinta negra para el drop. **Rechazado:** stickers `HOLA, SOY` y título a marcador ("caricatura", "emoji genérico") | Confirmado |
| Rack | "Bodega": muro de concreto con un tubo por categoría, en HTML/CSS (no 3D: las prendas son fotos planas). Al tocar una prenda se descuelga, vuela al frente y se gira con el dedo | Confirmado, hecho en Fase 4 |
| Pans & Shorts | Sin filtro propio: los `SHORT …` van en `SHORTS` y los demás en `PANTALONES`. Conservan su código `PSD` | Confirmado, hecho en Fase 4 |
| Mejoras de la Fase 4 | `MI TALLA` (se recuerda en el teléfono) · sonido de ganchos · riel rápido | Confirmado, hecho en Fase 4 |
| Orden en el rack | Disponibles primero, luego apartadas y al final vendidas; dentro de cada grupo, orden de catálogo | Aplicado en Fase 4 |
| Bodega como un solo lugar | Muro de concreto continuo, dos postes que unen los tubos, neón distinto en cada piso y piso al final. **Descartado:** carrusel de un solo tubo (esconde categorías) y gradiente de color (compite con la ropa) | Confirmado, hecho en el pulido |
| Ambiente de bodega | Solo una repisa a media página y cajas en el piso. Nunca cajas en cada piso ni delante de prendas | Confirmado, hecho en el pulido |
| Riel rápido | Cierre metálico con dientes que encajan y jalador con el número de prenda. **Delgado:** el primero le pareció muy grueso | Confirmado, hecho en el pulido |
| Grafitis de la bodega | Tatuajes de la portada más una carita derretida nueva. Uno manda por piso, de tamaños distintos, junto al título o en las orillas. **Rechazado:** palabras rosas sueltas | Confirmado, hecho en el pulido |
| Distintivo del desarrollador | `<w-mark>`: cinco puntos que al tocarlos forman la W del portafolio, con crédito y enlace. El azul solo aparece ahí | Confirmado, hecho en el pulido |
| Easter eggs | Apagón (tres toques a un neón) y caja `GAME OVER` (`CONTINUE?`, descuelga una prenda disponible al azar) | Confirmado, hecho en el pulido |
| Limpieza del maniquí | Aplicada a las 100 piezas: 124 fotos con `neck` (camisas, deportivas y hoodies) y 28 con `neck` + `clips` (pantalones y shorts). Quedaron como estaban, a propósito: `CAM-038` frente (la etiqueta cuelga arriba del cuello) y `HOD-010` | Confirmado, hecho |
| Pantalones y shorts | Conservan las pinzas, la varilla y el ganchito REALES de la foto; el gancho dibujado se une ahí. Le encantó. **Descartado:** pinzas dibujadas (se verían dobles) y cortar en la cintura. Si la cámara cortó una pinza, no se inventa | Confirmado, hecho |
| Defectos de recorte por corregir | Recomendado como tanda aparte, con contorno manual como `CAM-021`. Tela translúcida: `CAM-003 004 006 020 029 032 033 034 035 036 038 040 042 046`, `CDP-008`, `HOD-004 005 006`, `PSD-003 004 005 008`, `PAN-009 010`. Restos del fondo o del tripié: `CAM-014 035 044`, `CDP-003 005 007`, `HOD-003 014 016`, `PAN-007` | Pendiente |
| Marcar el cuello en el panel | Botón `Marcar cuello` en camisas, deportivas y hoodies: unos toques en el borde, vista previa en vivo y guardar. La marca se conserva con `Otro recorte`; al cambiar la foto hay que marcar de nuevo | Confirmado, hecho |
| Buscador del panel | Busca por código (`cam17`), nombre, talla, precio, categoría y estado, en cualquier orden. Tecla `/` | Pedido por el usuario, hecho |
| Backend con Supabase (Fase 7) | Se deja para después: por ahora no lo va a usar | Decidido por el usuario |
| Marcar pinzas en el panel | Extender ese botón a pantalones y shorts: tocar la cintura, las dos pinzas, las puntas de la varilla y el ganchito, con vista previa. Usa el método `clips`. Mientras no exista, un pantalón subido o vuelto a recortar desde el panel sale con el bloque negro a la vista | Propuesto, el usuario preguntó si se puede; falta que confirme |
| Vista `BARBER` | Carteles B&N rotos pegados al concreto; el grande se turna entre Manuel y Wil en cada visita. Abajo, servicios pintados y repisas de perfumes y productos (nada se desliza de lado). **Descartado:** dos espejos (repite la portada) y pantalla partida (estira las fotos) | Confirmado, hecho en Fase 5 |
| Pedido | Ticket impreso para una prenda, un producto o todo `SAVED`. Perfumes y productos se guardan junto con la ropa y se piden en un solo mensaje. Vendidas y apartadas no entran | Confirmado, hecho en Fase 5 |
| Citas | La web **pregunta** si hay espacio (servicio + `HOY` / `MAÑANA` / `CUANDO HAYA`), nunca da la cita por hecha: tienen muchas y no es seguro. No mostrar horarios libres ni decir "cita agendada" | Confirmado, hecho en Fase 5 |
| Corte junto con el pedido | Casilla del ticket que agrega al mensaje la pregunta por un corte | Confirmado, hecho en Fase 5 |
| Silla de barbero 3D | En `BARBER`, sección `¿Qué te hacemos?`. Se gira con el dedo 360° y reacciona al servicio: corte = gira y queda de frente; barba = reclina respaldo y sube descansapiés; ceja = reclina poco; cada combinación tiene su postura. Modelo propio con la foto del usuario como referencia. La parte de atrás es interpretada: si manda foto, copiarla | Confirmado, hecho |
| Neón de la silla | El verde va en el tubo, el muro y el piso; en la silla solo un filo en las orillas del cuero. **Rechazado:** el reposapiés pintado de verde (la silla es negra con cromo) | Confirmado, hecho |
| Silla en vivo en lugar de imágenes | La primera versión, con imágenes, se veía borrosa y a brincos al frenar (**descartada por el usuario**). Ahora es 3D en vivo con piel charolada y costados laqueados. La probó en su Honor Magic 8 Lite: "va superfluido", le encantó | Confirmado, hecho |
| Combinar servicios | Poder elegir varios a la vez, p. ej. corte + ceja / detalle. "Corte + Barba" ya no es botón: al elegir los dos se aplica el combo (`COMBO`, $300 de muestra). Siempre queda al menos uno | Confirmado, hecho |
| Elegir qué pedir | En `SAVED`, seleccionar cuáles de las guardadas entran al pedido. Todo empieza seleccionado; se recuerda lo que se desmarca. Sustituye al `PEDIR` de cada renglón | Confirmado, hecho |
| Enlace corto | `/p/CAM-017`, con vista previa en WhatsApp. `?item=CAM-017` también abre la prenda | Confirmado, hecho en Fase 5 |
| Prioridad de contenido | Barbería primero; el lema es solo del drop | Confirmado |
| Marcar ventas desde el celular | Supabase (PostgreSQL + cuentas + fotos) como Fase 7 | Confirmado |
| Datos de muestra al publicar | Se publica como muestra, con los datos inventados y su rótulo `MUESTRA`. Mientras quede un `demo: true`, la web pide a Google no mostrarla (`noindex`, automático) | Confirmado por el usuario; el `noindex` es criterio nuestro |
| Dominio | Gratuito de Vercel (`.vercel.app`). Dominio propio: posible opción, no es seguro | Confirmado |
| Horario | No tienen: trabajan por citas, puede ser todo el día. No mostrar horario ni "abierto / cerrado" | Confirmado |
| Teléfonos del negocio | Manuel y Wil usan siempre iPhone: Safari y su Instagram mandan en las pruebas | Confirmado |
| Plan de Vercel | El plan gratuito (Hobby) es solo para uso personal o no comercial, según sus términos (§4, revisado el 25-dic-2026), y pueden retirar el sitio sin aviso. Una barbería que vende no cabe ahí. Falta elegir: Vercel Pro (20 USD al mes por desarrollador) u otro proveedor | Pendiente, decide el usuario |
| Tráiler | Vertical de 22 s para Reels, TikTok y WhatsApp. Celular 3D sobre el concreto de la marca, con la app real grabada adentro. **Descartado:** `NEW ERA` (marca de gorras), `DIRECT BOOKING` (suena a cita confirmada), perfumes, precios de barbería, rejilla y partículas | Confirmado; el primer video le gustó. Falta que vea la versión con música |
| Música del tráiler | "Praise The Lord (Da Shine)", desde el segundo 28.81 del archivo del usuario: 3 s de flauta y el bajo cae con la estrella. Sin cortes, para repetirla igual en Instagram. Sabe que tiene copyright y que la letra es explícita. **Descartado:** empezar en 22.81 (el bajo caería hasta la Bodega) y la versión instrumental con uniones | Confirmado por el usuario |
| Prenda retirada | Aviso `CAM-999 // NO RESTOCK` en la Bodega. **Rechazado:** "Esa ya voló" (no va con la marca) | Hecho en Fase 6; el usuario aún no ve el texto |
| Compartir prenda | Botón en el visor: menú del teléfono o copia el enlace | Confirmado, hecho en Fase 6 |
| `CAM-050` | Sigue a la venta sin foto de espalda: la que tenía era de `CAM-009` | Aplicado en Fase 6 |
| Recorte de fotos subidas desde el celular | Cola en Supabase que procesa la laptop del desarrollador; servidor propio si crece | Pendiente |

**El espejo por dentro (Fase 3):** al tocarlo, el CRT se apaga en una línea, la cámara atraviesa el cristal y aparece el estudio de noche: concreto oscuro, flash directo y tubo de luz neón. Al frente, `PLAYER 01 // MANUEL` y `PLAYER 02 // WIL` como fotos B&N colgadas, cada una con AGENDAR; al fondo, el rack con prendas del drop, que lleva a `DROPS`.

### Gustos del usuario (aprendidos en la Fase 3)

- Le gustan las animaciones y lo imponente: **streetwear real**, texturas de calle (concreto, spray, cinta, desgaste), neón y negros profundos.
- No le gusta: lo serio o de "app genérica", lo pálido, el azul, lo caricaturesco o tipo emoji, los brillos en la pintura, ni los elementos alineados y del mismo tamaño.
- Composición: un elemento manda y los demás varían mucho de tamaño. Si la textura ya pesa, los botones van limpios y sólidos.
- Pide opinión honesta: decir qué conviene y por qué, aunque sea "así ya está bien". Se expresa informal; interpretar la intención y mostrar el resultado.
- Revisar cada cambio en celular **y** en computadora: lo que se ve bien en una puede fallar en la otra.

## 3. Reglas de trabajo (obligatorias)

1. **Una sola fase a la vez.** Al terminar: detenerse, explicar lo hecho, decir cómo probarlo en local, dar el comando de commit y esperar confirmación.
2. **Consultor proactivo en cada fase.** Comparar opciones, decir cuál se recomienda y por qué, y proponer 2 o 3 mejoras de alto impacto. El usuario elige cuáles activar antes de escribir ese código.
3. **Git es manual.** NUNCA ejecutar `git add`, `git commit` ni `git push`. El usuario lo hace desde Git Bash.
   - Entregar el comando exacto: Conventional Commits + emoji (`📝 docs:`, `✨ feat:`, `🎨 style:`, `🐍 chore:`, `🕹️ feat:`, `👕 feat:`, `🚀 deploy:`).
   - **Sin** `Co-Authored-By` ni ninguna otra firma de IA.
4. **Actualizar este archivo al cerrar cada fase:** checklist, decisiones y hallazgos.
5. **No presentar datos inventados como reales.** Los de muestra van con `demo: true`. Nunca inventar stock ni estado de las prendas.

## 4. Marca

`BARBER / FASHION / PHOTO / CULTURE // CHETUMAL`

**Concepto:** Streetwear Editorial / Dark Minimal / Y2K Chrome. Sobrio, clásico y con actitud. Nada infantil, caricaturesco ni saturado.

| Token | Hex | Uso |
|---|---|---|
| `obsidian` | `#09090B` | Fondo principal |
| `carbon` | `#121215` | Superficies y tarjetas |
| `line` | `#27272A` | Bordes sutiles |
| `bone` | `#F4F4F5` | Texto principal |
| `ash` | `#A1A1AA` | Texto secundario |
| `neon` | `#39FF14` | SOLO tallas, indicadores activos, luz 3D y CTAs clave |
| `stamp` | `#EF4444` | SOLO sello diagonal `VENDIDO` |
| `hold` | `#F5B301` | SOLO sello diagonal `APARTADO` |

**Logo:** trazado en `src/components/brand/logoPath.ts` a partir del original, componente `GoLogo` (`flat` / `chrome`). Monograma "GO" dentro de una estrella afilada de 4 puntas, más ancha que alta, estilo cromado. Un único componente SVG vectorial, reutilizado como relieve o textura en 3D. Referencia: historia destacada "Citas" de Instagram.

**Referencia fotográfica:** noche, flash directo, negros profundos, concreto y grafiti.

## 5. Datos del negocio

**WhatsApp** (México, `https://wa.me/52XXXXXXXXXX`):
- MANUEL: `9831040409`
- WIL: `9831913905`

**Barbería:**
- Corte de cabello: **$200 MXN** (solo se muestra en `¿Qué te hacemos?`, ver §2)
- Lo demás (combo Corte + Barba, Barba, Ceja, perfumes, productos capilares) es **INVENTADO** y lleva `demo: true` en `src/data/business.ts`.
- La interfaz debe rotular cada dato `demo` como muestra. Se puede publicar como muestra (§2); Google no la muestra mientras quede algún `demo: true`.
- Perfumes y productos llevan botón para pedir o apartar por WhatsApp.

**Dirección:** Av. San Salvador esq. Sicilia, Col. Italia, 77035 Chetumal, Q. Roo

## 6. Catálogo: hechos verificados del PDF (25-dic-2026)

Fuente: `Catalogo_Game_Over_ropa_VENTA ACTUALIZADO.pdf` (53 páginas; portada = 1, kit de sellos = 53).
Está en la raíz del proyecto, excluido de Git (`*.pdf` en `.gitignore`).

| Categoría | Prefijo | Piezas | Vendidas | Precio MXN |
|---|---|---|---|---|
| Camisas | `CAM` | 49 | 6 | 400–950 |
| Camisas deportivas | `CDP` | 8 | 1 | 350–500 |
| Hoodies | `HOD` | 17 | 5 | 600–2,000 |
| Pantalones | `PAN` | 12 | 0 | 800–2,000 |
| Shorts | `SHO` | 6 | 0 | 800–950 |
| Pans & Shorts | `PSD` | 8 | 2 | 450–900 |
| **Total** | | **100** | **14** | **86 disponibles, 98 unidades** |

Trampas para `extract_catalog.py`:

- **El texto no basta para saber si algo se vendió.** `CAM-001`, `CAM-003`, `CAM-035` y `HOD-008` tienen sello VENDIDO con la casilla `☐` vacía. Regla: vendido = casilla `☒` **o** sello encima.
- Vendidas (14): `CAM-001 003 004 013 014 035`, `CDP-008`, `HOD-003 005 007 008 013`, `PSD-002 006`. Ninguna pieza tiene sello APARTADO.
- Los sellos son objetos de imagen separados (966×588 y 748×455 px): las fotos se extraen limpias, sin sello.
- `CAM-043` no existe. El código (`CAM-044`) es el identificador, no el número visible (`#43`).
- **41 piezas tienen una sola foto**, incluidos todos los `PAN` y `PSD`. `backImage` puede ser `null`; nunca simular una espalda.
- `CAM-050`: su foto de espalda es la de `CAM-009` (error del PDF) y la de frente parece ser la espalda. Falta la foto correcta.
- Varias tallas del mismo modelo comparten foto (p. ej. `PAN-001` a `003`): es normal.
- **Resolución nativa: casi todas 487×649 px** (algunas 360×480). No ampliar a 800–900 px: agrega peso sin detalle. Usar la nativa u originales de la cámara.
- Ignorar las imágenes de 1700×2200 (fondo) y 1500×190 (encabezado).
- Tallas: S–XXL, 30–36, `UNITALLA` y `CONSULTAR`. Stock: `QUEDAN N`; si falta, 1.
- Varias fotos recortan la prenda por abajo (sobre todo pantalones): disimular el corte en el rack.

Esquema: `id, code, category, name, size, price, stock, status (disponible | vendido | apartado), frontImage, backImage | null`.
Cada imagen: `{ src, width, height, cropped }`; `cropped` = la foto corta la prenda por abajo.

**Tres archivos de datos, un solo punto de lectura:**
- `drops.json`: lo que dice el PDF. Lo genera el script; no editar a mano.
- `drops.overrides.json`: correcciones por código. Sobreviven a una nueva extracción.
- `drops.extra.json`: prendas creadas en el panel.
- La web lee SIEMPRE de `src/data/drops.ts` (`DROPS`, `LIVES`), que combina los tres y omite ocultas o sin foto de frente.

## 7. Arquitectura

**Stack:** React + Vite + Tailwind CSS · three, @react-three/fiber, @react-three/drei · framer-motion · lucide-react · Vercel.

```
public/drops/         prendas en WebP
panel/                panel local del catálogo (no se publica)
trailer/              estudio del tráiler vertical (no se publica)
scripts/              extracción, recorte, validación y enlaces cortos
src/
  components/brand/   logo GO, sellos, preloader
  components/hud/     HUD Dock
  components/three/   escena, materiales, luces
  components/drops/   rack, prenda, visor
  components/barber/  carteles, silla, repisas y rótulo MUESTRA
  components/order/   ticket del pedido
  views/              Studio, Barber, Drops, Saved
  data/               drops.json, services, barbers
  lib/                whatsapp, storage
  hooks/
```

**Navegación:** HUD Dock flotante inferior con 4 vistas (`STUDIO`, `BARBER`, `DROPS`, `SAVED`), para uso con el pulgar. **Prohibido el menú de hamburguesa.**

## 8. Reglas técnicas

**WebView de Instagram (95% del tráfico) — CRÍTICO**
- `100dvh`, nunca `100vh`, para lo que llena la pantalla. **Dentro de una página que se desliza, `svh`**, y nada de `@media (max-height)`: en iPhone la barra del navegador se esconde al bajar, y los carteles crecían 75 px y empujaban todo. Dock con `pb-[calc(0.75rem+env(safe-area-inset-bottom))]` y `viewport-fit=cover`.
- `localStorage` puede fallar o no compartirse con el navegador normal: envolver en `try/catch`.
- Audio solo tras un toque y apagado por defecto. No depender de vibración ni giroscopio.
- Los enlaces `wa.me` deben ser `<a>` reales, no `window.open` diferido.

**3D**
- Meta: 60 FPS en móvil. `dpr={[1, 2]}` como máximo, bajando si caen los FPS.
- Calidad de estudio: bordes biselados (`RoundedBox`), PBR calibrado y reflejos. Prohibido `BoxGeometry` sin biselar.
- `<Environment>` con `Lightformer` propios; no usar `preset`, que descarga HDR de un servidor externo.
- Geometría procedural o `.glb` con Draco < 2 MB. `Suspense` con fallback elegante.
- Cargar three.js en diferido. Solo dos escenas: el `<Canvas>` de la portada y la silla de `BARBER`; cada una en pausa cuando no se ve o no se mueve. Liberar geometrías, materiales y texturas al desmontar.
- Si WebGL falla, los CTAs deben seguir funcionando: van en HTML, no dentro del canvas.

**General**
- Laptop de desarrollo: Windows, 8 GB de RAM. Modelo de recorte `isnet-general-use`; `birefnet-general` consume mucha más memoria. Procesar imágenes de una en una.
- Respetar `prefers-reduced-motion`. Áreas táctiles ≥ 44 px. Imágenes con `loading="lazy"` y dimensiones fijas.

**Implementado en la Fase 1**
- `npm run dev` (puerto 5173, visible en la red Wi-Fi para probar en el celular) y `npm run build` (revisa tipos y compila).
- Tailwind v4: los tokens viven en `@theme` dentro de `src/index.css`; no hay `tailwind.config`.
- `useView`: la vista vive en el hash (`#drops`), así "atrás" en Android navega. `?item=` y `/p/` se convierten en `#drops/…` al cargar.
- `useSwipeViews`: el gesto entre secciones. Usa eventos táctiles porque el navegador cancela los de puntero al desplazar un tubo. No actúa en `dialog`, `nav`, `input`, ni a 24 px de las orillas (gesto "atrás" del teléfono). Una zona nueva con gesto propio lleva `data-own-gesture`; las listas que se deslizan de lado se detectan solas. Probado con toques simulados: **falta un teléfono real**.
- `ShutterFlash`: máximo un destello cada 900 ms y ninguno con `prefers-reduced-motion`.
- Cuidado: `useEffect(() => window.scrollTo(...))` rompe la app en Chrome reciente (devuelve una promesa). Usar llaves.

**Implementado en la Fase 2**
- Entorno: `python -m venv .venv` y `.venv/Scripts/python -m pip install -r scripts/requirements.txt`. El modelo (170 MB) se descarga solo en `~/.rembg`.
- `.venv/Scripts/python scripts/extract_catalog.py`: todo. `--solo-datos`: sin imágenes. `--solo CAM-017`: probar un recorte.
- **No se importa `rembg`:** tardaba minutos en arrancar. `scripts/cutout.py` usa su mismo modelo con `onnxruntime`. La primera extracción tardó 26 min; las siguientes reutilizan `scripts/.cache`.
- `scripts/cutout_fixes.json`: fotos que necesitan otro método (`margen`, `luz`, `oscuro`) o contorno manual. Falla típica: el modelo solo ve el estampado.
- Limpieza del maniquí, en ese mismo archivo y con coordenadas de 0 a 1 sobre la foto completa. `neck`: línea de izquierda a derecha; borra lo de arriba y no toca lo de abajo. Fuera de sus extremos sigue recta, así que deben quedar en los puntos más altos de la prenda. `clips`: círculos, contornos y alambres que se devuelven encima; `center` centra la foto en el ganchito para que ahí caiga el gancho de la web.
- `FIXES` solo se aplica a fotos del PDF, no a las propias. Fotos con la misma imagen (tallas distintas) llevan el mismo trazo repetido.
- Herramientas de trazado, copias limpias y hojas de antes y después: `scripts/.cache/maniqui/` (fuera de Git).
- Revisar recortes sobre fondo **verde**: sobre negro no se nota si falta tela.
- **Panel:** `npm run dev` y abrir `http://localhost:5173/panel/`. `panel/server.ts` guarda los JSON y ejecuta `scripts/cut_worker.py`. Solo acepta peticiones de esta computadora; no exponerlo a internet.
- Las fotos subidas llevan un hash en el nombre para que ningún celular muestre la versión vieja. Los originales quedan en `fotos-originales/` (fuera de Git).
- Cuello en el panel: `NeckEditor.tsx` dibuja la vista previa en el navegador y `neck.ts` suaviza la curva (la comparten navegador y servidor). `scripts/panel_fixes.json` guarda las ayudas de cada foto recortada en el panel y de qué original salió; sí va a Git. Siempre se recorta desde ese original, no desde una copia.
- El primer recorte tras encender el servidor tarda hasta un minuto, por cargar el modelo; los siguientes, de 1 a 2 s.
- **Cuidado:** nada que use `vite.config.ts` debe hacer `import` de los JSON de `src/data`: cada guardado del panel reiniciaba el servidor, apagaba el recorte y podía cortar otra petición. Leerlos con `readFile` al compilar.
- `npm run build` ejecuta antes `check:drops`, que detiene el build si hay datos inválidos o fotos faltantes.
- Vite no recarga al cambiar los datos (para no interrumpir el panel): refrescar la web para ver los cambios.

**Implementado en la Fase 3**
- `StudioView` es la portada completa en HTML. La escena se carga en diferido encima (278 kB gzip); sin WebGL queda el logo y se agenda igual.
- `src/components/hero/framing.ts` calcula el encuadre a partir del espacio libre entre la barra y los botones. Lo usan la cámara **y** las zonas táctiles: mover algo ahí mueve ambos. Las medidas del espejo, fotos y rack están en ese archivo.
- `rig.t` es la línea de tiempo del viaje (0 = espejo, `TRAVEL` = estudio). Todo se calcula desde ahí; volver es la misma animación al revés.
- Concreto y luz se **hornean** una vez en texturas (`glsl.ts` + `useBaked`): casi no hay costo por cuadro. No agregar luces en tiempo real.
- El canvas tiene `pointer-events: none`. Lo táctil son botones HTML con `touch-pan-y`.
- Estar dentro del espejo es una entrada del historial (`useMirrorRoom`): "atrás" en Android regresa al espejo. Lleva la marca de la carga actual (`VISIT`): el historial sobrevive a una recarga y "atrás" caía directo dentro del estudio.
- Si el teléfono retira WebGL (p. ej. al ir a WhatsApp), la escena se recrea hasta 2 veces y luego queda el respaldo.
- `AutoQuality` baja resolución y luego efectos por debajo de 50 FPS. Si bajar no ayuda, restaura la calidad.
- Las prendas del cristal y del rack salen de `DROPS`: 7 camisas, deportivas o hoodies disponibles, sin recorte y de 560 px o más. Cambian en cada visita. El cristal cuenta 3, 2, 1 y revela una durante 3.4 s, en orden de catálogo; se repite cada 6.1 s (`BEAT` y `SHOW` en `Mirror.tsx`).
- El contraste se ajusta en `grade()` y el concreto en `concrete()` y `seams()`, en `glsl.ts`. Referencia del usuario: concreto aparente liso, juntas finas y huecos de cimbra en cuadrícula pareja.
- Película: el guion con todos los tiempos está en `src/components/hero/film.ts`; lo comparten luz, spray, cámara (`FilmPath.ts`) y sonido (`filmSound.ts`). Corre una vez por carga, solo en la portada, no con movimiento reducido ni sin WebGL. `App` guarda el estado (`gate`, `playing`, `done`); si ya tocaron y la escena no arranca en 30 s con la página a la vista, se entra directo. La pantalla de carga espera a la escena hasta 7 s: armarla congela la página varios segundos la primera vez, y antes eso agotaba el límite y se saltaba la película.
- Grafitis: `graffiti.ts` (spray, letras, firmas) y `flash.ts` (tatuajes), dibujos propios trazados por código. La fuente Sedgwick Ave Display (OFL, autohospedada) es el token `font-tag`; no usarla en números: el 8 parece `$`. Dos texturas: `ink` (color) y `when` (momento en que se pinta cada píxel). El muro va de y = -2.6 a 3.6 m.
- `BookButton` es el botón de agendar de la portada y del estudio. El título pintado es `.paint` en `index.css` (brisa, luz verde, desgaste y poros; mate, con medidas en `em`: con más poros parece diamantina y con más brisa parece luz). El tamaño de la prenda en el cristal es `garmentHeight()` en `framing.ts`. `mirrorShot.overlap` indica cuánto espejo tapan los botones en pantallas bajas y oscurece solo esa franja.
- Cuidado: la película sigue corriendo (`rig.intro`) después de que entran los botones; si se detiene, el cristal queda en una línea blanca.
- El ancho del espejo sale de `mirrorWidth()` en `framing.ts`; al cambiar de orientación la escena se recrea.
- `scoreFilm()` en `src/lib/filmSound.ts` programa toda la apertura sobre cualquier contexto: con un `OfflineAudioContext` se puede medir sin escucharla (huecos del spray, saturación).
- Metal (`src/lib/metal.ts`): ruido que excita decenas de resonancias irregulares. No sumar tonos puros: siempre suena a campana. Para copiar una grabación, medir su espectro y pasarlo en `shape`. Lleva semilla para sonar idéntico en cada visita y se calcula durante `PRESS START`.
- Sonidos: `src/lib/studioSound.ts`, con el mismo contexto de audio que el obturador.
- Enlaces de WhatsApp: usar `src/lib/whatsapp.ts`.
- La consola muestra `THREE.Clock ... deprecated`: viene de @react-three/fiber, no es nuestro.
- Medido en la laptop (Intel HD 520, 375x700 a 2x): 60 FPS. **Falta probar en un teléfono real y en el navegador de Instagram.**

**Implementado en la Fase 4**
- `src/components/drops/`: `Rail` (un tubo), `Viewer` (visor), `PieceLayer` (lo mantiene mientras la prenda regresa), `Garment` (foto, gancho y sello), `Warehouse` y `Zipper` (ver pulido) y `catalog.ts` (tubos, tallas, precio y stock). `SAVED` usa el mismo `Rail`.
- El desplazamiento es el nativo del teléfono. `Rail` solo calcula el péndulo de cada prenda y su bucle se apaga cuando todo queda quieto. Solo existen en la página las prendas cercanas al centro.
- El visor es un `<dialog>`: atrapa el foco y queda sobre todo. Se abre con `#drops/CAM-017` o `#saved/CAM-017`; "atrás", `Escape` y `VOLVER` hacen lo mismo. Quien entra directo a una pieza tiene la lista detrás en el historial (`useView`, marca `over`).
- Sin foto de espalda la prenda solo se asoma 20° y regresa, con el texto `SIN FOTO DE ESPALDA`. Las capas oscuras entre frente y espalda dan grosor al girar.
- `.fade-cut` disimula las cortadas por abajo. La sombra de arriba (`.fade-top`) se quitó: ya no hay bloque negro que tapar.
- `UNITALLA` pasa cualquier filtro de talla; `CONSULTAR` se oculta al filtrar por letra.
- `localStorage`: `go:saved` (códigos), `go:my-size`, `go:hide-sold`.
- Sonido de ganchos: `src/lib/rackSound.ts`, con el mismo metal de la apertura.
- **Cuidado:** una clase de Tailwind con `calc()` y varios `min()` anidados tumba `vite build` sin mensaje (código `C00000FD`). Si el build se corta en `transforming...`, buscar ahí.
- Medido en la laptop deslizando a 375x700: 59 FPS. **Falta probar en un teléfono real y en el navegador de Instagram.**

**Pulido de la Bodega (después de la Fase 4)**
- `Warehouse.tsx`: muro, postes, tatuajes (`ART`), cajas, piso y easter eggs. `Rail` ya no tiene fondo propio: su luz (`.glow`) y sus tatuajes van con z negativo para quedar detrás de toda la ropa.
- Ganchos en dos partes (`Hook part="front" | "back"`). Orden dentro del desplazamiento: puntas, tubo (`sticky`), prendas. `paint()` aplica el mismo movimiento a las dos capas. En el visor, un tramo de tubo (`patch`) aparece cuando la prenda ya se colgó, y el gancho no gira con ella.
- `Zipper.tsx`: dibujo en canvas con piezas prerenderizadas; el control real es un `input range` invisible de 64 px de alto. El grosor es `SCALE`; si cambia, ajustar también el ancho del cursor en `.zip-input` (`THUMB * SCALE`). `Rail` lo dibuja en cada cuadro desde `paint()`, sin pasar por React.
- Cambio de prenda en el visor: flechas y teclas ← →. `swap()` en `useView` usa `replaceState`, así "atrás" regresa al rack con un toque. El orden sale de `onOrder` (filtros aplicados) y se congela con el visor abierto. El rack se acomoda detrás.
- Filtros: `.smoked`, vidrio sin `backdrop-filter`, que en celular cuesta cuadros.
- `.warehouse` usa `overflow-x: clip`: con `hidden` dejaría de funcionar la barra fija.
- `src/firma/w-mark.ts`: firma reutilizable, un solo archivo sin dependencias. Los colores se cambian con variables CSS.
- Medido en la laptop a 375x700 y 1x: 59 a 60 FPS en el tubo y en la página. **Falta probar en un teléfono real y en el navegador de Instagram.**

**Implementado en la Fase 5**
- `BarberView` + `components/barber/`. El alto de los carteles (`.posters` en `index.css`) se ajusta para que día y botones quepan sobre el Dock, y su ancho se limita según ese alto. Desde 580 px van al lado de los botones. Tiene un alto mínimo: con menos, solo se veían las caras y el usuario lo rechazó. Probar también 375x600 (Instagram), 600x585 y 805x585. La foto de Wil es muy oscura: se aclara en `Poster.tsx`. La trama de impresión disimula que las fotos son chicas. Los envases son dibujos de muestra (`LOOK` en `Products.tsx`).
- Mensajes: todos en `src/lib/whatsapp.ts` (`haircutUrl` portada, `askUrl` cita, `orderUrl` pedido). "Hoy" y "mañana" llevan la fecha escrita. Con más de 10 prendas se omiten los enlaces para no alargar el mensaje.
- Sonido del ticket: `src/lib/printSound.ts`, el mismo de la impresora del tráiler. Un tirón por paso de la animación `print` de `index.css`; si cambia una, ajustar la otra. Solo con el sonido activado.
- `Ticket` es un `<dialog>` que también se abre encima del visor; `useOrder` le da su entrada en el historial: "atrás" cierra primero el ticket.
- `go:saved` mezcla códigos de prenda e `id` de productos (`PRODUCTS` en `business.ts`).
- Entrada de cada sección: `Slide.tsx`, solo desplazamiento y opacidad. **No animar el tamaño** de una vista: obliga a redibujar concreto y pintura en cada cuadro. La portada se queda montada y en pausa (`active`), porque reconstruir su escena congelaba 500 ms; si se llega deslizando, la escena espera 420 ms. `DROPS` entra con el primer tubo y cuelga los demás al terminar.
- Enlace corto: `scripts/share_pages.ts` crea al compilar una página por prenda (`dist/p/CAM-017.html`; `cleanUrls` en `vercel.json` quita el `.html`) con sus `og:` y una imagen JPG con precio, talla y sello. Se hizo con páginas estáticas y no con una función en `api/`: cumple lo mismo, no puede fallar en vivo y se prueba en local. En la Fase 7, cuando el estado cambie sin commits, sí hará falta servidor para que la vista previa no quede atrasada.
- La imagen necesita el dominio completo: lo toma de `SITE_URL` o de `VERCEL_PROJECT_PRODUCTION_URL`. Las imágenes se guardan en `node_modules/.cache/share`; al cambiar su diseño hay que subir `DESIGN`. No poner `feTurbulence` por imagen: tardaba 1.5 s en cada una.
- **Falta probar:** vista previa real en WhatsApp (requiere publicar), teléfono real y navegador de Instagram.

**Silla, servicios y selección (después de la Fase 5)**
- `node scripts/chair/render.mjs` (con Node 22.14, agregar `--experimental-strip-types`) guarda en `src/assets/chair/` la forma ya calculada (`chair.bin`, 201 KB con gzip) y una imagen de respaldo por postura (~20 KB). Correrlo si cambia `scripts/chair/model.js`, o la luz y los materiales de `chairLive.ts`. `pack()` en `export.js` y `unpack()` en `chairLive.ts` van juntos.
- `chairLive.ts` es la escena, sin React: solo dibuja mientras algo se mueve y baja la nitidez si el teléfono no da el ancho. `Chair.tsx` la monta, y `chairPoses.ts` tiene el reclinado de cada combinación.
- Hay una sola silla por visita (`shared`): se prepara 0.7 s después de entrar a `BARBER` y se reutiliza al volver. Es un segundo contexto WebGL además del de la portada, que queda en pausa. No crear más.
- Sin WebGL, o si el teléfono lo retira, queda la imagen de esa postura; se rearma hasta 2 veces.
- `data-own-gesture` la excluye del deslizón entre secciones. `checkShaderErrors` va apagado en producción: congelaba la página.
- `quote()`, `nameServices()` y `COMBO` en `business.ts`; el texto del mensaje en `listServices()`.
- `go:skipped`: guardadas que no entran al pedido. Se anotan las que NO van, para que lo recién guardado entre seleccionado.
- `PRESS START` lleva fondo sólido: con la escena detrás, el espejo se encimaba con los textos.

**Implementado en la Fase 6**
- `scripts/site_head.ts` escribe en el HTML, desde `business.ts`: respaldo, etiquetas `og:`, datos para Google y `noindex`. `SITE_URL` es opcional: si falta, usa el dominio que da Vercel.
- Respaldo `#rescue`: logo, WhatsApp de cada uno y mapa. Aparece a los 9 s si el código no arranca, o de inmediato si falla; `Rescue.tsx` muestra el mismo si la web truena después.
- `share_pages.ts` también crea la imagen de la portada (al rediseñarla, subir el número de `HOME_PICTURE`), `404.html`, `robots.txt` y `sitemap.xml`.
- `RETIRED` en `useView`: código de un enlace cuya prenda ya no existe. `gone` en `useSaved`: guardadas que salieron del catálogo, se avisa una vez.
- La silla suelta su lienzo (~25 MB) fuera de `BARBER` con `sleep()`; `resize()` la recupera. Memoria estimada de gráficos a 2x: portada 125 MB, silla 37 MB, sin crecer al cambiar de sección.
- Guía de catálogo, publicación y pruebas en iPhone: `ADMIN_DROPS.md`.
- Comprobado en la web publicada: `/p/CAM-017` y la portada traen su imagen y dominio, `/p/CAM-999` abre la Bodega con el aviso, `/panel/` no es público y no hay errores en consola.
- PageSpeed móvil (25-dic-2026): rendimiento 46, accesibilidad 100, recomendaciones 100, SEO 66. El SEO baja por el `noindex` de muestra, a propósito. TBT 23.7 s y 41.5 s de hilo principal, pero solo 1.9 s son JavaScript: lo más probable es que PageSpeed dibuje la escena 3D sin tarjeta gráfica (no comprobado). LCP 5.1 s, CLS 0.
- **Falta probar:** iPhone real (carteles al bajar y subir, ir a WhatsApp y volver, compartir, sonidos), navegador de Instagram, vista previa en WhatsApp, movimiento reducido y lector de pantalla.
- Sin reproducir: `SAVED` en negro tras guardar unas 6 prendas. Se sospecha de las recargas del servidor al editar. Si vuelve a pasar, el usuario manda captura.

**Tráiler (`trailer/`, después de la Fase 6)**
- Con `npm run dev`: `http://localhost:5173/trailer`. Vista previa (en la laptop va a unos 10 FPS; el video sale a 60), `GRABAR Y DESCARGAR VIDEO` y tecla `H` para esconder controles. `node trailer/capture/review.mjs video` hace lo mismo sin abrir el navegador y guarda en `trailer/salida/`. Tarda de 4 a 7 min y salen dos MP4 con la misma imagen: `con-cancion` y `solo-efectos`.
- La canción va en `trailer/musica/` (fuera de Git, nunca a la web); sin ella sale solo el de efectos. Son 80 BPM exactos: golpe de 0.75 s y compás de 3 s (`SONG` en `script.ts`). Todo cambio de tiempos debe caer en esa rejilla. El final cae en una pausa de la voz.
- En `score.ts` manda la canción: solo neón, estrella, ganchos y ticket, sin graves (filtro en 260 Hz).
- Al exportar, la escena se dibuja al 150% y se reduce. Las partes aceleradas promedian las fotos vecinas (`blend` en `takes.ts`) para que no brinquen.
- El audio va a 192 kbps: con más, Windows no ofrece AAC y sale en Opus, que un iPhone puede rechazar.
- Son dos pasos. `node trailer/capture/capture.mjs` graba la app real cuadro por cuadro (unos 6 min; hay que repetirlo si cambia la web o el catálogo) y `/trailer` pone esas tomas en el celular. El navegador no puede grabar una página metida en una escena 3D.
- `clock.js` sustituye el reloj de la app: cada foto avanza 1/60 s exacto. `scenes.js` es el dedo. `ENSAYO=15` fotografía uno de cada 15 cuadros, para probar rápido.
- Solo en la grabación se ocultan `SALTAR` y los precios de la barbería.
- Todo el guion (tiempos, poses, textos, luz) está en `script.ts`; lo comparten imagen y sonido. El muro está en z = -2.9: a más de 8.1 de distancia el celular se mete en él.
- `takes/`, `salida/` y `musica/` no van a Git. El MP4 lo arma `mediabunny` (solo desarrollo).
- No editar el proyecto mientras graba o exporta: Vite recarga la página. Una grabación a la vez: con dos quedaron 0.46 GB de RAM.

## 9. Alcance de cada fase

**Fase 1.** Inicializar proyecto y dependencias (incluye `@types/three`). Tokens, fuentes, logo SVG, preloader y Dock. Sugerir 2 mejoras de navegación táctil.

**Fase 2.** `scripts/extract_catalog.py` (`pymupdf`, `Pillow`, modelo `isnet-general-use`), conservando el gancho metálico. WebP en `public/drops/`, `drops.json` y reporte por categoría que debe cuadrar con §6. Recomendaciones para futuras sesiones de fotos.

**Fase 3.** Escena del espejo (§2), control con un dedo y transición de entrada.
- Primer pantallazo sin scroll, en este orden: **AGENDAR CORTE** con botones directos a Manuel y Wil como acción principal; **VER DROP 2026** como acceso secundario, con el badge `● LIVE DROP // GO-2026-VOL.01`, el contador `LIVES` y el lema del drop.
- Espejo: logo GO en relieve, tijeras de barbero grabadas, CRT sutil y brillo neón. Al entrar, lo primero son las tarjetas B&N `PLAYER 01 // MANUEL` y `PLAYER 02 // WIL`, sin barras de estadísticas; el rack queda al fondo.
- Mejoras confirmadas: reflejo en el cromo que sigue al dedo; prendas disponibles que aparecen por instantes en el cristal (desde `DROPS`, sin quitar protagonismo a la barbería); calidad que baja sola si caen los FPS.
- Sugerir 2 mejoras extra al cerrar.

**Fase 4.** Filtros (`TODOS`, `CAMISAS`, `DEPORTIVO`, `HOODIES`, `PANTALONES`, `SHORTS`) + ocultar vendidos. Tubo metálico, péndulo según velocidad del swipe. Visor con giro de 180° (`FRENTE / ESPALDA`), datos, sello y guardar en `localStorage` con contador en el Dock. Sugerir 2 o 3 mejoras.

**Fase 5.** Vista `BARBER`. Modal Manuel/Wil con mensaje prellenado (código, prenda, talla, precio y link `?item=CAM-017`), individual o desde `SAVED`. Vista previa al compartir: WhatsApp no ejecuta JavaScript, así que las etiquetas `og:` deben venir en el HTML del servidor, no solo la imagen. Sugerir 2 mejoras de conversión.

**Fase 6.** Auditoría en el WebView de Instagram, estados vacíos, metadatos, completar `vercel.json` (que un `/p/` de una prenda retirada abra la web y no un 404), `SITE_URL` y `ADMIN_DROPS.md` (precios, vendidos/apartados, nuevo PDF). Mejoras post-lanzamiento.

**Fase 7.** Página privada con cuenta para Manuel y Wil: marcar vendido o apartado desde el celular y que la web cambie sin commits. Reutilizar los componentes de `panel/`. La venta se cierra en WhatsApp, así que siempre la marca una persona.

**Pendiente de recibir del usuario:**
- [x] PDF en la raíz del proyecto
- [ ] Fotos originales de las prendas y espaldas faltantes (se suben desde el panel)
- [ ] Fotos correctas de `CAM-050`
- [x] Foto de Manuel y de Wil: `src/assets/barbers/` (recortes de capturas, ~370 px de ancho)
- [ ] Originales de esas dos fotos, para mayor nitidez
- [ ] Precios reales de los servicios adicionales
- [ ] Lista real de perfumes y productos con precio
- [x] Horario: no tienen, es por citas
