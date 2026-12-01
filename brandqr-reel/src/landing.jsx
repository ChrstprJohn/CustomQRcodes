import React, { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, ScanLine } from 'lucide-react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useLandingMotion, useReelMotion } from './landing-motion'
import './landing.css'

const path = import.meta.env.BASE_URL + 'landing/'
const posterOrder = [0, 1, 7, 8, 9, 6, 37, 38, 4, 41, 29, 11]
const colors = ['#ff785f', '#adc1ff', '#cdabf8', '#f1ad64', '#a9bd7b', '#ffcd96', '#ffc05e', '#78c8c9', '#abc746', '#abc6f3', '#f7acc0', '#d9c39c']
const archiveOrder = [0, 1, 38, 7, 8, 4, 9]
const modes = [
  ['Photo blend', 'Blend your artwork into the code. Adjust the crop and dot strength to keep the subject visible.'],
  ['Center logo', 'Put your mark in the center and choose the spacing around it so it has room to breathe.'],
  ['Classic QR', 'Start with a clean code and choose the colors and shape that fit your layout.'],
  ['Editable links', 'Change the website destination from your account after the code has been printed.'],
]
const links = [['Samples', '#samples'], ['How it works', '#capabilities'], ['FAQ', '#/faq']]
const wrap = (index, count) => (index + count) % count
const number = value => String(value).padStart(2, '0')
const artworkLink = item => '#/gallery?art=' + item.sampleIndex

function StudioLink({ children = 'Open studio', className = '' }) {
  return <a className={'bqr-action bqr-action-solid ' + className} href="#/studio" data-bqr-hover>
    {children}<ArrowUpRight size={17} aria-hidden="true" />
  </a>
}

