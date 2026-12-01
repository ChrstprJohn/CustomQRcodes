import React, { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { ArrowLeft, Plus } from 'lucide-react'
import { AccountPage, AuthCallback, WebsiteQrPage } from './account'
import { authConfigured, loadAuth } from './auth'
import { DisclosurePanel } from './disclosure-panel'
import { Credits, Gallery, ScrambleLabel } from './gallery'
import { Landing } from './landing'
import { galleryArtwork } from './samples'
import './style.css'
import './gallery.css'

gsap.registerPlugin(useGSAP)

const Studio = lazy(() => import('./studio'))

const questions = [
  ['Is BrandQR free?', 'Yes. Sign in with Google to create, verify, and download dynamic website QR codes.'],
  ['Do QR codes expire?', 'The printed code stays the same. A website link works as long as its destination is available.'],
  ['Can I change the destination later?', 'Yes. Open the QR from your profile and save a new destination. The printed QR stays the same.'],
  ['Will my code scan when printed?', 'BrandQR checks the generated image against the destination with a built-in decoder. Scan a printed sample at its final size before printing in bulk.'],
  ['What kind of artwork works best?', 'Try a sharp image with a clear subject. Lower image opacity if the preview needs more contrast.'],
  ['Where do my images go?', 'Artwork used when creating a QR is saved privately in your account.'],
  ['Can I use my QR code for work?', 'Yes. Use it on packaging, signs, or menus with artwork you have permission to use.'],
]

function FaqRow({ question, answer, index }) {
  const [open, setOpen] = useState(false)
  const id = 'faq-answer-' + index
  return <div className="faq-row">
    <h3><button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>{question}<Plus size={19} /></button></h3>
    <DisclosurePanel id={id} open={open}><p>{answer}</p></DisclosurePanel>
  </div>
}

function Faq({ fromStudio }) {
  const backLabel = fromStudio ? 'Back to Studio' : 'Back to gallery'
  return <main className="faq-page shell">
    <header className="credits-header"><a className="back-link" href={fromStudio ? '#/studio' : '#/gallery'} aria-label={backLabel}><ArrowLeft size={13} /> <ScrambleLabel>{backLabel}</ScrambleLabel></a></header>
    <h1>Frequently asked questions</h1>
    <section className="help" aria-label="Answers">{questions.map(([question, answer], index) =>
      <FaqRow key={question} question={question} answer={answer} index={index} />)}</section>
  </main>
}

function getRoute() {
  const [path, query] = (location.hash.startsWith('#/') ? location.hash.slice(1) : location.pathname + location.search).split('?')
  const route = path.replace(/\/$/, '') || '/'
  const params = new URLSearchParams(query)
  const art = params.get('art')
  const galleryItem = route === '/gallery' && art !== null ? galleryArtwork.find(item => String(item.sampleIndex) === art) : null
  return { route, galleryItem, studioFaq: route === '/faq' && params.get('from') === 'studio', authFailed: route === '/sign-in' && params.has('error') }
}

function App() {
  const [{ route, galleryItem, studioFaq, retainedStudio, authFailed }, setNavigation] = useState(getRoute)
  const [initialArt, setInitialArt] = useState(null)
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
    const navigate = () => {
      const next = getRoute()
      setNavigation(current => ({
        ...next,
        retainedStudio: next.studioFaq && (current.route === '/studio' || current.retainedStudio),
      }))
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
    if (route !== '/studio' && !studioFaq) setInitialArt(null)
  }, [route, studioFaq])
  useEffect(() => {
    const titles = { '/gallery': 'Visual QR gallery', '/studio': 'QR art studio', '/credits': 'Artwork credits', '/faq': 'Frequently asked questions', '/auth/callback': 'Signing in' }
    document.title = 'BrandQR — ' + (qrSlug ? 'Manage QR' : accountRoute ? accountTitle : titles[route] || 'Make it worth scanning')
  }, [route, accountRoute, accountTitle, qrSlug])
  useEffect(() => {
    if (route === '/studio' && user === null) {
      if (initialArt) sessionStorage.setItem('brandqr:studio-art', initialArt.code)
      location.replace('/sign-in?from=studio')
    }
  }, [route, user, initialArt])
  useEffect(() => {
    if (route !== '/studio' || !user) return
    const code = sessionStorage.getItem('brandqr:studio-art')
    if (code) {
      sessionStorage.removeItem('brandqr:studio-art')
      setInitialArt(galleryArtwork.find(item => item.code === code) ?? null)
    }
  }, [route, user])
  if (route === '/studio' && !user) return <p role="status">Opening QR studio...</p>
  if (route === '/auth/callback') return <AuthCallback />
  if (qrSlug) return user ? <WebsiteQrPage key={user.id + qrSlug} slug={qrSlug} />
    : <AccountPage key={route} title="Sign in" user={user} />
  if (accountRoute) return <AccountPage key={route} title={accountTitle} user={user} authFailed={authFailed} />
  if (route === '/studio' || route === '/faq') return <>
    {user && (route === '/studio' || retainedStudio) && <Suspense fallback={null}>
      <Studio key={user.id} initialArt={initialArt} hidden={studioFaq} user={user} />
    </Suspense>}
    {route === '/faq' && <Faq fromStudio={studioFaq} />}
  </>
  if (route === '/credits') return <Credits artwork={galleryArtwork} />
  if (route !== '/gallery') return <Landing artwork={galleryArtwork} signedIn={Boolean(user)} />
  return <Gallery artwork={galleryArtwork} signedIn={Boolean(user)} initialItem={galleryItem} key={galleryItem?.sampleIndex} onUse={item => {
    setInitialArt(item)
    location.hash = '/studio'
  }} />
}

createRoot(document.getElementById('root')).render(<App />)

