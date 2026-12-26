/**
 * Enlace corto de cada prenda. Al compilar crea `dist/p/CAM-017.html` con sus etiquetas og: y la imagen
 * que se ve al compartirla. WhatsApp no ejecuta JavaScript: por eso van escritas en el HTML.
 * `cleanUrls` en vercel.json permite abrirlo sin `.html`.
 * Se rehacen en cada build, así precio y estado siempre coinciden con el catálogo.
 */
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import opentype from 'opentype.js'
import sharp from 'sharp'
import type { Plugin } from 'vite'
import { mergeDrops, type Drop, type Overrides } from '../src/lib/mergeDrops'
import { GO_PATH } from '../src/components/brand/logoPath'
import { sharePath } from '../src/lib/shareLink'
import { HOME_MARK, HOME_PICTURE, siteUrl } from './site_head'

const ROOT = path.resolve(import.meta.dirname, '..')
const CACHE = path.join(ROOT, 'node_modules', '.cache', 'share')
const FONT = path.join(ROOT, 'node_modules/@fontsource/anton/files/anton-latin-400-normal.woff')
const W = 1200
const H = 630
/** Súbelo al cambiar el diseño de la imagen: descarta las guardadas. */
const DESIGN = 2

const escape = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
const price = (drop: Drop) => `$${drop.price.toLocaleString('es-MX')}`

type Font = ReturnType<typeof opentype.parse>

/** Texto convertido en trazos: se ve igual en Windows y en el servidor, sin instalar fuentes. */
function draw(font: Font, text: string, x: number, y: number, size: number, max: number) {
  const fit = Math.min(size, (size * max) / font.getAdvanceWidth(text, size))
  return font.getPath(text, x, y, fit).toPathData(1)
}

/** El muro es el mismo para todas: concreto, luz verde y tubo. */
const wall = () =>
  sharp(
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>
      <filter id="c" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".006 .011" numOctaves="7" seed="12"/><feColorMatrix values=".55 0 0 0 .02 .55 0 0 0 .02 .55 0 0 0 .02 0 0 0 0 .55"/></filter>
      <radialGradient id="g" cx=".72" cy=".42" r=".55"><stop stop-color="#39ff14" stop-opacity=".2"/><stop offset="1" stop-color="#39ff14" stop-opacity="0"/></radialGradient>
      <linearGradient id="d" x1="0" y1="0" x2="1" y2=".25"><stop stop-color="#09090b" stop-opacity=".9"/><stop offset=".6" stop-color="#09090b" stop-opacity=".5"/><stop offset="1" stop-color="#09090b" stop-opacity=".75"/></linearGradient>
      <linearGradient id="t" x2="0" y2="1"><stop stop-color="#55555b"/><stop offset=".22" stop-color="#f1f1f4"/><stop offset=".45" stop-color="#9b9ba2"/><stop offset=".75" stop-color="#3c3c41"/><stop offset="1" stop-color="#18181b"/></linearGradient>
    </defs>
    <rect width="100%" height="100%" fill="#4a4a4b"/><rect width="100%" height="100%" filter="url(#c)"/>
    <path d="M470 0V${H}M940 0V${H}M0 330H${W}" stroke="#000" stroke-opacity=".55" stroke-width="2"/>
    <rect width="100%" height="100%" fill="url(#d)"/><rect width="100%" height="100%" fill="url(#g)"/>
    <rect y="34" width="100%" height="18" fill="url(#t)"/>
  </svg>`),
  )
    .png()
    .toBuffer()

/** Desgaste del precio. Es lo más lento de dibujar (1.5 s): se calcula una vez y sirve para todas. */
const wear = async () => {
  const image = await sharp(
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="260"><filter id="w" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".03 .04" numOctaves="6" seed="8"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 -11 0 0 0 7.7"/></filter><rect width="640" height="260" filter="url(#w)"/></svg>`),
  )
    .png()
    .toBuffer()
  return `data:image/png;base64,${image.toString('base64')}`
}

