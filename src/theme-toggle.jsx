import React, { useState } from 'react'
import { flushSync } from 'react-dom'
import { Moon, Sun } from 'lucide-react'
import './theme-toggle.css'

const themeKey = 'brandqr:landing-theme'

export function initializeTheme() {
  try {
    document.documentElement.dataset.landingTheme = localStorage.getItem(themeKey) === 'light' ? 'light' : 'dark'
  } catch {
    document.documentElement.dataset.landingTheme = 'dark'
  }
}

export function ThemeToggle() {
  const [light, setLight] = useState(() => document.documentElement.dataset.landingTheme === 'light')
  const label = light ? 'Switch to dark mode' : 'Switch to light mode'

  async function toggleTheme(event) {
    const root = document.documentElement
    if (root.classList.contains('theme-revealing')) return

    const theme = light ? 'dark' : 'light'
    function applyTheme() {
      root.dataset.landingTheme = theme
      setLight(!light)
      try {
        localStorage.setItem(themeKey, theme)
      } catch {
        // The new theme is already applied to the page.
      }
    }

    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      applyTheme()
      return
    }

    const button = event.currentTarget.getBoundingClientRect()
    const x = event.detail ? event.clientX : button.left + button.width / 2
    const y = event.detail ? event.clientY : button.top + button.height / 2
    const radius = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 2

    root.classList.add('theme-revealing')
    const transition = document.startViewTransition(() => flushSync(applyTheme))
    try {
      await transition.ready
      root.animate({
        clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
      }, { duration: 520, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' })
      await transition.finished
    } catch {
      transition.skipTransition()
    } finally {
      root.classList.remove('theme-revealing')
    }
  }

  return <button className="theme-toggle" type="button" aria-label={label} title={label} onClick={toggleTheme}>
    {light ? <Moon size={17} aria-hidden="true" /> : <Sun size={17} aria-hidden="true" />}
  </button>
}
