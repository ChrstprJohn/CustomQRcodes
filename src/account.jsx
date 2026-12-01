import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { ArrowDownToLine, ArrowLeft, ArrowRight, Check, Plus, QrCode, RefreshCw, Repeat2, RotateCcw, ScanLine, Trash2, UserRound, UsersRound, X } from 'lucide-react'
import { authConfigured, loadAuth } from './auth'
import { deleteWebsiteQr, getQrScanCounts, getQrScanHistory, getWebsiteQr, listWebsiteQrs, qrUrl, updateWebsiteQr } from './dynamic-qr'
import { QrPreviewImage, useQrImages } from './qr-preview-image'
import { pricingPlans } from './pricing-plans.js'
import { ProCheckout } from './pro-checkout.jsx'
import { ProfileAvatar, SiteHeader } from './site-header'
import googleIcon from './google-wordmark-icon.png'
import './account.css'

const ScanChart = lazy(() => import('./scan-chart.jsx'))

export function StudioLoading() {
  const actions = <div className="export-actions" aria-hidden="true">
    <button type="button" className="reset-action" disabled><RotateCcw size={17} /> Reset</button>
    <button type="button" className="download" disabled>Create dynamic QR</button>
  </div>
  return <div className="studio-embedded studio-loading">
    <span role="status" className="sr-only">Opening QR editor…</span>
    <div id="studio">
      <div className="workspace" aria-hidden="true">
        <div className="editor">
          <div className="editor-section">
            <h2 className="section-heading"><button type="button" aria-controls="settings-0" disabled>01　Content</button></h2>
            <div id="settings-0"><div className="editor-panel">
              <h2 className="sr-only">Set the destination</h2>
              <div className="field-label">Content type</div><div className="choices studio-loading-input" />
              <div className="field-label">Website URL</div><div className="input-wrap"><input disabled /></div>
              <div className="field-label">QR style</div>
              <div className="style-choices">{['Photo', 'Logo', 'Classic'].map(style => <button type="button" key={style} disabled><span className="style-preview account-loading-line" />{style}</button>)}</div>
            </div></div>
          </div>
          <div className="editor-section">
            <h2 className="section-heading"><button type="button" disabled>02　Image</button></h2>
            <div id="settings-1"><div className="editor-panel">
              <div className="drop" data-has-art="false"><div className="drop-action"><span className="account-loading-line" /></div></div>
              <div className="choices format-choices studio-loading-input" />
            </div></div>
          </div>
        </div>
        <div className="preview">
          <div className="preview-header"><h2>Live preview</h2><span className="status" data-neutral="true">Enter content</span></div>
          <div className="preview-field"><div className="preview-stack"><div className="qr-stage" data-placeholder><span className="empty" /></div></div></div>
        </div>
        <div className="export-deck">{actions}</div>
      </div>
    </div>
    {actions}
  </div>
}