async function card(font: Font, back: Buffer, worn: string, drop: Drop) {
  const box = { left: 690, top: 62, width: 450, height: 556 }
  const garment = await sharp(path.join(ROOT, 'public', drop.frontImage!.src)).resize({ ...box, fit: 'contain', position: 'top', background: '#0000' }).png().toBuffer()
  const status = { disponible: '', apartado: 'APARTADO', vendido: 'VENDIDO' }[drop.status]
  const tone = drop.status === 'vendido' ? '#ef4444' : '#f5b301'
  const ink = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>
      <linearGradient id="p" x2="0" y2="1"><stop stop-color="#c6d8bd"/><stop offset=".4" stop-color="#dedbd1"/><stop offset="1" stop-color="#b4b0a5"/></linearGradient>
      <mask id="m"><image x="40" y="150" width="640" height="260" href="${worn}"/></mask>
    </defs>
    <path d="M915 62V20C915 4 940 4 940 20C940 30 930 32 922 44" fill="none" stroke="#dedee3" stroke-width="5" stroke-linecap="round"/>
    <path d="${draw(font, 'GAME OVER DEPT.', 64, 142, 40, 560)}" fill="#a1a1aa"/>
    <g mask="url(#m)"><path d="${draw(font, price(drop), 58, 372, 215, 590)}" fill="url(#p)"/></g>
    <path d="${draw(font, drop.name.toUpperCase(), 64, 470, 62, 580)}" fill="#f4f4f5"/>
    <path d="${draw(font, `TALLA ${drop.size}`, 64, 550, 52, 580)}" fill="#39ff14"/>
    ${status && `<g transform="translate(915 330) rotate(-16)"><rect x="-215" y="-72" width="430" height="144" rx="12" fill="#09090b" fill-opacity=".75" stroke="${tone}" stroke-width="10"/><path d="${draw(font, status, -font.getAdvanceWidth(status, 108) / 2, 44, 108, 420)}" fill="${tone}"/></g>`}
  </svg>`)
  return sharp(back)
    .composite([{ input: garment, left: box.left, top: box.top }, { input: ink }])
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer()
}

/** Vista previa de la portada: la barbería, sin precios. */
async function homeCard(font: Font, back: Buffer, worn: string) {
  const ink = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>
      <linearGradient id="p" x2="0" y2="1"><stop stop-color="#c6d8bd"/><stop offset=".4" stop-color="#dedbd1"/><stop offset="1" stop-color="#b4b0a5"/></linearGradient>
      <linearGradient id="k" gradientUnits="userSpaceOnUse" x1="0" y1="11" x2="0" y2="280"><stop stop-color="#fff"/><stop offset=".34" stop-color="#d9dade"/><stop offset=".47" stop-color="#8b8c94"/><stop offset=".52" stop-color="#3f4047"/><stop offset=".56" stop-color="#f4f4f5"/><stop offset=".72" stop-color="#b4b5bc"/><stop offset="1" stop-color="#6d6e76"/></linearGradient>
      <mask id="m"><image x="40" y="180" width="700" height="290" preserveAspectRatio="none" href="${worn}"/></mask>
    </defs>
    <path d="${draw(font, 'GAME OVER DEPT.', 64, 150, 48, 560)}" fill="#f4f4f5"/>
    <g mask="url(#m)"><path d="${draw(font, 'AGENDAR', 58, 312, 140, 620)}" fill="url(#p)"/><path d="${draw(font, 'CORTE', 58, 456, 140, 620)}" fill="url(#p)"/></g>
    <path d="${draw(font, 'BARBERÍA EN CHETUMAL', 64, 550, 50, 580)}" fill="#39ff14"/>
    <g transform="translate(640 166) scale(1.18)"><path d="${GO_PATH}" fill="url(#k)" fill-rule="evenodd"/></g>
  </svg>`)
  return sharp(back).composite([{ input: ink }]).jpeg({ quality: 84, mozjpeg: true }).toBuffer()
}

/** Se leen al compilar y no con `import`: así Vite no reinicia el servidor cada vez que el panel guarda. */
const data = async <T>(file: string): Promise<T> => JSON.parse(await readFile(path.join(ROOT, 'src', 'data', file), 'utf8'))

