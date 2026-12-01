import React, { useEffect, useId, useRef, useState } from 'react'
import { Check, X } from 'lucide-react'
import { authConfigured, loadAuth } from './auth'
import demoQr from './gcash-demo-qr.png'
import gcashWordmark from './gcash-wordmark.png'
import gcashReceiptExample from './gcash-receipt-example.png'
import mayaWordmark from './maya-wordmark.png'
import './pro-checkout.css'

const paymentQr = import.meta.env.DEV ? '/src/gcash-payment-qr.png' : demoQr

export function ProCheckout({ plan, className, signInHref = '/sign-in', children }) {
  const dialog = useRef(null)
  const heading = useRef(null)
  const id = useId()
  const [step, setStep] = useState(1)
  const [method, setMethod] = useState('')
  const [reference, setReference] = useState('')
  const [checkingSession, setCheckingSession] = useState(false)

  async function openCheckout() {
    setCheckingSession(true)
    try {
      if (authConfigured) {
        const auth = await loadAuth()
        const { data, error } = await auth.getSession()
        if (!error && data.session?.user) {
          dialog.current?.showModal()
          return
        }
      }
    } catch {
      // Send visitors to sign-in when their session cannot be confirmed.
    } finally {
      setCheckingSession(false)
    }
    location.assign(signInHref)
  }

  useEffect(() => {
    if (dialog.current?.open) heading.current?.focus()
  }, [step])

  function chooseMethod(value) {
    setMethod(value)
    setReference('')
    setStep(2)
  }

  function reset() {
    setStep(1)
    setMethod('')
    setReference('')
  }

  return <>
    <button type="button" className={className} aria-haspopup="dialog" disabled={checkingSession} onClick={openCheckout}>
      {children}
    </button>
    <dialog ref={dialog} className="pro-checkout" aria-labelledby={`${id}-title`} onClose={reset}>
      <button type="button" className="pro-checkout-close" aria-label="Close checkout" onClick={() => dialog.current.close()}>
        <X size={20} aria-hidden="true" />
      </button>
      <div className="pro-checkout-content">
        <header className="pro-checkout-header">
          <h2 id={`${id}-title`}>BrandQR Pro</h2>
        </header>
        <div className={step === 4 ? 'pro-checkout-confirmation' : 'pro-checkout-intro'}>
          {step === 4 && <span className="pro-checkout-success-icon" aria-hidden="true"><Check size={24} /></span>}
          {step < 4 && <p>Step {step} of 3{step > 1 && ` · ${method}`}</p>}
          <h3 ref={heading} tabIndex={-1} autoFocus>{['Choose a payment method', 'Scan to pay', 'Enter your reference number', 'Preview complete'][step - 1]}</h3>
          {step === 4 && <p>In live checkout, we’ll email your account when your request is under review and again when we verify your payment and activate Pro.</p>}
        </div>
        {step === 1 && <div className="pro-checkout-methods">
          <button type="button" onClick={() => chooseMethod('GCash')}>
            <img src={gcashWordmark} alt="GCash" width="91" height="25" />
          </button>
          <button type="button" disabled>
            <img src={mayaWordmark} alt="Maya" width="80" height="25" />
            <span>Unavailable</span>
          </button>
        </div>}
        {step === 2 && <>
          <figure className="pro-checkout-qr">
            <img src={method === 'GCash' ? paymentQr : demoQr} width="225" height="225" alt={`${method} QR code preview`}
              onError={event => { if (event.currentTarget.getAttribute('src') !== demoQr) event.currentTarget.src = demoQr }} />
          </figure>
          <div className="pro-checkout-payment-details">
            <p>After paying in {method}, select Continue to enter the <strong>reference number</strong> from your receipt.</p>
            <ul className="pro-checkout-terms" role="list">
              <li>Pay {plan.price} for 30 days of Pro. Your 30 days start when we verify your payment.</li>
              <li>No auto-renewal</li>
            </ul>
          </div>
          <div className="pro-checkout-actions">
            <button type="button" className="pro-checkout-back" onClick={() => setStep(1)}>Back</button>
            <button type="button" className="pro-checkout-action" onClick={() => setStep(3)}>Continue</button>
          </div>
        </>}
        {step === 3 && <form className="pro-checkout-content" onSubmit={event => {
          event.preventDefault()
          setStep(4)
        }}>
          <figure className="pro-checkout-receipt">
            <figcaption>Sample {method} receipt</figcaption>
            <img src={gcashReceiptExample} width="361" height="432"
              alt="Sample payment of ₱100 with the Reference Number field highlighted. Example number 123456789012." />
          </figure>
          <div className="pro-checkout-field">
            <label htmlFor={`${id}-reference`}>Reference number</label>
            <input id={`${id}-reference`} name="reference" value={reference} onChange={event => setReference(event.target.value)}
              inputMode="numeric" autoComplete="off" required pattern="[0-9]+" maxLength={32} placeholder="e.g. 123456789012" />
          </div>
          <div className="pro-checkout-actions">
            <button type="button" className="pro-checkout-back" onClick={() => setStep(2)}>Back</button>
            <button type="submit" className="pro-checkout-action">Submit reference</button>
          </div>
        </form>}
        {step === 4 && <>
          <button type="button" className="pro-checkout-action" onClick={() => dialog.current.close()}>Done</button>
        </>}
      </div>
    </dialog>
  </>
}
