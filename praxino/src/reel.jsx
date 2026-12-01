import React, { useRef, useState } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { featuredArtwork, QrArtworkImage } from './qr-artwork'
import { RollingLabel } from './rolling-label'
import duskBackdrop from './media/closing-dusk.avif'

gsap.registerPlugin(CustomEase, ScrollTrigger)

const mediaEase = CustomEase.create('hero-media', 'M0,0 C0.075,0.01,0.16,0.33,0.32,0.647 0.51,0.96,0.82,1,1,1')
const openingSamples = [2, 0, 5, 3]
const artwork = [
  ...openingSamples.map(id => featuredArtwork.find(item => item.sampleIndex === id)),
  ...featuredArtwork.filter(item => !openingSamples.includes(item.sampleIndex)),
]
const count = artwork.length
const offset = gsap.utils.wrap(-count / 2, count / 2)
const wrapIndex = gsap.utils.wrap(0, count)
const widths = [1, .56, .418, .33, .26, .19, .12]
const phoneWidths = [1, .45, .29, .23, .19, .16, .12]
const spread = [0, .217, .355, .462, .544, .606, .665]
const drop = [0, .031, .06, .082, .1, .11, .112]
const slant = [0, 12, 31, 50, 66, 73, 79]
const phoneOffsets = [0, .67, 1.04, 1.34, 1.6, 1.8, 2]
const desktopOffsets = [0, .946, 2.038, 3.48, 5.282, 7.436, 8.22]
const desktopDrop = [0, .0824, .2147, .389, .6, .843, .925]
const desktopDepth = [0, -360, -938, -1701, -2621, -3683, -4070]
const desktopSlant = [0, 14.55, 26.47, 34, 34, 34, 34]

function between(values, distance) {
  const index = Math.min(values.length - 2, Math.floor(distance))
  return gsap.utils.interpolate(values[index], values[index + 1], distance - index)
}

function springProgress(time) {
  return 1 - (1 + time) * Math.exp(-time)
}

const glideEase = progress => springProgress(progress * 8.4) / springProgress(8.4)

