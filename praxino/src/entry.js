import { initializeTheme } from '../../src/theme-toggle'
import { pricingPlans } from '../../src/pricing-plans.js'

const path = location.pathname.replace(/\/+$/, '') || '/'
const accountRoute = ['/sign-in', '/profile', '/profile/qr', '/profile/qr/new', '/auth/callback', '/credits'].includes(path) || /^\/profile\/qr\/[a-f0-9]{16}(\/analytics)?$/.test(path)
const legacyFaq = path === '/faq' || /^#\/faq(?:\?|$)/.test(location.hash)
const studioRoute = (path === '/studio' && location.hash !== '#/' && !legacyFaq) || (path === '/' && /^#\/studio(?:\?|$)/.test(location.hash))

if (accountRoute || studioRoute) {
  void import('../../src/main.jsx')
} else {
  initializeTheme()
  const sectionIds = ['top', 'benefits', 'pricing', 'faq', ...pricingPlans.map(plan => plan.id)]
  const pathSection = path.slice(1)
  const section = legacyFaq ? '#faq'
    : sectionIds.includes(location.hash.slice(1)) ? location.hash
    : sectionIds.includes(pathSection) ? '#' + pathSection : ''
  if (section && performance.getEntriesByType('navigation')[0]?.type === 'reload') history.scrollRestoration = 'manual'
  if (path !== '/' || section !== location.hash) {
    history.replaceState(history.state, '', '/' + location.search + section)
  }
  void import('./main.jsx')
}
