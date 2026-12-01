import { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(useGSAP, ScrollTrigger)

const spread = [0, 72, 124, 158, 194, 225, 260]

export function useReelMotion(reel, active, count) {
  const first = useRef(true)
  useGSAP(() => {
    const slots = [...reel.current.querySelectorAll('.bqr-reel-slot')]
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const animate = !first.current && !reduced
    const half = Math.floor(count / 2)
    slots.forEach((slot, index) => {
      const offset = (index - active + count + half) % count - half
      const distance = Math.abs(offset)
      const pose = {
        x: 0,
        y: 0,
        xPercent: -50 + Math.sign(offset) * spread[distance],
        yPercent: -50 + distance * 5 + offset * 1.5,
        scale: 1 - Math.min(distance, 4) * .145,
        rotation: offset * 4,
        autoAlpha: distance > 3 ? 0 : 1 - distance * .17,
      }
      slot.style.zIndex = count - distance
      slot.style.pointerEvents = distance > 3 ? 'none' : ''
      if (!animate || Math.abs(offset - Number(slot.dataset.offset)) > 2) gsap.set(slot, { ...pose, overwrite: true })
      else gsap.to(slot, { ...pose, duration: .58, ease: 'power3.out', overwrite: true })
      slot.dataset.offset = offset
    })
    first.current = false
  }, { scope: reel, dependencies: [active, count] })
}

export function useLandingMotion(page) {
  useGSAP((_, contextSafe) => {
    const root = page.current
    const media = gsap.matchMedia()
    media.add({ allowed: '(prefers-reduced-motion: no-preference)', desktop: '(min-width: 761px)' }, ({ conditions }) => {
      if (!conditions.allowed) return
      const desktop = conditions.desktop
      const reveal = root.querySelector('.bqr-reveal')
      const cover = reveal.querySelector('.bqr-reveal-media')
      const words = reveal.querySelector('.bqr-reveal-words')
      const copy = reveal.querySelector('.bqr-reveal-copy')

      if (window.scrollY < 40 && !['#process', '#capabilities', '#samples'].includes(location.hash)) {
        gsap.from('[data-bqr-enter]', { opacity: 0, y: 22, duration: .72, stagger: .08, ease: 'power3.out', clearProps: 'opacity,transform' })
      }

      const clipStart = desktop ? 'inset(20% 31% 20% 31% round 16px)' : 'inset(21% 18% 25% 18% round 12px)'
      gsap.timeline({
        scrollTrigger: {
          trigger: reveal, start: 'top top', end: () => '+=' + Math.round(reveal.offsetHeight * (desktop ? 1.25 : .82)),
          pin: true, scrub: .5, invalidateOnRefresh: true,
        },
      })
        .fromTo(cover, { clipPath: clipStart }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power1.inOut', duration: .75 }, .03)
        .to(words, { opacity: 0, scale: .97, duration: .35, ease: 'power1.out' }, .06)
        .fromTo(copy, { opacity: 0, y: 42 }, { opacity: 1, y: 0, duration: .32, ease: 'power2.out' }, .63)

      for (const element of root.querySelectorAll('[data-bqr-reveal]')) {
        if (element.getBoundingClientRect().top < innerHeight * .88) continue
        gsap.from(element, {
          opacity: 0, y: desktop ? 38 : 24, duration: .68, ease: 'power3.out',
          clearProps: 'opacity,transform', scrollTrigger: { trigger: element, start: 'top 92%', once: true },
        })
      }
    }, root)

    function animateControl(control, active) {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const image = control.querySelector('.bqr-poster-art')
      const arrow = control.querySelector('svg')
      if (image) gsap.to(image, { scale: active ? 1.06 : 1, duration: .45, ease: 'power2.out', overwrite: true })
      if (arrow) gsap.to(arrow, { scale: active ? 1.17 : 1, duration: .24, ease: 'power2.out', overwrite: true })
    }

    const motionControl = contextSafe(event => {
      const control = event.target.closest('[data-bqr-hover]')
      if (!control || control.contains(event.relatedTarget) || event.pointerType === 'touch') return
      const active = event.type === 'pointerover' || event.type === 'focusin'
      if (!active && (control.matches(':hover') || control.matches(':focus-visible'))) return
      animateControl(control, active)
    })
    const events = ['pointerover', 'pointerout', 'focusin', 'focusout']
    for (const event of events) root.addEventListener(event, motionControl)
    return () => {
      for (const event of events) root.removeEventListener(event, motionControl)
      media.revert()
    }
  }, { scope: page })
}
