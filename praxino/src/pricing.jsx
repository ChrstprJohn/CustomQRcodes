import React from 'react'
import { RollingLabel } from './rolling-label'

const plans = [
  {
    name: 'Free',
    price: '$0',
    signupHref: '/sign-in',
    description: 'Create and track your first QR codes.',
    features: ['5 dynamic QR codes', '1,000 scans per month', 'Editable destinations', 'Photo, logo, and classic designs', 'PNG downloads'],
  },
  {
    name: 'Pro',
    price: '$5',
    period: '/ month',
    description: 'Run and track more QR campaigns.',
    features: ['100 dynamic QR codes', 'Higher scan limit', 'Advanced scan analytics', 'Export scan reports'],
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    description: 'Create QR codes for large print runs.',
    features: ['Bulk spreadsheet import', 'Print-ready SVG downloads', 'Batch branding', 'Setup support'],
  },
]

export function Pricing() {
  return <section className="brand-pricing" id="pricing" aria-labelledby="pricing-title">
    <header className="brand-section-heading pricing-heading">
      <h2 id="pricing-title">Start free, <span>scale when ready.</span></h2>
    </header>
    <div className="pricing-grid">
      {plans.map(plan => <article className="pricing-card" key={plan.name}>
        <h3>{plan.name}</h3>
        <p className="pricing-price">{plan.price}{plan.period && <span>{plan.period}</span>}</p>
        <p className="pricing-description">{plan.description}</p>
        {plan.signupHref
          ? <a className="control pricing-cta" href={plan.signupHref}><RollingLabel>Start free</RollingLabel></a>
          : <p className="pricing-availability">Planned</p>}
        <ul role="list">
          {plan.features.map(feature => <li key={feature}>{feature}</li>)}
        </ul>
      </article>)}
    </div>
  </section>
}

export function ClosingCta() {
  return <section className="brand-cta" aria-labelledby="closing-title">
    <img className="dusk-backdrop" src="/media/closing-dusk.avif" alt="" width="1696" height="954" loading="lazy" decoding="async" />
    <div className="brand-section-heading">
      <h2 id="closing-title">Create your first QR code</h2>
      <p>Add a website link, choose a design, and download your QR code to print or share.</p>
      <a className="control reel-cta" href="/studio"><RollingLabel>Create QR code</RollingLabel></a>
    </div>
  </section>
}
