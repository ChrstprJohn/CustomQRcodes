import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ChevronDown, House, LogOut, QrCode, UserRound } from 'lucide-react'
import { authConfigured, loadAuth } from './auth'
import { ThemeToggle } from './theme-toggle'
import './site-header.css'

gsap.registerPlugin(useGSAP)

export const navLinks = [['Home', '#top'], ['Benefits', '#benefits'], ['Pricing', '#pricing'], ['FAQ', '#faq']]
const isReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function NavigationLinks({ activeSection, onNavigate, linkToHome }) {
  return navLinks.map(([label, href]) => <a key={href} href={linkToHome ? '/' + href : href}
    aria-current={activeSection === href ? 'location' : undefined} onClick={onNavigate}>{label}</a>)
}

export function ProfileAvatar({ user, className }) {
  const { avatar_url: avatarUrl, picture } = user.user_metadata ?? {}
  const photo = [avatarUrl, picture].find(url => typeof url === 'string' && url.startsWith('https://'))
  return <span className={className} aria-hidden="true">
    <UserRound />
    {photo && <img key={photo} src={photo} alt="" referrerPolicy="no-referrer" onError={event => { event.currentTarget.hidden = true }} />}
  </span>
}

function HeaderAccount({ accountPage }) {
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
      if (accountPage) location.replace('/')
      else setUser(null)
    } catch {
      setLogoutError(true)
    } finally {
      setLoggingOut(false)
    }
  }

  const { family_name: familyName, full_name: fullName, name } = user.user_metadata ?? {}
  const displayName = typeof fullName === 'string' ? fullName.trim() : typeof name === 'string' ? name.trim() : ''
  const lastName = (displayName.includes(',') && displayName.split(',')[0].trim())
    || (typeof familyName === 'string' && familyName.trim())
    || displayName.split(/\s+/).at(-1)
    || 'Profile'
  return <div className="top-account">
    <details className="top-profile" ref={profile} onKeyDown={event => {
      if (event.key !== 'Escape' || !profile.current.open) return
      event.stopPropagation()
      profile.current.open = false
      profile.current.querySelector('summary').focus()
    }}>
      <summary aria-label={`Account menu for ${lastName}`}>
        <ProfileAvatar user={user} className="top-profile-avatar" />
        <span className="top-profile-indicator" aria-hidden="true"><ChevronDown size={10} strokeWidth={2.5} /></span>
      </summary>
      <nav className="top-profile-links" aria-label="Account">
        <div className="top-profile-identity">
          <p title={displayName || lastName}>{displayName || lastName}</p>
          {user.email && <p className="top-profile-email" title={user.email}>{user.email}</p>}
          <span className="profile-plan-pill">Free plan</span>
        </div>
        <a href="/profile/qr">My QR codes</a>
        <a href="/profile">Profile</a>
        <button className="top-profile-logout" type="button" onClick={logOut} disabled={loggingOut}>
          {loggingOut ? 'Logging out…' : 'Log out'} <LogOut size={15} aria-hidden="true" />
        </button>
        {logoutError && <p className="top-profile-error" role="alert">Couldn’t log out. Try again.</p>}
      </nav>
    </details>
  </div>
}

export function SiteHeader({ accountSection, linkToHome = false } = {}) {
  const accountPage = Boolean(accountSection)
  const [open, setOpen] = useState(false)
  const [overHero, setOverHero] = useState(() => window.scrollY <= 16)
  const [scrollingDown, setScrollingDown] = useState(false)
  const [activeSection, setActiveSection] = useState('#top')
  const desktopNav = useRef(null)
  const menu = useRef(null)
  const button = useRef(null)
  const menuMotion = useRef(null)

  useLayoutEffect(() => {
    if (accountPage) return
    const nav = desktopNav.current
    const link = nav.querySelector('[aria-current]')
    if (!link) return
    const positionUnderline = () => {
      nav.style.setProperty('--active-offset', link.offsetLeft + 'px')
      nav.style.setProperty('--active-width', link.offsetWidth + 'px')
    }
    const observer = new ResizeObserver(positionUnderline)
    observer.observe(nav)
    observer.observe(link)
    positionUnderline()
    return () => observer.disconnect()
  }, [accountPage, activeSection])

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
    const mobile = matchMedia('(max-width: 809px)')
    const sections = accountPage ? [] : navLinks.slice(1).map(([, href]) => document.querySelector(href))
    let previousY = Math.max(0, window.scrollY)
    const update = () => {
      const { scrollHeight, clientHeight } = document.documentElement
      const y = Math.max(0, Math.min(window.scrollY, scrollHeight - clientHeight))
      if (!accountPage) {
        setOverHero(y <= 16)
        const current = sections.findLast(section => section && section.getBoundingClientRect().top <= innerHeight * .3)
        setActiveSection(current ? '#' + current.id : '#top')
      }
      if (!accountPage || !mobile.matches) {
        setScrollingDown(false)
        previousY = y
        return
      }
      if (y <= 16 || Math.abs(y - previousY) >= 6) {
        setScrollingDown(y > 16 && y > previousY)
        previousY = y
      }
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [accountPage])

  return <header className="top-bar" data-over-hero={!accountPage && !linkToHome && overHero} data-scroll-hidden={scrollingDown && !open} onKeyDown={event => {
    if (!open || event.key !== 'Escape') return
    setOpen(false)
    button.current.focus()
  }}>
    <button className="menu-toggle control" type="button" ref={button} aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? 'Close menu' : 'Menu'} onClick={() => setOpen(value => !value)}>
      <span className="menu-icon" aria-hidden="true"><span /><span /></span>
    </button>
    <a href={accountPage || linkToHome ? '/' : '#top'} className="site-wordmark" onClick={() => setOpen(false)}>BrandQR</a>
    {!accountPage && <nav className="desktop-nav" ref={desktopNav} aria-label="Primary"><NavigationLinks activeSection={linkToHome ? undefined : activeSection} linkToHome={linkToHome} /></nav>}
    <div className="top-tools">
      <ThemeToggle />
      <HeaderAccount accountPage={accountPage} />
    </div>
    <nav className="mobile-nav" id="mobile-nav" ref={menu} inert={!open} aria-hidden={!open} aria-label="Mobile navigation">
      {accountPage ? <>
        <a href="/"><House size={18} aria-hidden="true" /> Home</a>
        <a href="/profile/qr" aria-current={accountSection === 'qr' ? 'location' : undefined}><QrCode size={18} aria-hidden="true" /> My QR codes</a>
        <a href="/profile" aria-current={accountSection === 'profile' ? 'page' : undefined}><UserRound size={18} aria-hidden="true" /> Account</a>
      </> : <NavigationLinks activeSection={linkToHome ? undefined : activeSection} linkToHome={linkToHome} onNavigate={() => setOpen(false)} />}
    </nav>
  </header>
}