export function Reel() {
  const root = useRef(null)
  const shelf = useRef(null)
  const [selected, setSelected] = useState(0)
  const [announcement, setAnnouncement] = useState('')

  useGSAP(() => {
    const hero = root.current
    const backdrop = hero.querySelector('.reel-backdrop')
    const image = backdrop.querySelector('img')
    const motion = gsap.matchMedia()

    motion.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.to(backdrop, {
        y: () => hero.offsetHeight * 0.4,
        ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.1, invalidateOnRefresh: true },
      })
      gsap.to(backdrop, {
        opacity: 0.5,
        ease: 'sine.inOut',
        scrollTrigger: { trigger: hero, start: 'top top', end: () => '+=' + hero.offsetHeight * 1.17, scrub: 0.12 },
      })

      if (window.scrollY >= 80) return
      const entrance = gsap.fromTo(image, { opacity: 0, scale: 1.2 }, {
        opacity: 1, scale: 1, duration: 1.75, ease: mediaEase, paused: true,
      })
      const imageReady = () => entrance.play()
      if (image.complete && image.naturalWidth) imageReady()
      else image.addEventListener('load', imageReady, { once: true })
      return () => image.removeEventListener('load', imageReady)
    })

    return () => motion.revert()
  }, { scope: root })

  useGSAP(() => {
    const section = root.current
    const stage = shelf.current
    const cards = [...stage.querySelectorAll('.reel-card')]
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const position = { value: 0 }
    let target = 0
    let frameWidth = 0
    let cardWidth = 0
    let frameHeight = 0
    let inView = false
    let drag = null
    let skipClick = false
    let moving = false
    let autoplay

    function paint() {
      const desktopSpacing = Math.max(cardWidth, frameWidth / 4.15)
      cards.forEach((card, index) => {
        const relative = offset(index - position.value)
        const distance = Math.abs(relative)
        const sign = Math.sign(relative)
        const center = 1 - Math.min(distance, 1)
        if (frameWidth < 795) {
          const x = sign * Math.max(frameWidth * between(spread, distance), cardWidth * between(phoneOffsets, distance))
          const y = frameHeight * between(drop, distance) + (frameWidth < 520 ? Math.min(distance, 1) * 8 : 0)
          const scale = between(frameWidth < 520 ? phoneWidths : widths, distance)
          card.style.transform = `translate3d(${x}px, ${y}px, 0) perspective(900px) rotateY(${sign * between(slant, distance)}deg) scale(${scale})`
        } else {
          const x = sign * desktopSpacing * between(desktopOffsets, distance)
          const y = cardWidth * between(desktopDrop, distance)
          const z = between(desktopDepth, distance) + center * cardWidth * .103
          const rotation = sign * between(desktopSlant, distance)
          card.style.transform = `perspective(1400px) translate3d(${x}px, ${y}px, ${z}px) rotateY(${rotation}deg) scale(${.76 + .24 * center})`
        }
        card.style.zIndex = String(100 - Math.round(distance * 12))
        card.style.visibility = distance > 5.5 ? 'hidden' : 'visible'
      })
    }

    function measure() {
      frameWidth = stage.clientWidth
      frameHeight = stage.clientHeight
      cardWidth = cards[0].offsetWidth
      paint()
    }

    function settle(next, announce = true) {
      const index = wrapIndex(next)
      target = next
      moving = true
      gsap.killTweensOf(position)
      const finish = () => {
        if (stage.contains(document.activeElement) && document.activeElement.matches(':focus-visible')) {
          cards[index].focus({ preventScroll: true })
        }
        setSelected(index)
        if (announce) setAnnouncement(`${artwork[index].name}, ${index + 1} of ${count}`)
        moving = false
        scheduleAutoplay()
      }
      if (reduced.matches) {
        position.value = target
        paint()
        finish()
      } else {
        gsap.to(position, { value: target, duration: 1.15, ease: glideEase, onUpdate: paint, onComplete: finish })
      }
    }

    function scheduleAutoplay() {
      window.clearTimeout(autoplay)
      autoplay = window.setTimeout(() => {
        if (inView && !document.hidden && !reduced.matches && !drag && !moving
          && !stage.querySelector('.reel-card:hover') && !section.querySelector(':focus-visible')) {
          settle(target + 1, false)
        } else {
          scheduleAutoplay()
        }
      }, 5000)
    }

    const advance = direction => settle(target + direction)
    measure()
    if (!reduced.matches) {
      gsap.from(stage, { opacity: 0, duration: .8, delay: .15, ease: 'power2.out', clearProps: 'opacity' })
    }

    function key(event) {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || event.altKey || event.metaKey || event.ctrlKey) return
      event.preventDefault()
      advance(event.key === 'ArrowRight' ? 1 : -1)
    }

    function press(event) {
      if (!event.isPrimary || event.button > 0) return
      skipClick = false
      drag = { x: event.clientX, y: event.clientY, id: event.pointerId, base: position.value, moved: false }
    }

    function move(event) {
      if (!drag || drag.id !== event.pointerId) return
      const dx = event.clientX - drag.x
      if (!drag.moved && (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(event.clientY - drag.y))) return
      if (!drag.moved) {
        stage.setPointerCapture(event.pointerId)
        gsap.killTweensOf(position)
        drag.moved = true
      }
      position.value = drag.base - dx / Math.max(frameWidth * .23, 105)
      paint()
    }

    function release(event) {
      if (!drag || drag.id !== event.pointerId) return
      const dx = event.clientX - drag.x
      if (drag.moved) {
        skipClick = true
        const next = Math.round(position.value)
        settle(next === target && Math.abs(dx) > 34 ? target - Math.sign(dx) : next)
      }
      drag = null
    }

    function click(event) {
      if (skipClick) {
        skipClick = false
        if (event.detail !== 0) {
          event.preventDefault()
          event.stopPropagation()
          return
        }
      }

      const index = cards.indexOf(event.target.closest('.reel-card'))
      if (index < 0 || (!moving && index === wrapIndex(target))) return
      event.preventDefault()
      if (index !== wrapIndex(target)) {
        const distance = offset(index - position.value)
        settle(Math.round(position.value + distance))
      }
    }

    const stageEvents = [
      ['pointerdown', press], ['pointermove', move],
      ['pointerup', release], ['pointercancel', release], ['click', click, true],
    ]
    stageEvents.forEach(([name, fn, options]) => stage.addEventListener(name, fn, options))
    section.addEventListener('keydown', key)
    const visibility = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting }, { threshold: .5 })
    visibility.observe(section)
    scheduleAutoplay()
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    return () => {
      gsap.killTweensOf(position)
      observer.disconnect()
      visibility.disconnect()
      window.clearTimeout(autoplay)
      section.removeEventListener('keydown', key)
      stageEvents.forEach(([name, fn, options]) => stage.removeEventListener(name, fn, options))
    }
  }, { scope: root })

  return <section className="reel" ref={root} aria-label="Featured QR artwork" aria-roledescription="carousel">
    <div className="reel-backdrop" aria-hidden="true">
      <img className="dusk-backdrop" src={duskBackdrop} alt="" width="1696" height="954" decoding="async" />
    </div>
    <div className="reel-stage" ref={shelf}>
      {artwork.map((sample, index) => <button className="reel-card qr-frame" type="button" key={sample.sampleIndex}
        aria-label={`${sample.name}, ${sample.artist}`} aria-current={index === selected ? 'true' : undefined}
        tabIndex={index === selected ? 0 : -1} draggable="false">
        <QrArtworkImage item={sample} loading="eager" fetchPriority={index === 0 ? 'high' : index === count / 2 ? 'low' : undefined} />
        <span className="reel-credit">
          <span>{sample.shortTitle ?? sample.name}</span>
          <span className="mono">{sample.artist}</span>
        </span>
      </button>)}
    </div>
    <div className="reel-edge reel-edge-left" aria-hidden="true" />
    <div className="reel-edge reel-edge-right" aria-hidden="true" />
    <div className="reel-caption">
      <h1>Custom QR codes</h1>
      <p>Make a QR code that fits your brand, change its link, and see how often it’s scanned.</p>
      <div className="reel-actions">
        <a className="control reel-cta" href="/profile/qr/new"><RollingLabel>Create QR code</RollingLabel></a>
        <a className="control reel-cta reel-cta-secondary" href="#benefits"><RollingLabel>Learn more</RollingLabel></a>
      </div>
    </div>
    <p className="sr-only" role="status">{announcement}</p>
  </section>
}
