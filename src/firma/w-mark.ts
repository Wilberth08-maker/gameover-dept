/**
 * <w-mark>: firma de Wilberth Martínez. Un solo archivo, sin dependencias, para cualquier proyecto.
 *
 * Uso: copiar este archivo, `import './firma/w-mark'` y poner `<w-mark></w-mark>` en el HTML o en React.
 * En reposo son cinco puntos; al tocarlos se unen, forman la W y aparece el crédito con enlace.
 * Se adapta a cada cliente con CSS:
 *   w-mark { --mark-size: 72px; --mark-dot: #0c0c0d; --mark-bar: #38bdf8; --mark-mesh: #0284c7; --mark-node: #14b8a6; }
 */
const URL_PORTFOLIO = 'https://wilberth-martinez.vercel.app/'
const NODES = [[10, 16], [22, 48], [32, 26], [42, 48], [54, 16]]

const TEMPLATE = `
<style>
  :host { display: inline-flex; align-items: center; gap: 6px; font: inherit; }
  button { all: unset; box-sizing: border-box; width: var(--mark-size, 72px); height: var(--mark-size, 72px); cursor: pointer; -webkit-tap-highlight-color: transparent; }
  button:focus-visible, a:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
  svg { display: block; width: 100%; height: 100%; overflow: visible; }
  path { fill: none; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1; stroke-dashoffset: 1; opacity: 0; transition: stroke-dashoffset .75s cubic-bezier(.5,0,.2,1), opacity .15s; }
  .bar { stroke: var(--mark-bar, #38bdf8); stroke-width: 3.4; transition-delay: .3s; }
  .mesh { stroke: var(--mark-mesh, #0284c7); stroke-width: 1.4; transition-delay: .75s; }
  circle { fill: var(--mark-dot, currentColor); stroke: var(--mark-rim, transparent); stroke-width: .8; transition: fill .25s calc(var(--i) * .07s); }
  .on path { opacity: 1; stroke-dashoffset: 0; }
  .on circle { fill: var(--mark-node, #14b8a6); }
  a { color: inherit; font-size: 12px; font-weight: 600; line-height: 1.45; text-decoration: none; padding: 10px 6px; transition: opacity .35s .8s; }
  a span { text-decoration: underline; text-underline-offset: 3px; }
  a[hidden] { display: block; visibility: hidden; opacity: 0; transition: none; }
  @media (prefers-reduced-motion: reduce) { path, circle, a { transition: none; } }
</style>
<button type="button" aria-expanded="false" aria-label="Firma del desarrollador">
  <svg viewBox="0 0 64 64" aria-hidden="true">
    <path class="mesh" pathLength="1" d="M10 16 32 26 54 16M22 48h20"/>
    <path class="bar" pathLength="1" d="M10 16 22 48 32 26 42 48 54 16"/>
    ${NODES.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="3" style="--i:${i}"/>`).join('')}
  </svg>
</button>
<a href="${URL_PORTFOLIO}" target="_blank" rel="noopener" hidden>Diseño y desarrollo<br><span>Wilberth Martínez</span></a>`

class WMark extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return
    const root = this.attachShadow({ mode: 'open' })
    root.innerHTML = TEMPLATE
    const button = root.querySelector('button')!
    button.addEventListener('click', () => {
      const on = button.classList.toggle('on')
      button.setAttribute('aria-expanded', String(on))
      root.querySelector('a')!.hidden = !on
    })
  }
}

if (!customElements.get('w-mark')) {
  customElements.define('w-mark', WMark)
  console.info('%c W %c Diseño y desarrollo: Wilberth Martínez\n    ' + URL_PORTFOLIO, 'background:#131a24;color:#38bdf8;font-weight:900;border-radius:4px;padding:2px 4px', 'font-weight:600')
}

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'w-mark': React.HTMLAttributes<HTMLElement>
    }
  }
}
export {}
