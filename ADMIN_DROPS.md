# Cómo administrar el catálogo y publicar

Guía para Wilberth. Todo se hace desde la laptop; la página de Manuel y Wil para marcar ventas desde el celular llega en la Fase 7.

## 1. Abrir el panel

En la carpeta del proyecto:

```bash
npm run dev
```

Abre `http://localhost:5173/panel/`. Solo funciona en esta laptop y no se publica. Los cambios se guardan solos.

Si dice que el puerto 5173 está ocupado, el servidor ya está encendido: solo abre el panel.

## 2. Precios, vendidos y apartados

Busca la prenda por código (`cam17`), nombre, talla, precio, categoría o estado, en cualquier orden: `negra m`, `hoodie vendido`, `$500`. La tecla `/` te lleva al buscador.

| Quiero… | En el panel |
|---|---|
| Cambiar precio, nombre o talla | Escribe el valor y presiona Enter |
| Marcar vendida | `Vendido`. Sale el sello y ya no se puede pedir |
| Marcar apartada | `Apartado`. Sello ámbar, tampoco se puede pedir |
| Regresarla a la venta | `Disponible`, y revisa cuántas piezas quedan |
| Vender una de varias | `Vendí una`: baja el número de piezas |
| Quitarla de la web | `Visible en la web` → `Oculta en la web`. Su enlace abre la Bodega con un aviso |
| Cambiar o agregar foto | Toca la foto, o arrastra una encima. Se recorta sola |

Después refresca la web local para ver el cambio. **El público no lo ve hasta publicar (§5).**

## 3. Agregar una prenda

`Nueva prenda` → categoría, nombre, precio, talla, piezas y foto de frente. El código se asigna solo. La foto de espalda es opcional: si no hay, la web lo dice.

Revisa el recorte con `Fondo verde`: sobre negro no se nota si falta tela. Si quedó mal, usa `Otro recorte`.

**Si se ve el maniquí o el gancho en el cuello** (camisas, deportivas y hoodies):

1. Toca `Marcar cuello` debajo de la foto. La primera vez tras encender el servidor puede tardar hasta un minuto.
2. Toca el borde del cuello de izquierda a derecha, con 5 a 9 puntos. El primero y el último van en lo más alto de la tela.
3. Revisa `Así va a quedar`, corrige arrastrando los puntos y toca `Guardar cuello`.

`Otro recorte` conserva la marca. **Cuidado:** si cambias la foto, hay que marcar el cuello otra vez. En pantalones y shorts todavía no se pueden marcar las pinzas desde el panel: una foto nueva pierde esa limpieza.

## 4. Cargar un PDF nuevo

1. Guarda antes lo que tengas pendiente en Git, para poder regresar.
2. Pon el PDF en la raíz del proyecto con este nombre exacto: `Catalogo_Game_Over_ropa_VENTA ACTUALIZADO.pdf`
3. Si solo cambiaron precios o ventas (segundos):

   ```bash
   .venv/Scripts/python scripts/extract_catalog.py --solo-datos
   ```

   Si hay prendas o fotos nuevas (la primera vez tardó 26 minutos):

   ```bash
   .venv/Scripts/python scripts/extract_catalog.py
   ```

4. Compara el reporte del final con el PDF: piezas y vendidas por categoría.
5. Abre el panel y revisa.

**Lo que cambiaste en el panel gana sobre el PDF.** Si marcaste `CAM-017` en $450 y el PDF nuevo dice $500, seguirá en $450 hasta que lo cambies en el panel. Las correcciones están en `src/data/drops.overrides.json`; no edites `drops.json` a mano.

## 5. Publicar los cambios

```bash
npm run build
```

Si algún dato está mal, se detiene y dice qué prenda es. Si termina bien:

```bash
git add -A
git commit -m "👕 feat: actualizar catálogo"
git push
```

Vercel publica solo después del `push`. WhatsApp puede tardar en actualizar la vista previa de un enlace que ya se había compartido.

## 6. Primera publicación en Vercel

1. Haz `push` de todo a GitHub.
2. Entra a [vercel.com/new](https://vercel.com/new) con tu cuenta de GitHub e importa `gameover-dept`.
3. Revisa que diga: Framework `Vite`, Build Command `npm run build`, Output Directory `dist`. No cambies nada más.
4. En **Project Name** escribe el nombre que quieras en la dirección: `gameover-dept` daría `gameover-dept.vercel.app` si está libre.
5. Presiona **Deploy** y espera.
6. En **Settings → Environment Variables**, confirma que esté activada la casilla para dar acceso a las variables del sistema (*System Environment Variables*). De ahí sale el dominio para las vistas previas. Si la activas, vuelve a publicar en **Deployments → ⋯ → Redeploy**.

Si la vista previa sale sin imagen, agrega ahí mismo `SITE_URL` con la dirección completa, por ejemplo `https://gameover-dept.vercel.app`, y vuelve a publicar.

**Antes de anunciarla:** los [términos de Vercel](https://vercel.com/legal/terms) limitan el plan gratuito a uso personal o no comercial, y pueden retirar el sitio sin aviso. Para el negocio hace falta el plan Pro u otro proveedor.

### Probar en un iPhone

- [ ] `BARBER`: bajar y subir. Los carteles no deben cambiar de tamaño.
- [ ] Mandarse la portada y una prenda por WhatsApp: deben salir con imagen.
- [ ] Abrir la web desde un mensaje de Instagram: película, silla y Bodega.
- [ ] Tocar a Manuel, ir a WhatsApp y regresar: la web debe seguir funcionando.
- [ ] En una prenda, el botón de compartir de arriba a la derecha.
- [ ] Sonidos con el iPhone fuera de modo silencio.
- [ ] Abrir `/p/CAM-999`: Bodega con el aviso, no una página de error.

## 7. Cuando deje de ser una muestra

La web pide a Google **no mostrarla** mientras exista algún `demo: true` en `src/data/business.ts`: así nadie encuentra precios inventados buscando a la barbería. Los enlaces compartidos funcionan igual.

1. Cambia los precios y productos por los reales y borra cada `demo: true`.
2. Publica. El bloqueo para Google se quita solo.

**Dominio propio (opcional, más adelante):** se compra aparte y se conecta en **Settings → Domains**. Si usaste `SITE_URL`, cámbiala por el dominio nuevo; después vuelve a publicar.
