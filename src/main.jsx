import React, { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { AccountPage, AuthCallback, StudioLoading, WebsiteQrPage } from './account'
import { authConfigured, loadAuth } from './auth'
import { Credits } from './artwork-credits'
import { galleryArtwork } from './samples'
import { initializeTheme } from './theme-toggle'
import './style.css'
import './artwork-credits.css'

gsap.registerPlugin(useGSAP)

const Studio = lazy(() => import('./studio'))
const appRoot = document.getElementById('root')
const qrDetailRoute = /^\/profile\/qr\/([a-f0-9]{16})(\/analytics)?$/
const isAccountView = route => ['/profile', '/profile/qr', '/profile/qr/new'].includes(route) || qrDetailRoute.test(route)
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const accountContent = () => appRoot.querySelector('.account-layout > :not(.account-sidebar)')

function getRoute() {
  const [path, query] = (location.hash.startsWith('#/') ? location.hash.slice(1) : location.pathname + location.search).split('?')
  const normalized = path.replace(/\/$/, '') || '/'
  const route = normalized === '/studio' ? '/profile/qr/new'
    : normalized === '/profile' && location.hash === '#my-qr-codes' ? '/profile/qr' : normalized
  const params = new URLSearchParams(query)
  return { route, authFailed: route === '/sign-in' && params.has('error') }
}

function App() {
  const [{ route, authFailed, direction }, setNavigation] = useState(getRoute)
  const [user, setUser] = useState(authConfigured ? undefined : null)
  const qrList = route === '/profile/qr'
  const qrCreate = route === '/profile/qr/new'
  const accountRoute = route === '/sign-in' || route === '/profile' || qrList || qrCreate
  const [, qrSlug, analyticsView] = route.match(qrDetailRoute) ?? []
  const pageTitle = qrCreate ? 'Create QR code' : qrList ? 'My QR codes' : 'Profile'
  const accountTitle = user || (route !== '/sign-in' && user === undefined) ? pageTitle : 'Sign in'
  useEffect(() => {
    if (!authConfigured) return
    let active = true
    let subscription
    loadAuth().then(auth => {
      if (active) subscription = auth.onAuthStateChange((_, session) => setUser(session?.user ?? null)).data.subscription
    }).catch(() => { if (active) setUser(null) })
    return () => {
      active = false
      subscription?.unsubscribe()
    }
  }, [])
  useGSAP((_, contextSafe) => {
    let exit
    const navigate = () => {
      const next = getRoute()
      if (next.route === route && next.authFailed === authFailed) return
      exit?.kill()
      const isAccountTransition = user && isAccountView(route) && isAccountView(next.route)
      setNavigation({
        ...next,
        direction: isAccountTransition ? (next.route === '/profile/qr' || next.route === '/profile' ? -1 : 1) : 0,
      })
    }
    const followAccountLink = contextSafe(event => {
      if (!user || !isAccountView(route) || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = event.target.closest?.('a[href]')
      if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return
      const target = new URL(link.href)
      if (target.origin !== location.origin || target.pathname === route || target.search || target.hash || !isAccountView(target.pathname)) return
      const panel = accountContent()
      if (!panel) return
      event.preventDefault()
      const visit = () => {
        history.pushState(null, '', target.href)
        navigate()
      }
      exit?.kill()
      if (reducedMotion()) visit()
      else exit = gsap.to(panel, { opacity: .45, duration: .1, ease: 'power2.in', onComplete: visit })
    })
    appRoot.addEventListener('click', followAccountLink)
    window.addEventListener('popstate', navigate)
    window.addEventListener('hashchange', navigate)
    return () => {
      appRoot.removeEventListener('click', followAccountLink)
      window.removeEventListener('popstate', navigate)
      window.removeEventListener('hashchange', navigate)
    }
  }, { scope: appRoot, dependencies: [route, authFailed, user], revertOnUpdate: true })
  useGSAP(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    const panel = direction && accountContent()
    if (!panel) return
    const heading = panel.querySelector('h1')
    if (heading) {
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
    }
    if (reducedMotion()) return
    gsap.fromTo(panel, { opacity: .45 }, { opacity: 1, duration: .28, ease: 'power2.out', clearProps: 'opacity' })
    const title = panel.querySelector('.account-detail-actions, .account-heading h1, .account-profile-identity h2')
    if (title) gsap.fromTo(title, { x: direction * 14 }, { x: 0, duration: .3, ease: 'power3.out', clearProps: 'transform' })
  }, { scope: appRoot, dependencies: [route, direction], revertOnUpdate: true })
  useEffect(() => {
    if (qrList && location.hash === '#my-qr-codes') {
      history.replaceState(history.state, '', '/profile/qr' + location.search)
    }
    if (qrCreate && (location.pathname.replace(/\/$/, '') === '/studio' || /^#\/studio(?:\?|$)/.test(location.hash))) {
      history.replaceState(history.state, '', '/profile/qr/new' + location.search)
    }
  }, [route, qrList, qrCreate])
  useEffect(() => {
    const titles = { '/credits': 'Artwork credits', '/auth/callback': 'Signing in' }
    document.title = 'BrandQR — ' + (qrSlug ? (analyticsView ? 'QR analytics' : 'Manage QR') : accountRoute ? accountTitle : titles[route] || 'QR art studio')
  }, [route, accountRoute, accountTitle, qrSlug, analyticsView])
  useEffect(() => {
    if (route === '/faq') location.replace('/#faq')
    if (route === '/gallery' || route === '/') {
      location.replace(location.pathname === '/' && !location.hash ? '/profile/qr/new' : '/')
    }
  }, [route, user])
  if (route === '/auth/callback') return <AuthCallback />
  if (qrSlug) return user !== null ? <WebsiteQrPage key={(user?.id ?? 'pending') + route} slug={qrSlug} analytics={Boolean(analyticsView)} waitingForSession={user === undefined} />
    : <AccountPage key={route} title="Sign in" user={user} />
  if (accountRoute) return <AccountPage key={route} title={accountTitle} user={user} authFailed={authFailed} qrList={qrList} qrCreate={qrCreate}>
    {qrCreate && user !== null && (user ? <Suspense fallback={<StudioLoading />}><Studio key={user.id} user={user} embedded /></Suspense> : <StudioLoading />)}
  </AccountPage>
  if (route === '/credits') return <Credits artwork={galleryArtwork} />
  return <p role="status">Opening BrandQR…</p>
}

initializeTheme()
createRoot(appRoot).render(<App />)

