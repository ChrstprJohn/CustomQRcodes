import React from 'react'

export function RollingLabel({ children }) {
  return <span className="rolling-label-window">
    <span className="rolling-label">{children}<span aria-hidden="true">{children}</span></span>
  </span>
}