export function sharePages(): Plugin {
  let out = ''
  return {
    name: 'share-pages',
    apply: 'build',
    configResolved(config) {
      out = path.resolve(config.root, config.build.outDir)
    },
    async closeBundle() {
      const drops = mergeDrops(await data<Drop[]>('drops.json'), await data<Drop[]>('drops.extra.json'), await data<Overrides>('drops.overrides.json')).filter((drop) => !drop.hidden && drop.frontImage)
      const html = await readFile(path.join(out, 'index.html'), 'utf8')
      const file = await readFile(FONT)
      const font = opentype.parse(new Uint8Array(file).buffer)
      const site = siteUrl()
      if (!site) this.warn('Sin SITE_URL: la vista previa de WhatsApp no mostrará la imagen hasta publicar con el dominio.')
      await mkdir(CACHE, { recursive: true })
      await mkdir(path.join(out, 'share'), { recursive: true })
      await mkdir(path.join(out, 'p'), { recursive: true })
      let art: [Buffer, string] | undefined
      const home = path.join(CACHE, HOME_PICTURE)
      if (!existsSync(home)) {
        art ??= [await wall(), await wear()]
        await writeFile(home, await homeCard(font, ...art))
      }
      await writeFile(path.join(out, 'share', HOME_PICTURE), await readFile(home))
      // Vercel lo usa para cualquier dirección que no existe: abre la web en vez de su página de error
      await writeFile(path.join(out, '404.html'), html)
      await writeFile(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n${site ? `Sitemap: ${site}/sitemap.xml\n` : ''}`)
      if (site) {
        const pages = ['/', ...drops.filter((drop) => drop.status === 'disponible').map((drop) => sharePath(drop.code))]
        await writeFile(
          path.join(out, 'sitemap.xml'),
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((page) => `  <url><loc>${site}${page}</loc></url>`).join('\n')}\n</urlset>\n`,
        )
      }

      // De una en una: la laptop tiene poca memoria
      for (const drop of drops) {
        const look = JSON.stringify([DESIGN, drop.code, drop.name, drop.size, drop.price, drop.status, drop.frontImage!.src])
        const picture = `${drop.code}-${createHash('sha256').update(look).digest('hex').slice(0, 8)}.jpg`
        const cached = path.join(CACHE, picture)
        if (!existsSync(cached)) {
          art ??= [await wall(), await wear()]
          await writeFile(cached, await card(font, ...art, drop))
        }
        await writeFile(path.join(out, 'share', picture), await readFile(cached))

        const title = escape(`${drop.name} · Talla ${drop.size} · ${price(drop)}`)
        const state = { disponible: 'Disponible', apartado: 'Apartada', vendido: 'Ya se vendió' }[drop.status]
        const text = `${state} en GAME OVER DEPT., Chetumal.`
        const tags = [
          ['og:type', 'website'],
          ['og:site_name', 'GAME OVER DEPT.'],
          ['og:locale', 'es_MX'],
          ['og:title', title],
          ['og:description', text],
          ['og:url', site + sharePath(drop.code)],
          ['og:image', `${site}/share/${picture}`],
          ['og:image:type', 'image/jpeg'],
          ['og:image:width', W],
          ['og:image:height', H],
          ['og:image:alt', title],
        ].map(([name, value]) => `<meta property="${name}" content="${value}" />`)
        const page = html
          .replace(HOME_MARK, '')
          .replace(/<title>.*?<\/title>/s, () => `<title>${title} — GAME OVER DEPT.</title>`)
          .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${text}" />`)
          .replace('</head>', () => `  ${tags.join('\n    ')}\n    <meta name="twitter:card" content="summary_large_image" />\n${site ? `    <link rel="canonical" href="${site + sharePath(drop.code)}" />\n` : ''}  </head>`)
        await writeFile(path.join(out, 'p', `${drop.code}.html`), page)
      }
      this.info(`${drops.length} enlaces cortos con vista previa`)
    },
  }
}
