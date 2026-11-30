import React from 'react'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'

export function Credits({ artwork }) {
  return <main className="credits shell">
    <header className="credits-header"><a className="back-link" href="/" aria-label="Back to BrandQR"><ArrowLeft size={18} aria-hidden="true" /> Back</a><span>©2026</span></header>
    <p className="credits-kicker">Credits</p>
    <h1>Artwork credits</h1>
    <p>BrandQR uses BrandQR samples with open-access art and licensed photography. Follow the source links to see the originals.</p>
    <ul>{artwork.map(item => <li key={item.name}><span>{item.name}</span><small>{item.url ? <a href={item.url} target="_blank" rel="noreferrer">{item.artist} · {item.license} ↗</a> : item.artist}</small></li>)}</ul>
    <a className="pill" href="/profile/qr/new">Open studio <ArrowUpRight size={16} /></a>
  </main>
}

