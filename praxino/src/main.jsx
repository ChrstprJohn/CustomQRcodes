import React, { useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { navLinks, SiteHeader } from '../../src/site-header'
import { Reel } from './reel'
import { Benefits } from './benefits'
import { Faq } from './faq'
import { Pricing, ClosingCta } from './pricing'
import './style.css'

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
  useLayoutEffect(() => {
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
  }, [])

  return <>
    <SiteHeader />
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