function AccountFrame({ title, children, section, qrDetail = false, qrEditor = false, headingOutside = false, loading = false, action }) {
  const contentRef = useRef(null)
  const wasLoading = useRef(loading)
  useGSAP(() => {
    if (wasLoading.current && !loading && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.fromTo(contentRef.current, { opacity: .65 }, { opacity: 1, duration: .22, ease: 'power2.out', clearProps: 'opacity' })
    }
    wasLoading.current = loading
  }, { scope: contentRef, dependencies: [loading], revertOnUpdate: true })

  const isProfile = section === 'profile'
  const signingIn = !section && title === 'Sign in'
  const heading = action ? <div className="account-heading"><h1>{title}</h1>{action}</div> : <h1 className={qrEditor || isProfile ? 'sr-only' : undefined}>
    {loading ? <><span className="sr-only">{title}</span><span className="account-loading-line account-loading-title" aria-hidden="true" /></> : title}
  </h1>
  const content = <div ref={contentRef} className={qrEditor ? 'account-content account-content-editor' : section === 'qr' && !qrDetail ? 'account-content account-content-collection' : 'account-content'}>
    {signingIn && <p className="account-sign-in-brand site-wordmark">BrandQR</p>}
    {!isProfile && !headingOutside && heading}
    {children}
  </div>

  return <main className={section || signingIn ? 'account-page account-page-with-nav' : 'account-page'}>
    {(section || signingIn) && <SiteHeader accountSection={section} linkToHome={signingIn} />}
    {!section && !signingIn && <div className="account-standalone-back">
      <a className="back-link" href="/" aria-label="Back to BrandQR">
        <ArrowLeft size={18} aria-hidden="true" /> Back
      </a>
    </div>}
    {section ? <div className="account-layout">
      <aside className="account-sidebar">
        <nav className="account-nav" aria-label="Account">
          <a href="/profile/qr" aria-current={section === 'qr' ? (qrDetail ? 'location' : 'page') : undefined}>
            <span className="account-nav-icon account-nav-icon-qr" aria-hidden="true"><QrCode size={17} /></span> My QR codes
          </a>
          <a href="/profile" aria-current={section === 'profile' ? 'page' : undefined}>
            <span className="account-nav-icon account-nav-icon-profile" aria-hidden="true"><UserRound size={17} /></span> Account
          </a>
        </nav>
      </aside>
      {isProfile ? <div className="account-profile-content">{heading}{content}</div> :
        qrDetail ? <div className="account-detail-content">
          <div className="account-detail-actions">
            <a className="back-link" href="/profile/qr" aria-label="Back to My QR codes">
              <ArrowLeft size={18} aria-hidden="true" /> Back
            </a>
          </div>
          {headingOutside && <div className="account-detail-heading">{heading}</div>}
          {content}
        </div> : content}
    </div> : signingIn ? <div className="account-sign-in-layout">
      <a className="back-link" href="/" aria-label="Back to BrandQR"><ArrowLeft size={18} aria-hidden="true" /> Back</a>
      {content}
    </div> : content}
  </main>
}

export function AccountPage({ title, user, authFailed, qrList = false, qrCreate = false, children }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(authFailed ? 'Google sign-in didn’t finish. Try again.' : '')

  async function signIn() {
    setBusy(true)
    setError('')
    try {
      const auth = await loadAuth()
      const from = new URLSearchParams(location.search).get('from')
      if (qrCreate || from === 'qr-create') sessionStorage.setItem('brandqr:auth-return', 'qr-create')
      else if (qrList || from === 'qr-list') sessionStorage.setItem('brandqr:auth-return', 'qr-list')
      else if (from === 'studio') sessionStorage.setItem('brandqr:auth-return', 'studio')
      else if (from === 'pricing') sessionStorage.setItem('brandqr:auth-return', 'pricing')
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

  const createAction = <a className="pill account-qr-create" href="/profile/qr/new"><Plus size={16} aria-hidden="true" /> Create QR code</a>
  if (user === undefined && qrList) return <AccountFrame title={title} section="qr" action={createAction}>
    <WebsiteQrSkeleton />
  </AccountFrame>
  if (user === undefined && !qrCreate && title !== 'Sign in') return <AccountFrame title={title} section="profile">
    <p role="status">Checking your session…</p>
  </AccountFrame>

  if (user !== null && qrCreate) return <AccountFrame title={title} section="qr" qrDetail qrEditor>
    {children}
  </AccountFrame>
  if (user && qrList) return <AccountFrame title={title} section="qr"
    action={createAction}>
    <WebsiteQrList key={user.id} />
  </AccountFrame>

  const name = [user?.user_metadata?.full_name, user?.user_metadata?.name]
    .find(value => typeof value === 'string' && value.trim() && value.trim() !== user?.email)?.trim()
  return <AccountFrame title={title} section={user ? 'profile' : undefined}>
    {user === undefined ? <p role="status">Checking your session…</p> : user ?
      <div className="account-profile">
        <div className="account-profile-identity">
          <ProfileAvatar user={user} className="account-profile-avatar" />
          <span className="profile-plan-pill">Free plan</span>
          <h2>{name || user.email || 'Your account'}</h2>
          {name && user.email && <p>{user.email}</p>}
        </div>
        <section className="account-plans" aria-labelledby="account-plan-title">
          <h2 id="account-plan-title">Plans</h2>
          <div className="account-plan-grid">
            {pricingPlans.map(plan => {
              const current = plan.id === 'plan-free'
              const pro = plan.id === 'plan-pro'
              const content = <>
                <span className="account-plan-heading">
                  <strong>{plan.name}</strong>
                  <span className="account-plan-status">{current ? 'Current plan' : pro ? 'Preview checkout' : 'Planned'}</span>
                </span>
                <span className="account-plan-price">{plan.price}{plan.period && <small>{plan.period}</small>}</span>
                {current ? <Check size={16} aria-hidden="true" /> : <ArrowRight size={16} aria-hidden="true" />}
              </>
              if (pro) return <ProCheckout key={plan.id} plan={plan} className="account-plan">{content}</ProCheckout>
              const Plan = current ? 'div' : 'a'
              return <Plan className="account-plan" key={plan.id} href={current ? undefined : '/#' + plan.id} aria-current={current || undefined}>{content}</Plan>
            })}
          </div>
        </section>
      </div>
    : <div className="account-sign-in">
      {authConfigured && <p>Manage your QR codes and track scans.</p>}
      {authConfigured ? <button type="button" className="google-sign-in" disabled={busy} onClick={signIn}>
        <img src={googleIcon} width="22" height="22" alt="" />
        <span>{busy ? 'Opening Google…' : 'Continue with Google'}</span>
      </button> : <p>Google sign-in is unavailable.</p>}
    </div>}
    {error && <p className="account-error" role="alert">{error}</p>}
  </AccountFrame>
}

const qrSkeletonCountKey = 'brandqr:qr-skeleton-count'

function WebsiteQrSkeleton() {
  const [count] = useState(() => {
    try {
      return Math.max(1, Math.min(5, Number(sessionStorage.getItem(qrSkeletonCountKey) ?? 5) || 1))
    } catch {
      return 5
    }
  })
  return <div role="status">
    <span className="sr-only">Loading QR codes…</span>
    <ul className="account-qr-list account-qr-skeleton" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => <li key={index}>
        <div className="account-qr-card-content">
          <div className="account-qr-preview" data-loading />
          <div className="account-qr-info">
            <strong className="account-qr-skeleton-line" />
            <span className="account-qr-destination account-qr-skeleton-line" />
          </div>
        </div>
        <div className="account-qr-actions"><span className="account-qr-action" /><span className="account-qr-action" /></div>
      </li>)}
    </ul>
  </div>
}

