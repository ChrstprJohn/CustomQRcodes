import React, { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { AccountPage, AuthCallback, WebsiteQrPage } from './account'
import { authConfigured, loadAuth } from './auth'
import { Credits } from './artwork-credits'
import { galleryArtwork } from './samples'
import './style.css'
import './artwork-credits.css'

gsap.registerPlugin(useGSAP)

const Studio = lazy(() => import('./studio'))

function getRoute() {
  const [path, query] = (location.hash.startsWith('#/') ? location.hash.slice(1) : location.pathname + location.search).split('?')
  const route = path.replace(/\/$/, '') || '/'
  const params = new URLSearchParams(query)
  return { route, authFailed: route === '/sign-in' && params.has('error') }
}

function App() {
  const [{ route, authFailed }, setNavigation] = useState(getRoute)
  const [user, setUser] = useState(authConfigured ? undefined : null)
  const accountRoute = route === '/sign-in' || route === '/profile'
  const qrSlug = route.match(/^\/profile\/qr\/([a-f0-9]{16})$/)?.[1]
  const accountTitle = user || (route === '/profile' && user === undefined) ? 'Profile' : 'Sign in'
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
  useEffect(() => {
    const navigate = () => setNavigation(getRoute())
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [route])
  useEffect(() => {
    const titles = { '/studio': 'QR art studio', '/credits': 'Artwork credits', '/auth/callback': 'Signing in' }
    document.title = 'BrandQR — ' + (qrSlug ? 'Manage QR' : accountRoute ? accountTitle : titles[route] || 'QR art studio')
  }, [route, accountRoute, accountTitle, qrSlug])
  useEffect(() => {
    if (route === '/studio' && user === null) location.replace('/sign-in?from=studio')
    if (route === '/faq') location.replace('/#faq')
    if (route === '/gallery' || route === '/') {
      location.replace(location.pathname === '/' && !location.hash ? '/studio' : '/')
    }
  }, [route, user])
  if (route === '/studio' && !user) return <p role="status">Opening QR studio...</p>
  if (route === '/auth/callback') return <AuthCallback />
  if (qrSlug) return user ? <WebsiteQrPage key={user.id + qrSlug} slug={qrSlug} />
    : <AccountPage key={route} title="Sign in" user={user} />
  if (accountRoute) return <AccountPage key={route} title={accountTitle} user={user} authFailed={authFailed} />
  if (route === '/studio') return <Suspense fallback={null}><Studio key={user.id} user={user} /></Suspense>
  if (route === '/credits') return <Credits artwork={galleryArtwork} />
  return <p role="status">Opening BrandQR…</p>
}

createRoot(document.getElementById('root')).render(<App />)

