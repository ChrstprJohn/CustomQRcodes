import React, { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScanLine } from 'lucide-react'
import { featuredArtwork, QrArtworkImage } from './qr-artwork'
import classicQr from './media/classic-qr-example.png'

gsap.registerPlugin(ScrollTrigger)

const artwork = featuredArtwork.find(item => item.sampleIndex === 2)
const weeklyBars = [['Sun', 26], ['Mon', 45], ['Tue', 36], ['Wed', 65], ['Thu', 52], ['Fri', 83], ['Sat', 72]]

const benefits = [
  {
    title: 'Classic or custom QR codes',
    description: 'Choose a standard QR code or customize it with your logo.',
    preview: <div className="benefit-preview benefit-designs">
      <div><img src={classicQr} alt="" width="256" height="256" loading="lazy" />Classic</div>
      <div><QrArtworkImage item={artwork} />Custom</div>
    </div>,
  },
  {
    title: 'Dynamic website QR codes',
    description: 'Update the website link and keep using the same QR code.',
    preview: <div className="benefit-preview benefit-destination">
      <span className="benefit-destination-title">Same QRcode</span>
      <img src={classicQr} alt="" width="256" height="256" loading="lazy" />
      <span className="benefit-link-change">
        <span className="benefit-link-field"><del>example.com/spring</del></span>
        <span className="benefit-link-field benefit-link-current">example.com/summer</span>
      </span>
    </div>,
  },
  {
    title: 'Track QR code scans',
    description: 'See how many times each QR code was scanned and find more scan details in your dashboard.',
    preview: <div className="benefit-preview benefit-analytics">
      <span className="benefit-scan-heading">Scans this week <ScanLine size={16} aria-hidden="true" /></span>
      <span className="benefit-scan-period">Last 7 days</span>
      <span className="benefit-scan-total"><strong>248</strong> scans</span>
      <div className="benefit-chart">
        {weeklyBars.map(([day, height]) => <div key={day}>
          <span style={{ '--bar-height': height + '%' }} />
          <small>{day}</small>
        </div>)}
      </div>
    </div>,
  },
]

export function Benefits() {
  const section = useRef(null)

  useGSAP(() => {
    const motion = gsap.matchMedia()
    motion.add('(prefers-reduced-motion: no-preference)', () => {
      const [designs, destination, scans] = section.current.querySelectorAll('.benefit-visual')
      const onView = trigger => ({ trigger, start: 'top 74%', once: true })

      gsap.from(designs.querySelectorAll('.benefit-designs > div'), {
        opacity: 0, y: 6, duration: .48, stagger: .25, ease: 'power2.out',
        scrollTrigger: onView(designs),
      })

      gsap.timeline({ scrollTrigger: onView(destination) })
        .fromTo(destination.querySelector('del'), { '--link-strike': 0 }, {
          '--link-strike': 1, duration: .46, ease: 'power2.inOut',
        }, .24)
        .from(destination.querySelector('.benefit-link-current'), {
          opacity: 0, y: 5, duration: .48, ease: 'power2.out',
        }, .7)

      gsap.from(scans.querySelectorAll('.benefit-chart span'), {
        scaleY: 0, transformOrigin: 'bottom', duration: .52, stagger: .15, ease: 'power2.out',
        scrollTrigger: onView(scans),
      })
    })
    return () => motion.revert()
  }, { scope: section })

  return <section className="brand-benefits" aria-labelledby="benefits-title" ref={section}>
    <header className="brand-section-heading" id="benefits">
      <h2 id="benefits-title">
        Create QR codes <span><span className="benefit-title-line">you can update</span>{' '}<span className="benefit-title-line">and track.</span></span>
      </h2>
    </header>
    <div className="benefits-grid">
      {benefits.map(({ title, description, preview }) => <article className="benefit-card" key={title}>
        <div className="benefit-visual" aria-hidden="true">
          {preview}
        </div>
        <div className="benefit-copy">
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
      </article>)}
    </div>
  </section>
}