function WebsiteQrList() {
  const [codes, setCodes] = useState(null)
  const [error, setError] = useState(false)
  const [preview, setPreview] = useState(null)
  const dialog = useRef(null)
  const images = useQrImages(codes)
  useEffect(() => {
    const controller = new AbortController()
    listWebsiteQrs(controller.signal).then(rows => {
      if (controller.signal.aborted) return
      setCodes(rows)
      try {
        sessionStorage.setItem(qrSkeletonCountKey, String(Math.min(5, rows.length)))
      } catch {
        // Skeletons still use the default count without tab storage.
      }
    }).catch(() => {
      if (!controller.signal.aborted) setError(true)
    })
    return () => controller.abort()
  }, [])

  return error ? <p className="account-error" role="alert">Couldn’t load your QR codes. Refresh to try again.</p>
      : !codes ? <WebsiteQrSkeleton />
        : codes.length === 0 ? <p>No QR codes saved yet.</p>
          : <><ul className="account-qr-list">{codes.map(qr => {
            const name = destinationHostname(qr.destination_url)
            const letters = Array.from(name)
            const split = Math.max(Math.ceil(letters.length / 2), letters.length - 8)
            return <li key={qr.id}>
              <div className="account-qr-card-content">
                <button type="button" className="account-qr-preview-trigger"
                  onPointerMove={event => {
                    if (event.pointerType !== 'mouse') return
                    const { left, top } = event.currentTarget.getBoundingClientRect()
                    event.currentTarget.style.setProperty('--qr-pointer-x', (event.clientX - left) + 'px')
                    event.currentTarget.style.setProperty('--qr-pointer-y', (event.clientY - top) + 'px')
                  }}
                  aria-label={'Preview QR for ' + qr.destination_url} aria-haspopup="dialog" onClick={() => {
                    setPreview(qr)
                    dialog.current.showModal()
                  }}>
                  <QrPreviewImage qr={qr} images={images} />
                  <span className="account-qr-view-cursor" aria-hidden="true">View</span>
                </button>
                <div className="account-qr-info">
                  <strong>
                    <span className="sr-only">{name}</span>
                    <span className="account-qr-name" aria-hidden="true">
                      <span>{letters.slice(0, split).join('')}</span><span>{letters.slice(split).join('')}</span>
                    </span>
                  </strong>
                  <span className="account-qr-destination" title={qr.destination_url}>{qr.destination_url}</span>
                </div>
              </div>
              <div className="account-qr-actions">
                <a className="account-qr-action" href={'/profile/qr/' + qr.slug} aria-label={'Manage QR for ' + qr.destination_url}>Manage</a>
                <a className="account-qr-action" href={'/profile/qr/' + qr.slug + '/analytics'} aria-label={'Analytics for ' + qr.destination_url}>Analytics</a>
              </div>
            </li>
          })}</ul>
          <WebsiteQrPreviewDialog dialog={dialog} qr={preview} images={images} onClose={() => setPreview(null)} /></>
}

