const path = location.pathname.replace(/\/+$/, '') || '/'
const accountRoute = ['/sign-in', '/profile', '/auth/callback', '/credits'].includes(path) || /^\/profile\/qr\/[a-f0-9]{16}$/.test(path)
const legacyFaq = path === '/faq' || /^#\/faq(?:\?|$)/.test(location.hash)
const studioRoute = (path === '/studio' && location.hash !== '#/' && !legacyFaq) || (path === '/' && location.hash === '#/studio')

if (accountRoute || studioRoute) {
  if (studioRoute && path === '/') history.replaceState(history.state, '', '/studio')
  void import('../../src/main.jsx')
} else {
  const section = legacyFaq ? '#faq' : ['#top', '#benefits', '#pricing', '#faq'].includes(location.hash) ? location.hash : ''
  if (path !== '/' || section !== location.hash) {
    history.replaceState(history.state, '', '/' + location.search + section)
  }
  void import('./main.jsx')
}
