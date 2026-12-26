import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { panelServer } from './panel/server'
import { siteHead } from './scripts/site_head'
import { sharePages } from './scripts/share_pages'

export default defineConfig({
  plugins: [react(), tailwindcss(), panelServer(), siteHead(), sharePages()],
  // host: true permite abrir la web desde el celular en la misma red Wi-Fi
  server: { host: true, port: 5173, strictPort: true, watch: { ignored: ['**/.venv/**', '**/scripts/.cache/**', '**/fotos-originales/**'] } },
})
