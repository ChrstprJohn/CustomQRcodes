import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, normalizePath } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const workspace = fileURLToPath(new URL('../', import.meta.url))
const brandQrPublic = join(workspace, 'public')
const sharedAsset = /^\/(?:google-sign-in\.png|gallery-qr\/\d+\.webp)$/

const brandQrAssets = {
  name: 'brandqr-public-assets',
  configureServer(server) {
    server.middlewares.use((request, _response, next) => {
      const [path] = request.url.split('?')
      if (sharedAsset.test(path)) {
        request.url = '/@fs/' + normalizePath(join(brandQrPublic, path.slice(1))) + request.url.slice(path.length)
      }
      next()
    })
  },
  async generateBundle() {
    const gallery = await readdir(join(brandQrPublic, 'gallery-qr'))
    const assets = ['google-sign-in.png', ...gallery.map(name => 'gallery-qr/' + name)]
    for (const fileName of assets.filter(name => sharedAsset.test('/' + name))) {
      this.emitFile({ type: 'asset', fileName, source: await readFile(join(brandQrPublic, fileName)) })
    }
  },
}

export default defineConfig({
  plugins: [tailwindcss(), brandQrAssets],
  envDir: workspace,
  resolve: { dedupe: ['react', 'react-dom', 'gsap', '@gsap/react'] },
  server: { fs: { allow: [workspace] } },
})