function WebsiteQrPreviewDialog({ dialog, qr, images, onClose }) {
  return <dialog className="account-qr-dialog" ref={dialog} aria-labelledby="account-qr-preview-title" onClose={onClose}>
    <div className="account-qr-dialog-heading">
      <h2 id="account-qr-preview-title">QR preview</h2>
      <button type="button" autoFocus aria-label="Close QR preview" onClick={() => dialog.current.close()}><X size={20} aria-hidden="true" /></button>
    </div>
    {qr && <div className="account-qr-dialog-body">
      <QrPreviewImage key={qr.id} qr={qr} images={images} detail
        caption={<p className="account-qr-dialog-destination">{qr.destination_url}</p>} />
    </div>}
  </dialog>
}

function destinationHostname(destination) {
  try {
    return new URL(destination).hostname.replace(/^www\./, '')
  } catch {
    return destination
  }
}

function WebsiteQrEditor({ qr, images, onSaved }) {
  const dialog = useRef(null)
  const deleteDialog = useRef(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [destination, setDestination] = useState(qr?.destination_url ?? '')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(false)
  const shareLink = qr ? qrUrl(qr.slug, 's') : ''

  async function remove(event) {
    event.preventDefault()
    if (!qr || deleting || confirmation.trim() !== 'DELETE') return
    setDeleting(true)
    setDeleteError(false)
    try {
      await deleteWebsiteQr(qr, confirmation.trim())
      if (deleteDialog.current) {
        deleteDialog.current.close()
        history.replaceState(history.state, '', '/profile/qr')
        window.dispatchEvent(new PopStateEvent('popstate'))
      }
    } catch {
      setDeleteError(true)
    } finally {
      setDeleting(false)
    }
  }

  async function save(event) {
    event.preventDefault()
    if (!qr) return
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
      setMessage('Website URL updated.')
    } catch {
      setError('Couldn’t update the website URL. Try again.')
    } finally {
      setBusy(false)
    }
  }

  async function copyLink(value, label) {
    try {
      await navigator.clipboard.writeText(value)
      setMessage(label + ' copied.')
    } catch {
      setMessage('Select the link to copy it manually.')
    }
  }

  const renderLayout = ({ preview, download }) => <div className="account-managed-qr" aria-busy={!qr} inert={!qr}>
    <div className="account-managed-preview">{preview}</div>
    <section className="account-qr-settings" aria-labelledby="account-qr-details">
      <header className="account-qr-settings-heading">
        <h2 id="account-qr-details">QR details</h2>
        <button type="button" className="account-delete-trigger" aria-haspopup="dialog" disabled={!qr || busy} onClick={() => deleteDialog.current.showModal()}>
          <Trash2 size={16} aria-hidden="true" /> Delete QR
        </button>
      </header>
      <form className="account-qr-form" onSubmit={save}>
        <div className="account-qr-fields">
          <div className="account-qr-field">
            <label htmlFor="qr-share-link">Share link</label>
            <div className="account-qr-input-row">
              <input id="qr-share-link" readOnly value={shareLink} />
              <button type="button" className="secondary-pill" aria-label="Copy share link" onClick={() => copyLink(shareLink, 'Share link')}>Copy</button>
            </div>
          </div>
          <div className="account-qr-field">
            <label htmlFor="qr-website">Website URL</label>
            <div className="account-qr-input-row">
              <input id="qr-website" inputMode="url" required value={destination} readOnly={busy} aria-invalid={Boolean(error)}
                aria-describedby={error ? 'qr-website-error' : undefined} onChange={event => { setDestination(event.target.value); setError(''); setMessage('') }} />
              <button type="button" className="secondary-pill" aria-label="Copy website URL" disabled={!destination.trim()}
                onClick={() => copyLink(destination.trim(), 'Website URL')}>Copy</button>
            </div>
          </div>
        </div>
        <div className="account-qr-form-actions">
          <div>
            {error && <p id="qr-website-error" className="account-error" role="alert">{error}</p>}
            {message && <p role="status">{message}</p>}
          </div>
          <div className="account-managed-actions">
            {download || <button type="button" className="secondary-pill account-qr-download" disabled><ArrowDownToLine size={16} aria-hidden="true" /> Download PNG</button>}
            <button type="submit" className="pill" disabled={!qr || busy || destination === qr.destination_url}>{busy ? 'Saving…' : 'Save changes'}</button>
          </div>
        </div>
      </form>
    </section>
    <WebsiteQrPreviewDialog dialog={dialog} qr={previewOpen ? qr : null} images={images} onClose={() => setPreviewOpen(false)} />
    <dialog ref={deleteDialog} className="reset-dialog account-delete-dialog" aria-labelledby="delete-qr-title" aria-describedby="delete-qr-warning"
      onCancel={event => { if (deleting) event.preventDefault() }}
      onClose={() => { setConfirmation(''); setDeleteError(false) }}>
      <h2 id="delete-qr-title">Delete this QR code?</h2>
      <p id="delete-qr-warning">Its scan and share links will stop working. Its artwork, previews, and scan history will be permanently deleted.</p>
      <form onSubmit={remove} aria-busy={deleting}>
        <label htmlFor="delete-qr-confirmation">Type <strong>DELETE</strong> to confirm</label>
        <input id="delete-qr-confirmation" autoComplete="off" spellCheck={false} readOnly={deleting} value={confirmation}
          onChange={event => setConfirmation(event.target.value)} />
        {deleteError && <p className="account-error" role="alert">Deletion couldn’t finish. Try again to complete it.</p>}
        <div className="account-delete-actions">
          <button type="button" className="secondary-pill" autoFocus disabled={deleting} onClick={() => deleteDialog.current.close()}>Cancel</button>
          <button type="submit" className="pill account-delete-confirm" disabled={deleting || confirmation.trim() !== 'DELETE'}>{deleting ? 'Deleting…' : 'Delete QR'}</button>
        </div>
      </form>
    </dialog>
  </div>

  if (!qr) return renderLayout({ preview: <span className="account-qr-preview account-qr-preview-large" data-loading /> })
  return <QrPreviewImage qr={qr} images={images} detail onPreview={() => {
    setPreviewOpen(true)
    dialog.current.showModal()
  }} renderLayout={renderLayout} />
}

