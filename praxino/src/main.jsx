import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ChevronDown, LogOut, UserRound } from 'lucide-react'
import { authConfigured, loadAuth } from '../../src/auth'
import { Reel } from './reel'
import { Benefits } from './benefits'
import { Faq } from './faq'
import { Pricing, ClosingCta } from './pricing'
import './style.css'

gsap.registerPlugin(useGSAP)

const navLinks = [['Home', '#top'], ['Benefits', '#benefits'], ['Pricing', '#pricing'], ['FAQ', '#faq']]
const isReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function NavigationLinks({ onNavigate }) {
  return navLinks.map(([label, href]) => <a key={href} href={href} onClick={onNavigate}>{label}</a>)
}

function HeaderAccount() {
  const [user, setUser] = useState(authConfigured ? undefined : null)
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState(false)
  const profile = useRef(null)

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
    if (!user) return
    const closeOutside = event => {
      if (profile.current && !profile.current.contains(event.target)) profile.current.open = false
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [user])

  if (user === undefined) return <div className="top-account" />
  if (!user) return <div className="top-account">
    <a className="top-log-in" href="/sign-in">Log in</a>
    <a className="top-sign-up" href="/sign-in"><span className="top-mobile-login">Log in / </span>Sign up</a>
  </div>

  async function logOut() {
    setLoggingOut(true)
    setLogoutError(false)
    try {
      const auth = await loadAuth()
      const { error } = await auth.signOut({ scope: 'local' })
      if (error && (await auth.getSession()).data.session) throw error
      setUser(null)
    } catch {
      setLogoutError(true)
    } finally {
      setLoggingOut(false)
    }
  }

  const { family_name: familyName, full_name: fullName, name, avatar_url: avatarUrl, picture } = user.user_metadata ?? {}
  const displayName = typeof fullName === 'string' ? fullName.trim() : typeof name === 'string' ? name.trim() : ''
  const lastName = (displayName.includes(',') && displayName.split(',')[0].trim())
    || (typeof familyName === 'string' && familyName.trim())
    || displayName.split(/\s+/).at(-1)
    || 'Profile'
  const photo = [avatarUrl, picture].find(url => typeof url === 'string' && url.startsWith('https://'))
  return <div className="top-account">
    <details className="top-profile" ref={profile} onKeyDown={event => {
      if (event.key !== 'Escape' || !profile.current.open) return
      event.stopPropagation()
      profile.current.open = false
      profile.current.querySelector('summary').focus()
    }}>
      <summary aria-label={`Account menu for ${lastName}`}>
        <span className="top-profile-avatar" aria-hidden="true">
          <UserRound size={13} />
          {photo && <img key={photo} src={photo} alt="" referrerPolicy="no-referrer" onError={event => { event.currentTarget.hidden = true }} />}
        </span>
        <span className="top-profile-indicator" aria-hidden="true"><ChevronDown size={10} strokeWidth={2.5} /></span>
      </summary>
      <nav className="top-profile-links" aria-label="Account">
        <div className="top-profile-identity">
          <p title={displayName || lastName}>{displayName || lastName}</p>
          {user.email && <p className="top-profile-email" title={user.email}>{user.email}</p>}
        </div>
        <a href="/profile#my-qr-codes">My QR codes</a>
        <a href="/profile">Account</a>
        <button className="top-profile-logout" type="button" onClick={logOut} disabled={loggingOut}>
          {loggingOut ? 'Logging out…' : 'Log out'} <LogOut size={15} aria-hidden="true" />
        </button>
        {logoutError && <p className="top-profile-error" role="alert">Couldn’t log out. Try again.</p>}
      </nav>
    </details>
  </div>
}

