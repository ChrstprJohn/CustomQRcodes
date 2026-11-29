import { createHmac, randomBytes } from 'node:crypto'

const visitorCookie = 'brandqr_visitor'

export async function redirectQr(request, response, slug, projectUrl, publishableKey, scanSecret, secureCookie = false) {
  const headers = { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' }
  const send = (status, message, extra) => {
    response.writeHead(status, { ...headers, ...extra })
    response.end(request.method === 'HEAD' ? undefined : message)
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') return send(405, 'Method not allowed.', { Allow: 'GET, HEAD' })
  if (typeof slug !== 'string' || !/^[a-f0-9]{16}$/.test(slug)) return send(404, 'QR link not found.')
  if (!projectUrl || !publishableKey) return send(503, 'QR links are temporarily unavailable.')

  const lookup = async (procedure, parameters) => {
    const result = await fetch(new URL('/rest/v1/rpc/' + procedure, projectUrl), {
      method: 'POST',
      headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(parameters),
      signal: AbortSignal.timeout(5000),
    })
    if (!result.ok) throw new Error('QR lookup failed.')
    return result.json()
  }

  let result
  let cookie
  const purpose = `${request.headers?.purpose || ''} ${request.headers?.['sec-purpose'] || ''}`
  if (scanSecret && request.method === 'GET' && !/prefetch|prerender/i.test(purpose)) {
    const previous = request.headers?.cookie?.match(/(?:^|;\s*)brandqr_visitor=([a-f0-9]{32})(?:;|$)/)?.[1]
    const visitor = previous || randomBytes(16).toString('hex')
    const key = createHmac('sha256', scanSecret).update(`${slug}:${visitor}`).digest('hex')
    try {
      result = await lookup('resolve_and_record_qr_scan', { p_slug: slug, p_visitor_key: key, p_secret: scanSecret })
      if (!previous && typeof result === 'string') {
        cookie = `${visitorCookie}=${visitor}; Max-Age=31536000; Path=/r/; HttpOnly; SameSite=Lax${secureCookie ? '; Secure' : ''}`
      }
    } catch {
      // Redirect even when analytics is unavailable.
    }
  }
  try {
    if (result === undefined) result = await lookup('resolve_qr_destination', { p_slug: slug })
  } catch {
    return send(502, 'QR links are temporarily unavailable.')
  }
  if (typeof result !== 'string') return send(404, 'QR link not found.')
  let destination
  try {
    destination = new URL(result)
  } catch {
    return send(404, 'QR link not found.')
  }
  if (!['https:', 'http:'].includes(destination.protocol) || destination.username || destination.password) return send(404, 'QR link not found.')
  return send(302, undefined, { Location: destination.href, ...(cookie && { 'Set-Cookie': cookie }) })
}
