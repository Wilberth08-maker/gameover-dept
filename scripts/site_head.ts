/**
 * Lo que la portada lleva escrito en el HTML, tomado de src/data/business.ts:
 * - respaldo con WhatsApp y mapa por si la web no carga (mala señal, teléfono viejo, un error);
 * - etiquetas para compartir y datos del negocio para Google.
 * El precio del corte NO va aquí. Mientras quede algún `demo: true`, se pide a Google no mostrar la web.
 */
import type { Plugin } from 'vite'
import { GO_PATH, GO_VIEWBOX } from '../src/components/brand/logoPath'
import { ADDRESS, BARBERS, COMBO, MAPS_URL, PRODUCTS, SERVICES } from '../src/data/business'
import { haircutUrl } from '../src/lib/whatsapp'

/** Dirección pública, sin diagonal final. WhatsApp exige que la imagen lleve el dominio completo. */
export function siteUrl() {
  const host = process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL
  return host ? (host.startsWith('http') ? host : `https://${host}`).replace(/\/$/, '') : ''
}

/** Cambia el número al rediseñarla: WhatsApp recuerda la imagen anterior por su nombre. */
export const HOME_PICTURE = 'portada-1.jpg'
export const HOME_MARK = /<!-- portada -->[\s\S]*?<!-- \/portada -->/
export const HAS_DEMO = [...SERVICES, ...PRODUCTS, COMBO].some((offer) => offer.demo)

const escape = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
const TITLE = 'GAME OVER DEPT. — Barbería en Chetumal'
const TEXT = 'Agenda tu corte por WhatsApp con Manuel o Wil.'

function head() {
  const site = siteUrl()
  const picture = `${site}/share/${HOME_PICTURE}`
  const business = {
    '@context': 'https://schema.org',
    '@type': ['HairSalon', 'ClothingStore'],
    name: 'GAME OVER DEPT.',
    description: 'Barbería y tienda de streetwear en Chetumal. Se atiende por cita.',
    ...(site && { url: `${site}/`, image: picture }),
    telephone: BARBERS.map(({ phone }) => `+52${phone}`),
    address: {
      '@type': 'PostalAddress',
      streetAddress: `${ADDRESS.street}, Col. Italia`,
      postalCode: '77035',
      addressLocality: 'Chetumal',
      addressRegion: 'Quintana Roo',
      addressCountry: 'MX',
    },
    hasMap: MAPS_URL,
    sameAs: ['https://www.instagram.com/gameover.dept/'],
  }
  const tags = [
    ['og:type', 'website'],
    ['og:site_name', 'GAME OVER DEPT.'],
    ['og:locale', 'es_MX'],
    ['og:title', TITLE],
    ['og:description', TEXT],
    ...(site ? [['og:url', `${site}/`]] : []),
    ['og:image', picture],
    ['og:image:type', 'image/jpeg'],
    ['og:image:width', '1200'],
    ['og:image:height', '630'],
    ['og:image:alt', TITLE],
  ].map(([name, value]) => `<meta property="${name}" content="${escape(value)}" />`)
  return [
    '<!-- portada -->',
    ...tags,
    '<meta name="twitter:card" content="summary_large_image" />',
    ...(site ? [`<link rel="canonical" href="${site}/" />`] : []),
    `<script type="application/ld+json">${JSON.stringify(business).replace(/</g, '\\u003c')}</script>`,
    '<!-- /portada -->',
    ...(HAS_DEMO ? ['<meta name="robots" content="noindex" />'] : []),
    // Aparece solo a los 9 s, o en cuanto falle el código. React lo quita al arrancar
    `<style>
      #rescue{visibility:hidden;animation:rescue 0s 9s forwards;min-height:100vh;box-sizing:border-box;padding:3rem 1.25rem;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#f4f4f5;font:14px/1.5 ui-monospace,Menlo,monospace}
      .rescue-now #rescue{visibility:visible}
      @keyframes rescue{to{visibility:visible}}
      #rescue svg{width:11rem;fill:#f4f4f5}
      #rescue h1{margin:1.25rem 0 1rem;font:400 2.6rem/1 Anton,Impact,"Arial Narrow",sans-serif;text-transform:uppercase}
      #rescue a{color:inherit}
      #rescue .go{display:block;box-sizing:border-box;width:100%;max-width:20rem;margin-top:.6rem;padding:1rem;border-radius:.75rem;background:#39ff14;color:#09090b;font-weight:700;text-decoration:none}
      #rescue p{max-width:20rem;margin:1.5rem 0 0}
    </style>`,
    // Solo cuentan los fallos antes de arrancar: después manda Rescue.tsx
    `<script>addEventListener('error',function(e){var t=e.target;if(document.getElementById('rescue')&&(t===window||t.tagName==='SCRIPT'))document.documentElement.className+=' rescue-now'},true)</script>`,
  ].join('\n    ')
}

const rescue = () =>
  `<div id="rescue"><svg viewBox="${GO_VIEWBOX}" aria-hidden="true"><path fill-rule="evenodd" d="${GO_PATH}"/></svg><h1>Agendar corte</h1>${BARBERS.map(
    (barber) => `<a class="go" href="${escape(haircutUrl(barber))}">WHATSAPP DE ${barber.name}</a>`,
  ).join('')}<p>Barbería y streetwear<br><a href="${escape(MAPS_URL)}">${ADDRESS.street}, ${ADDRESS.area} ${ADDRESS.city}</a></p></div>`

export function siteHead(): Plugin {
  return {
    name: 'site-head',
    transformIndexHtml: {
      order: 'pre',
      // El panel y la página de la silla no la llevan
      handler: (html, { path }) => (path === '/index.html' ? html.replace('<!-- portada -->', () => head()).replace('<!-- respaldo -->', rescue) : html),
    },
  }
}