function Header() {
  const [open, setOpen] = useState(false)
  const [overHero, setOverHero] = useState(() => window.scrollY <= 16)
  const [scrollingUp, setScrollingUp] = useState(false)
  const menu = useRef(null)
  const button = useRef(null)
  const menuMotion = useRef(null)

  useGSAP(() => {
    const panel = menu.current
    menuMotion.current = gsap.timeline({
      paused: true,
      onReverseComplete: () => { panel.style.visibility = 'hidden' },
    })
      .fromTo(panel, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: .36, ease: 'power3.out' }, 0)
      .fromTo(panel.querySelectorAll('a'), { opacity: 0, y: 13 }, { opacity: 1, y: 0, stagger: .04, duration: .3, ease: 'power2.out' }, 0)
  })

  useGSAP(() => {
    const panel = menu.current
    const motion = menuMotion.current
    if (isReduced()) {
      motion.progress(open ? 1 : 0).pause()
      panel.style.visibility = open ? 'visible' : 'hidden'
    } else if (open) {
      panel.style.visibility = 'visible'
      motion.play()
    } else if (motion.progress() > 0) {
      motion.reverse()
    } else {
      motion.pause(0)
      panel.style.visibility = 'hidden'
    }
  }, { dependencies: [open] })

  useEffect(() => {
    const mediaQuery = matchMedia('(min-width: 810px)')
    const close = () => setOpen(false)
    mediaQuery.addEventListener('change', close)
    return () => mediaQuery.removeEventListener('change', close)
  }, [])

  useEffect(() => {
    let previousY = Math.max(0, window.scrollY)
    const update = () => {
      const y = Math.max(0, window.scrollY)
      setOverHero(y <= 16)
      if (y <= 16 || Math.abs(y - previousY) >= 6) {
        setScrollingUp(y > 16 && y < previousY)
        previousY = y
      }
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  return <header className="top-bar" data-over-hero={overHero} data-scroll-hidden={scrollingUp && !open} onKeyDown={event => {
    if (!open || event.key !== 'Escape') return
    setOpen(false)
    button.current.focus()
  }}>
    <button className="menu-toggle control" type="button" ref={button} aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? 'Close menu' : 'Menu'} onClick={() => setOpen(value => !value)}>
      <span className="menu-icon" aria-hidden="true"><span /><span /></span>
    </button>
    <a href="#top" className="wordmark" onClick={() => setOpen(false)}>BrandQR</a>
    <nav className="desktop-nav" aria-label="Primary"><NavigationLinks /></nav>
    <HeaderAccount />
    <nav className="mobile-nav" id="mobile-nav" ref={menu} inert={!open} aria-hidden={!open} aria-label="Mobile navigation">
      <NavigationLinks onNavigate={() => setOpen(false)} />
    </nav>
  </header>
}

function Footer() {
  return <footer className="footer">
    <div className="footer-shell">
      <div className="footer-layout">
        <div className="footer-brand">
          <a href="#top" className="wordmark">BrandQR</a>
          <p>Create QR codes with your artwork, update website links, and track scans.</p>
        </div>
        <nav className="footer-links" aria-label="Explore">
          <p>Explore</p>
          <ul>
            {navLinks.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}
          </ul>
        </nav>
        <div className="footer-links">
          <p>Resources</p>
          <ul>
            <li><a href="/credits">Artwork credits</a></li>
            <li>QR design guide <small>Coming soon</small></li>
            <li>Scan analytics guide <small>Coming soon</small></li>
          </ul>
        </div>
        <nav className="footer-links" aria-label="Account">
          <p>Account</p>
          <ul>
            <li><a href="/sign-in">Log in</a></li>
          </ul>
        </nav>
      </div>
      <p className="footer-copyright">© 2026 BrandQR</p>
    </div>
  </footer>
}

function App() {
  useEffect(() => {
    const currentSection = navLinks.find(([, href]) => href === location.hash)
    if (currentSection) document.getElementById(currentSection[1].slice(1))?.scrollIntoView()
  }, [])

  return <>
    <Header />
    <main id="top">
      <Reel />
      <Benefits />
      <Pricing />
      <Faq />
      <ClosingCta />
    </main>
    <Footer />
  </>
}

createRoot(document.getElementById('root')).render(<App />)
