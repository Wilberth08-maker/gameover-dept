import type { Plugin } from 'vite'

/** `/trailer` sin la diagonal final abriría la portada. Solo existe con `npm run dev`: el tráiler no se publica. */
export function trailerRoute(): Plugin {
  return {
    name: 'go-trailer',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] !== '/trailer') return next()
        res.writeHead(302, { Location: '/trailer/' }).end()
      })
    },
  }
}