function WebsiteQrAnalytics({ id }) {
  const [counts, setCounts] = useState(null)
  const [history, setHistory] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [historyError, setHistoryError] = useState(false)
  const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    const countsRequest = getQrScanCounts(id, controller.signal).then(data => {
      if (!controller.signal.aborted) setCounts(data)
    }).catch(() => {
      if (!controller.signal.aborted) setError(true)
    })
    const historyRequest = getQrScanHistory(id, controller.signal).then(data => {
      if (!controller.signal.aborted) setHistory(data)
    }).catch(() => {
      if (!controller.signal.aborted) setHistoryError(true)
    })
    Promise.all([countsRequest, historyRequest]).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [id, refresh])

  const metrics = [
    ['Total scans', counts?.total_scans, ScanLine],
    ['Unique scans', counts?.unique_scanners, UsersRound],
    ['Repeat scans', counts ? Number(counts.total_scans) - Number(counts.unique_scanners) : undefined, Repeat2],
  ]
  const weeklyTotal = history?.reduce((total, point) => total + point.scans, 0)
  return <div className="account-qr-analytics">
    {(counts || loading) && <section aria-label="All-time scan counts" aria-busy={!counts}>
      <dl className="account-scan-counts" aria-live="polite" aria-atomic="true">
        {metrics.map(([label, amount, Icon]) => <div key={label}>
          <dt><span>{label}</span><Icon size={16} aria-hidden="true" /></dt>
          <dd>{amount === undefined ? <span className="account-loading-line" aria-hidden="true" /> : Number(amount).toLocaleString()}</dd>
        </div>)}
      </dl>
    </section>}
    {error && <p className="account-error" role="alert">Couldn’t refresh all-time counts.</p>}
    <section className="account-scan-card" aria-labelledby="scan-analytics-heading">
      <header className="account-scan-heading">
        <h2 id="scan-analytics-heading">Last 7 days</h2>
        <button type="button" className="secondary-pill analytics-refresh" aria-label="Refresh scan analytics" title="Refresh scan analytics"
          aria-busy={loading} disabled={loading} onClick={() => {
            setLoading(true)
            setError(false)
            setHistoryError(false)
            setRefresh(value => value + 1)
          }}><RefreshCw size={16} aria-hidden="true" /></button>
      </header>
      {(weeklyTotal !== undefined || loading) && <p className="account-scan-total" aria-live="polite">
        <strong>{weeklyTotal === undefined ? <span className="account-loading-line" aria-hidden="true" /> : weeklyTotal.toLocaleString()}</strong> {weeklyTotal === undefined ? null : weeklyTotal === 1 ? 'scan' : 'scans'}
      </p>}
      {historyError && <p className="account-error" role="alert">Couldn’t refresh recent scans.</p>}
      {history && <Suspense fallback={<div className="account-scan-chart account-scan-chart-loading" role="status" aria-label="Loading scan chart" />}>
        <ScanChart data={history} />
      </Suspense>}
      {loading && weeklyTotal === undefined && !historyError && <div className="account-scan-chart account-scan-chart-loading" role="status" aria-label="Loading scan history" />}
    </section>
  </div>
}