function Header({ signedIn }) {
  const [open, setOpen] = useState(false)
  const menu = useRef(null)
  const toggle = useRef(null)

  useGSAP(() => {
    if (!open || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    gsap.from(menu.current, { autoAlpha: 0, y: -16, duration: .26, ease: 'power2.out', clearProps: 'opacity,visibility,transform' })
  }, { dependencies: [open], revertOnUpdate: true })

  function handleEscape(event) {
    if (event.key !== 'Escape' || !open) return
    setOpen(false)
    toggle.current.focus()
  }

  useEffect(() => {
    const close = () => setOpen(false)
    const desktop = matchMedia('(min-width: 761px)')
    desktop.addEventListener('change', close)
    window.addEventListener('hashchange', close)
    return () => {
      desktop.removeEventListener('change', close)
      window.removeEventListener('hashchange', close)
    }
  }, [])

  return <header className="bqr-header" data-bqr-enter onKeyDown={handleEscape}>
    <div className="bqr-header-inner">
      <a className="bqr-wordmark" href="#top" aria-label="BrandQR home"><ScanLine size={24} aria-hidden="true" /> BrandQR</a>
      <nav className="bqr-desktop-nav" aria-label="Main navigation">
        {links.map(([name, href]) => <a key={name} href={href}>{name}</a>)}
      </nav>
      <div className="bqr-desktop-actions">
        <a href={signedIn ? '/profile' : '/sign-in'}>{signedIn ? 'Profile' : 'Sign in'}</a>
        <StudioLink />
      </div>
      <button className="bqr-menu-toggle" type="button" ref={toggle} onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="bqr-mobile-menu">{open ? 'Close' : 'Menu'}</button>
    </div>
    <nav id="bqr-mobile-menu" ref={menu} className="bqr-mobile-menu" aria-label="Mobile navigation" hidden={!open}>
      {links.map(([name, href]) => <a key={name} href={href} onClick={() => setOpen(false)}>{name}</a>)}
      <a href={signedIn ? '/profile' : '/sign-in'}>{signedIn ? 'Profile' : 'Sign in'}</a>
      <StudioLink />
    </nav>
  </header>
}

function Poster({ item, eager }) {
  return <div className="bqr-poster" style={{ '--poster-color': item.color }}>
    <img className="bqr-poster-art" src={item.poster} alt="" width="512" height="512" loading={eager ? 'eager' : 'lazy'} decoding="async" draggable="false" />
    <div className="bqr-poster-label" aria-hidden="true">
      <span>{item.name}</span>
      <img src={item.code} alt="" width="64" height="64" loading={eager ? 'eager' : 'lazy'} draggable="false" />
    </div>
  </div>
}

function Hero({ posters }) {
  const [active, setActive] = useState(0)
  const reel = useRef(null)
  const gesture = useRef(null)
  const suppressClick = useRef(false)
  const current = posters[active]
  useReelMotion(reel, active, posters.length)

  const move = direction => setActive(index => wrap(index + direction, posters.length))

  useEffect(() => {
    const stage = reel.current.querySelector('.bqr-reel-stage')
    let steppedAt = 0
    function wheel(event) {
      if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY) || Math.abs(event.deltaX) < 5) return
      event.preventDefault()
      if (performance.now() - steppedAt < 300) return
      steppedAt = performance.now()
      setActive(index => wrap(index + Math.sign(event.deltaX), posters.length))
    }
    stage.addEventListener('wheel', wheel, { passive: false })
    return () => stage.removeEventListener('wheel', wheel)
  }, [posters.length])

  function handleKeys(event) {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    event.preventDefault()
    move(event.key === 'ArrowLeft' ? -1 : 1)
  }

  function startGesture(event) {
    if (!event.isPrimary) return
    suppressClick.current = false
    gesture.current = { x: event.clientX, y: event.clientY, id: event.pointerId }
  }

  function endGesture(event) {
    const start = gesture.current
    if (start?.id !== event.pointerId) return
    gesture.current = null
    const x = event.clientX - start.x
    if (Math.abs(x) < 36 || Math.abs(x) < Math.abs(event.clientY - start.y) * 1.3) return
    suppressClick.current = true
    move(x < 0 ? 1 : -1)
  }

  return <section className="bqr-hero" id="top" aria-labelledby="bqr-heading">
    <div className="bqr-hero-copy" data-bqr-enter>
      <p className="bqr-kicker">The visual QR studio</p>
      <h1 id="bqr-heading">Make it worth <em>scanning.</em></h1>
      <p className="bqr-hero-description">Turn your own artwork into a custom QR code you can print, scan, and update.</p>
      <StudioLink>Create a QR code</StudioLink>
    </div>
    <div ref={reel} className="bqr-reel relative isolate" role="region" aria-label="Featured artwork" aria-roledescription="carousel" onKeyDown={handleKeys}>
      <div className="bqr-reel-stage" data-bqr-enter onPointerDown={startGesture} onPointerUp={endGesture} onPointerCancel={() => { gesture.current = null }}
        onClickCapture={event => {
          if (!suppressClick.current || event.detail === 0) return
          suppressClick.current = false
          event.preventDefault()
          event.stopPropagation()
        }}>
        {posters.map((item, index) => <div className="bqr-reel-slot" key={item.sampleIndex}>
          <button type="button" data-bqr-hover tabIndex={index === active ? 0 : -1}
            aria-label={(index === active ? 'Open artwork: ' : 'Show artwork: ') + item.name} data-bqr-active={index === active ? '' : undefined}
            onClick={() => index === active ? (location.hash = artworkLink(item)) : setActive(index)}>
            <Poster item={item} eager />
          </button>
        </div>)}
      </div>
      <div className="bqr-reel-controls" data-bqr-enter>
        <div className="bqr-reel-caption" aria-live="polite">
          <span className="bqr-kicker">{number(active + 1)} / {number(posters.length)}</span>
          <a key={current.sampleIndex} href={artworkLink(current)} data-bqr-hover>{current.name}<ArrowUpRight size={16} aria-hidden="true" /></a>
        </div>
        <div className="bqr-reel-buttons flex gap-2">
          <button type="button" aria-label="Previous artwork" onClick={() => move(-1)} data-bqr-hover><ArrowLeft size={19} aria-hidden="true" /></button>
          <button type="button" aria-label="Next artwork" onClick={() => move(1)} data-bqr-hover><ArrowRight size={19} aria-hidden="true" /></button>
        </div>
      </div>
    </div>
    <a className="bqr-scroll bqr-kicker" href="#process" data-bqr-hover><ArrowDown size={15} aria-hidden="true" /> See how it works</a>
  </section>
}

function Reveal() {
  return <section id="process" className="bqr-reveal" aria-labelledby="bqr-process-title">
    <div className="bqr-reveal-words" aria-hidden="true"><p>Design<br />Print<br />Share</p><p>Scan<br />Edit<br />Repeat</p></div>
    <div className="bqr-reveal-media">
      <img src={path + 'blue-proof.webp'} alt="Cobalt paper with a screen-printed halftone pattern and a metal printing loupe" width="1536" height="1024" loading="lazy" decoding="async" />
    </div>
    <div className="bqr-reveal-copy">
      <p className="bqr-kicker">From artwork to scan</p>
      <h2 id="bqr-process-title">The code is part<br />of the design.</h2>
      <p>Blend an image, add a logo, or start with a classic code. Check that it scans before you export a PNG for print.</p>
    </div>
  </section>
}

