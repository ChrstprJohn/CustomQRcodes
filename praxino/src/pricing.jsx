import React from 'react'
import { pricingPlans } from '../../src/pricing-plans.js'
import { ProCheckout } from '../../src/pro-checkout.jsx'
import { RollingLabel } from './rolling-label'
import duskBackdrop from './media/closing-dusk.avif'

export function Pricing() {
  return <section className="brand-pricing" aria-labelledby="pricing-title">
    <header className="brand-section-heading pricing-heading" id="pricing">
      <h2 id="pricing-title">Start free, <span>scale when ready.</span></h2>
    </header>
    <div className="pricing-grid">
      {pricingPlans.map(plan => <article className="pricing-card" id={plan.id} key={plan.id}>
        <h3>{plan.name}</h3>
        <p className="pricing-price">{plan.price}{plan.period && <span>{plan.period}</span>}</p>
        <p className="pricing-description">{plan.description}</p>
        {plan.signupHref
          ? <a className="control pricing-cta" href={plan.signupHref}><RollingLabel>Start free</RollingLabel></a>
          : plan.id === 'plan-pro'
            ? <ProCheckout plan={plan} className="control pricing-cta" signInHref="/sign-in?from=pricing"><RollingLabel>Preview checkout</RollingLabel></ProCheckout>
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
    <img className="dusk-backdrop" src={duskBackdrop} alt="" width="1696" height="954" loading="lazy" decoding="async" />
    <div className="brand-section-heading">
      <h2 id="closing-title">Create your first QR code</h2>
      <p>Add a website link, choose a design, and download your QR code to print or share.</p>
      <a className="control reel-cta" href="/profile/qr/new"><RollingLabel>Create QR code</RollingLabel></a>
    </div>
  </section>
}
