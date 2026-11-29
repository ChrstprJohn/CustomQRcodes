import React, { useEffect, useMemo, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { authConfigured, loadAuth } from './auth'
import { getQrScanCounts, getWebsiteQr, listWebsiteQrs, qrUrl, updateWebsiteQr } from './dynamic-qr'
import { QrPreviewImage, useQrImages } from './qr-preview-image'
import './account.css'

function AccountFrame({ title, children, profile = false, backToProfile = false }) {
  return <main className="account-page">
    <header className="credits-header">
      <a className="back-link account-home" href={backToProfile ? '/profile' : '/'} aria-label={backToProfile ? 'Back to profile' : 'Back to BrandQR'}>
        <ArrowLeft size={13} aria-hidden="true" /> {backToProfile ? 'Profile' : 'BrandQR'}
      </a>
    </header>
    <div className={profile ? 'account-content account-content-profile' : 'account-content'}>
      <h1>{title}</h1>
      {children}
    </div>
  </main>
}

export function AccountPage({ title, user, authFailed }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(authFailed ? 'Google sign-in didn’t finish. Try again.' : '')

  async function signIn() {
    setBusy(true)
    setError('')
    try {
      const auth = await loadAuth()
      if (new URLSearchParams(location.search).get('from') === 'studio') sessionStorage.setItem('brandqr:auth-return', 'studio')
      else sessionStorage.removeItem('brandqr:auth-return')
      const { error } = await auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: new URL('/auth/callback', location.origin).href, scopes: 'openid' },
      })
      if (error) throw error
    } catch {
      setError('Couldn’t open Google sign-in. Try again.')
    } finally {
      setBusy(false)
    }
  }

  async function logOut() {
    setBusy(true)
    setError('')
    try {
      const auth = await loadAuth()
      const { error } = await auth.signOut({ scope: 'local' })
      if (error && (await auth.getSession()).data.session) throw error
      location.replace('/')
    } catch {
      setError('Couldn’t log out. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const name = user?.user_metadata?.full_name
  return <AccountFrame title={title} profile={title === 'Profile'}>
    {user === undefined ? <p role="status">Checking your session…</p> : user ? <>
      <div className="account-profile">
        <div>
          {typeof name === 'string' && name && name !== user.email && <p className="account-name">{name}</p>}
          <p>{user.email}</p>
        </div>
        <button type="button" className="pill account-logout" disabled={busy} onClick={logOut}>
          {busy ? 'Logging out…' : 'Log out'}
        </button>
      </div>
      <WebsiteQrList key={user.id} />
    </> : <>
      <p>{authConfigured ? 'Use your Google account to sign in or create an account.' : 'Google sign-in is unavailable.'}</p>
      {authConfigured && <button type="button" className="google-sign-in" aria-label="Sign in with Google" disabled={busy} onClick={signIn}>
        <img src="/google-sign-in.png" width="180" height="40" alt="" />
      </button>}
    </>}
    {error && <p className="account-error" role="alert">{error}</p>}
  </AccountFrame>
}

function WebsiteQrList() {
  const [codes, setCodes] = useState(null)
  const [error, setError] = useState(false)
  const images = useQrImages(codes)
  useEffect(() => {
    if (location.hash === '#my-qr-codes') document.getElementById('my-qr-codes')?.scrollIntoView()
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    listWebsiteQrs(controller.signal).then(setCodes).catch(() => {
      if (!controller.signal.aborted) setError(true)
    })
    return () => controller.abort()
  }, [])

  return <section className="account-qrs" id="my-qr-codes" aria-labelledby="account-qrs-heading">
    <div className="account-qrs-heading">
      <h2 id="account-qrs-heading">My QR codes</h2>
      <a href="/#/studio">Create QR code</a>
    </div>
    {error ? <p className="account-error" role="alert">Couldn’t load your QR codes. Refresh to try again.</p>
      : !codes ? <p role="status">Loading QR codes…</p>
        : codes.length === 0 ? <p>No QR codes saved yet.</p>
          : <ul className="account-qr-list">{codes.map(qr => <li key={qr.id}>
            <a href={'/profile/qr/' + qr.slug}>
              <QrPreviewImage qr={qr} images={images} />
              <div className="account-qr-info"><strong>{qr.name}</strong><span>{qr.destination_url}</span></div>
            </a>
          </li>)}</ul>}
  </section>
}

function WebsiteQrEditor({ qr, onSaved }) {
  const [destination, setDestination] = useState(qr.destination_url)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const shareLink = qrUrl(qr.slug, 's')

  async function save(event) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    setError('')
    try {
      const { payload } = await import('./qr')
      let next
      try {
        next = payload('Website', destination)
      } catch (validation) {
        setError(validation.message)
        return
      }
      const saved = await updateWebsiteQr(qr.id, next)
      onSaved(saved)
      setDestination(saved.destination_url)
      setMessage('Destination updated. Your QR link is still the same.')
    } catch {
      setError('Couldn’t update the destination. Try again.')
    } finally {
      setBusy(false)
    }
  }

  async function copyShareLink() {
    try {
      await navigator.clipboard.writeText(shareLink)
      setMessage('Share link copied.')
    } catch {
      setMessage('Select the share link to copy it manually.')
    }
  }

  return <>
    <div className="account-qr-link">
      <label htmlFor="qr-share-link">Share link</label>
      <div><input id="qr-share-link" readOnly value={shareLink} />
        <button type="button" className="secondary-pill" onClick={copyShareLink}>Copy link</button></div>
    </div>
    <form className="account-qr-form" onSubmit={save}>
      <label htmlFor="qr-website">Website URL</label>
      <input id="qr-website" inputMode="url" required value={destination} readOnly={busy} aria-invalid={Boolean(error)}
        aria-describedby={error ? 'qr-website-error' : undefined} onChange={event => { setDestination(event.target.value); setError(''); setMessage('') }} />
      <button type="submit" className="pill" disabled={busy || destination === qr.destination_url}>{busy ? 'Saving…' : 'Save destination'}</button>
    </form>
    {error && <p id="qr-website-error" className="account-error" role="alert">{error}</p>}
    {message && <p className="account-qr-status" role="status">{message}</p>}
  </>
}

function WebsiteQrAnalytics({ id }) {
  const [counts, setCounts] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    getQrScanCounts(id, controller.signal).then(data => {
      if (!controller.signal.aborted) setCounts(data)
    }).catch(() => {
      if (!controller.signal.aborted) setError(true)
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [id, refresh])

  const metrics = counts ? [
    ['Total scans', counts.total_scans],
    ['Unique scanners', counts.unique_scanners],
    ['Repeat scans', counts.total_scans - counts.unique_scanners],
  ] : []
  return <section className="account-qrs" aria-labelledby="scan-analytics-heading">
    <div className="account-qrs-heading">
      <h2 id="scan-analytics-heading">Scan analytics</h2>
      <button type="button" className="secondary-pill analytics-refresh" disabled={loading} onClick={() => {
        setLoading(true)
        setError(false)
        setRefresh(value => value + 1)
      }}>{loading ? 'Refreshing…' : 'Refresh'}</button>
    </div>
    {counts && <dl className="account-scan-counts" aria-live="polite" aria-atomic="true">
      {metrics.map(([label, amount]) => <div key={label}><dt>{label}</dt><dd>{Number(amount).toLocaleString()}</dd></div>)}
    </dl>}
    {error && <p className="account-error" role="alert">Couldn’t load the latest scan counts. Try refreshing.</p>}
    <p className="account-scan-note">Unique scanners are estimated by browser.</p>
  </section>
}

export function WebsiteQrPage({ slug }) {
  const [qr, setQr] = useState(undefined)
  const [error, setError] = useState(false)
  const codes = useMemo(() => qr ? [qr] : null, [qr])
  const images = useQrImages(codes)
  useEffect(() => {
    const controller = new AbortController()
    getWebsiteQr(slug, controller.signal).then(setQr).catch(() => {
      if (!controller.signal.aborted) setError(true)
    })
    return () => controller.abort()
  }, [slug])

  return <AccountFrame title={qr?.name || 'Manage QR'} backToProfile profile>
    {error ? <p className="account-error" role="alert">Couldn’t load this QR code. Refresh to try again.</p>
      : qr === undefined ? <p role="status">Loading QR code…</p>
        : qr ? <><QrPreviewImage qr={qr} images={images} detail /><WebsiteQrEditor qr={qr} onSaved={setQr} /><WebsiteQrAnalytics id={qr.id} /></>
          : <p>This QR code isn’t in your account.</p>}
  </AccountFrame>
}

export function AuthCallback() {
  useEffect(() => {
    let active = true
    async function completeSignIn() {
      const code = new URLSearchParams(location.search).get('code')
      const fromStudio = sessionStorage.getItem('brandqr:auth-return') === 'studio'
      sessionStorage.removeItem('brandqr:auth-return')
      try {
        if (authConfigured && code) {
          const auth = await loadAuth()
          const { data } = await auth.exchangeCodeForSession(code)
          if (data.session) {
            if (active) location.replace(fromStudio ? '/#/studio' : '/profile')
            return
          }
        }
      } catch {
        // Return to sign-in so the user can retry the Google flow.
      }
      if (active) location.replace(fromStudio ? '/sign-in?error=google&from=studio' : '/sign-in?error=google')
    }
    void completeSignIn()
    return () => { active = false }
  }, [])

  return <AccountFrame title="Signing in"><p role="status">Completing Google sign-in…</p></AccountFrame>
}