function Capabilities({ count }) {
  const [selected, setSelected] = useState(0)
  const description = useRef(null)
  const mounted = useRef(false)
  useGSAP(() => {
    if (mounted.current && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.from(description.current, { opacity: 0, y: 7, duration: .25, ease: 'power2.out' })
    }
    mounted.current = true
  }, { dependencies: [selected], revertOnUpdate: true })
  return <section id="capabilities" className="bqr-capabilities" aria-labelledby="bqr-capabilities-title">
    <div className="bqr-capabilities-title" data-bqr-reveal>
      <p className="bqr-kicker">Inside the studio</p>
      <h2 id="bqr-capabilities-title">Built for the<br />real world.</h2>
    </div>
    <div className="bqr-capabilities-body" data-bqr-reveal>
      <div className="bqr-mode-picker" role="group" aria-label="Studio features">
        {modes.map(([name], index) => <button type="button" key={name} aria-pressed={selected === index} onClick={() => setSelected(index)}>{name}</button>)}
      </div>
      <p className="bqr-mode-description" ref={description} aria-live="polite">{modes[selected][1]}</p>
      <dl className="bqr-stats grid grid-cols-3">
        <div><dt>Sample artworks</dt><dd>{count}</dd></div>
        <div><dt>QR styles</dt><dd>3</dd></div>
        <div><dt>Export format</dt><dd>PNG</dd></div>
      </dl>
    </div>
  </section>
}

function Archive({ items }) {
  return <section id="samples" className="bqr-archive" aria-labelledby="bqr-archive-title">
    <header className="bqr-archive-header" data-bqr-reveal>
      <div><p className="bqr-kicker">Prints and patterns</p><h2 id="bqr-archive-title">Selected<br />samples.</h2></div>
      <p>Browse finished codes made from original BrandQR samples, photographs, and open-access art.</p>
    </header>
    <div className="bqr-archive-grid grid">
      {items.map((item, index) => <a className="bqr-archive-card" aria-label={'View ' + item.name} href={artworkLink(item)} key={item.sampleIndex} data-bqr-reveal data-bqr-hover>
        <Poster item={item} />
        <span className="bqr-archive-caption"><span>{number(index + 1)}. {item.name}</span><ArrowUpRight size={18} aria-hidden="true" /></span>
      </a>)}
    </div>
    <a className="bqr-action bqr-action-outline" href="#/gallery" data-bqr-hover>Explore the full gallery <ArrowUpRight size={17} aria-hidden="true" /></a>
  </section>
}

function Footer({ signedIn }) {
  return <footer className="bqr-footer">
    <div className="bqr-footer-cta" data-bqr-reveal>
      <div><p className="bqr-kicker">From a link to a print</p><h2>Make a code<br />of your own.</h2></div>
      <StudioLink>Create a QR code</StudioLink>
    </div>
    <div className="bqr-footer-links grid">
      <a className="bqr-wordmark" href="#top"><ScanLine size={24} aria-hidden="true" /> BrandQR</a>
      <nav aria-label="Explore BrandQR"><a href="#/gallery">Visual gallery</a><a href="#/studio">QR studio</a><a href="#/faq">FAQ</a></nav>
      <nav aria-label="BrandQR resources"><a href="#/credits">Artwork credits</a><a href={signedIn ? '/profile' : '/sign-in'}>{signedIn ? 'Profile' : 'Sign in'}</a></nav>
      <a className="bqr-back-top" href="#top" data-bqr-hover>Back to top <ArrowUp size={15} aria-hidden="true" /></a>
    </div>
    <p className="bqr-footer-bottom bqr-kicker">© 2026 BrandQR</p>
  </footer>
}

export function Landing({ artwork, signedIn }) {
  const page = useRef(null)
  const posters = posterOrder.map((index, order) => ({ ...artwork[index], poster: path + `poster-${index}.webp`, color: colors[order] }))
  useLandingMotion(page)
  useEffect(() => {
    const section = ['#process', '#capabilities', '#samples'].find(hash => hash === location.hash)
    if (!section) return
    const frame = requestAnimationFrame(() => document.getElementById(section.slice(1))?.scrollIntoView())
    return () => cancelAnimationFrame(frame)
  }, [])

  return <div className="bqr-landing" ref={page}>
    <Header signedIn={signedIn} />
    <main>
      <Hero posters={posters} />
      <Reveal />
      <Capabilities count={artwork.length} />
      <Archive items={archiveOrder.map(index => posters[posterOrder.indexOf(index)])} />
    </main>
    <Footer signedIn={signedIn} />
  </div>
}
