import React, { useEffect, useRef } from 'react'

export function ScrambleLabel({ children, revealOnMount = false }) {
  const effect = useRef(null)
  useEffect(() => {
    const layer = effect.current
    const label = layer.parentElement
    const control = label.parentElement
    let frame
    let timer
    let entering = revealOnMount
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const symbols = '#%+?@<>0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    const letters = [...children]
    function settle() {
      layer.textContent = ''
      delete label.dataset.scrambling
      delete label.dataset.entering
      entering = false
    }
    function animate(duration, entrance) {
      const start = performance.now()
      function draw(now) {
        const progress = (now - start) / duration
        if (progress >= 1 || reduced.matches) return settle()
        const windowSize = entrance ? 6 : 0
        const count = Math.floor(progress * (letters.length + windowSize)) - windowSize
        layer.textContent = letters.map((letter, index) => {
          if (letter === ' ' || index < count) return letter
          if (entrance && index >= count + windowSize) return ''
          return symbols[(Math.floor(now / 45) + index * 7) % symbols.length]
        }).join('')
        if (!entrance) label.dataset.scrambling = ''
        frame = requestAnimationFrame(draw)
      }
      frame = requestAnimationFrame(draw)
    }
    function play(event) {
      if (entering || event.pointerType === 'touch' || reduced.matches) return
      cancelAnimationFrame(frame)
      animate(450, false)
    }
    if (entering && !reduced.matches) {
      frame = requestAnimationFrame(() => {
        const { top, left } = label.getBoundingClientRect()
        const delay = 450 + (top > innerHeight / 2 ? 250 : 0) + Math.max(0, left) / innerWidth * 350
        timer = setTimeout(() => animate(700, true), delay)
      })
    } else {
      settle()
    }
    control.addEventListener('pointerenter', play)
    control.addEventListener('focusin', play)
    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      settle()
      control.removeEventListener('pointerenter', play)
      control.removeEventListener('focusin', play)
    }
  }, [children, revealOnMount])
  return <span className="scramble-label" data-entering={revealOnMount ? '' : undefined}><span>{children}</span><span ref={effect} aria-hidden="true" /></span>
}
