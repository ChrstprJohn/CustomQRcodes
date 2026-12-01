import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { redirectQr } from './server/qr-redirect.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['VITE_', 'QR_SCAN_SECRET'])
  function mount(server) {
    server.middlewares.use((request, response, next) => {
      const match = request.url?.split('?')[0].match(/^\/([rs])\/([^/]*)\/?$/)
      if (!match) return next()
      return redirectQr(request, response, match[2], env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY,
        match[1] === 'r' ? env.QR_SCAN_SECRET : undefined)
    })
  }
  return {
    plugins: [tailwindcss(), { name: 'brandqr-redirects', configureServer: mount, configurePreviewServer: mount }],
    resolve: { dedupe: ['react', 'react-dom', 'gsap', '@gsap/react'] },
  }
})