export function WebsiteQrPage({ slug, analytics = false, waitingForSession = false }) {
  const [qr, setQr] = useState(undefined)
  const [error, setError] = useState(false)
  const codes = useMemo(() => qr && !analytics ? [qr] : null, [qr, analytics])
  const images = useQrImages(codes)
  useEffect(() => {
    if (waitingForSession) return
    const controller = new AbortController()
    getWebsiteQr(slug, controller.signal).then(setQr).catch(() => {
      if (!controller.signal.aborted) setError(true)
    })
    return () => controller.abort()
  }, [slug, waitingForSession])

  return <AccountFrame title={qr?.name || (analytics ? 'QR analytics' : 'Manage QR')} section="qr" qrDetail headingOutside loading={qr === undefined && !error}>
    {error ? <p className="account-error" role="alert">Couldn’t load this QR code. Refresh to try again.</p>
      : qr !== null ? <>
          {qr === undefined && <span className="sr-only" role="status">Loading QR code…</span>}
          {analytics ? <WebsiteQrAnalytics id={qr?.id} /> : <WebsiteQrEditor key={qr?.id ?? 'loading'} qr={qr} images={images} onSaved={setQr} />}
        </>
          : <p>This QR code isn’t in your account.</p>}
  </AccountFrame>
}

export function AuthCallback() {
  useEffect(() => {
    let active = true
    async function completeSignIn() {
      const code = new URLSearchParams(location.search).get('code')
      const from = sessionStorage.getItem('brandqr:auth-return')
      const destinations = new Map([['studio', '/profile/qr/new'], ['qr-list', '/profile/qr'], ['qr-create', '/profile/qr/new'], ['pricing', '/#pricing']])
      const destination = destinations.get(from) ?? '/profile'
      const retry = new URLSearchParams({ error: 'google' })
      if (destinations.has(from)) retry.set('from', from)
      sessionStorage.removeItem('brandqr:auth-return')
      try {
        if (authConfigured && code) {
          const auth = await loadAuth()
          const { data } = await auth.exchangeCodeForSession(code)
          if (data.session) {
            if (active) location.replace(destination)
            return
          }
        }
      } catch {
        // Return to sign-in so the user can retry the Google flow.
      }
      if (active) location.replace('/sign-in?' + retry)
    }
    void completeSignIn()
    return () => { active = false }
  }, [])

  return <AccountFrame title="Signing in"><p role="status">Completing Google sign-in…</p></AccountFrame>
}
