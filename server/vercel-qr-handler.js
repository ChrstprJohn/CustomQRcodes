import { redirectQr } from './qr-redirect.js'

export function createQrRedirectHandler(countScans) {
  return (request, response) => {
    const url = new URL(request.url, 'http://localhost')
    const slug = url.pathname.match(/^\/[rs]\/([^/]+)\/?$/)?.[1] ?? url.searchParams.get('slug') ?? request.query?.slug
    const { VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, QR_SCAN_SECRET } = process.env
    return redirectQr(request, response, slug, VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY,
      countScans ? QR_SCAN_SECRET : undefined, true)
  }
}
