/** @jsxImportSource @emotion/react */
'use client'
import { useAuth, type SignInError } from '@/hooks/useAuth'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Chrome, Gift, TriangleAlert } from 'lucide-react'
import { pendingInviteCode } from '@/lib/rewardsClient'
import { track } from '@/lib/analytics'
import Link from 'next/link'
import * as S from './styles'
import { handoffLink, inAppBrowser, returnPath } from '@/lib/authNavigation'
import type { EmailMode } from '@/lib/emailAuth'

const ERRORS: Record<SignInError, string> = {
  cancelled: 'Google sign-in was cancelled. You can try again or continue practising as a guest.',
  storage: 'Open this link in a regular browser window with site storage enabled, then try again.',
  'popup-blocked':
    'Your browser blocked the Google sign-in window. Allow pop-ups for jsprep.pro, then try again.',
  network: 'Couldn’t reach Google. Check your connection and try again.',
  other: 'Sign-in didn’t work. Try again, or open jsprep.pro in Chrome or Safari.',
}

export default function AuthPage() {
  const { user, loading, signInWithGoogle, emailAuth } = useAuth()
  const router = useRouter()
  const [invited, setInvited] = useState(false)
  const [inApp, setInApp] = useState<{ app: string; android: boolean } | null>(null)
  const [error, setError] = useState<SignInError | null>(null)
  const [mode, setMode] = useState<EmailMode | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  // null until tried; false means the browser refused to copy.
  const [copied, setCopied] = useState<boolean | null>(null)

  const [returnLink, setReturnLink] = useState('')
  useEffect(() => {
    const url = handoffLink(window.location.href, pendingInviteCode())
    setInvited(url.searchParams.has('ref'))
    setReturnLink(url.href)
    const app = inAppBrowser(navigator.userAgent)
    if (app) {
      setMode('login')
      setInApp({ app, android: /Android/i.test(navigator.userAgent) })
      track('in_app_browser_seen', { app })
    }
  }, [])
  useEffect(() => {
    if (loading || busy || !user) return
    // Only follow same-site paths, so this can't redirect to another website.
    const next = new URLSearchParams(window.location.search).get('next')
    router.replace(returnPath(next))
  }, [user, loading, router, busy])

  async function onGoogle() {
    if (busy || user || inApp) return
    setError(null)
    setNotice(null)
    setBusy(true)
    try {
      const outcome = await signInWithGoogle()
      setError(outcome)
      if (outcome && outcome !== 'cancelled') setMode('login')
    } catch {
      setError('other')
      setMode('login')
    } finally {
      setBusy(false)
    }
  }

  function choose(next: EmailMode) {
    setMode(next)
    setNotice(null)
  }

  async function submitEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || user || !mode) return
    const fields = new FormData(event.currentTarget)
    setBusy(true)
    setNotice(null)
    try {
      setNotice(await emailAuth(mode, String(fields.get('email')), String(fields.get('password') ?? '')))
    } catch {
      setNotice('Please try again or open this page in your browser.')
    } finally {
      setBusy(false)
    }
  }

  async function copyLink() {
    const url = returnLink
    try {
      await navigator.clipboard.writeText(url)
      track('auth_link_copied', { method: 'clipboard' })
      setCopied(true)
      return
    } catch {
      // Some in-app browsers block the Clipboard API; fall back to the old way.
    }
    const field = document.createElement('textarea')
    field.value = url
    field.setAttribute('readonly', '')
    field.style.position = 'fixed'
    field.style.opacity = '0'
    document.body.appendChild(field)
    field.select()
    try {
      const ok = document.execCommand('copy')
      if (ok) track('auth_link_copied', { method: 'selection' })
      setCopied(!!ok)
    } catch {
      setCopied(false)
    } finally {
      field.remove()
    }
  }

  const showHandoff = !!inApp || (!!error && error !== 'cancelled')
  const browser = inApp?.android ? 'Chrome' : 'Safari or Chrome'
  return (
    <main css={S.page}>
      <div css={S.glow} />
      <div css={S.container}>
        <div css={S.box}>
          <div css={S.logo}>JS</div>
          <h1 css={S.title}>Welcome to JSPrep Pro</h1>
          <p css={S.subtitle}>Sign in or create a free account to save your progress, keep your streak and get AI feedback.</p>
          {invited && (
            <div css={S.inviteNote}>
              <Gift size={16} aria-hidden="true" />
              <p>
                Your friend&apos;s invite is attached. Create a free account and finish
                one Interview Sprint to get 2 weeks of Pro for both of you.
              </p>
            </div>
          )}
          {!inApp && (
            <button type="button" css={S.googleBtn} data-track="google_sign_in" onClick={onGoogle}
              disabled={loading || busy || !returnLink || !!user}>
              <Chrome size={18} /> {busy || user ? 'Signing in…' : error ? 'Try Google again' : 'Continue with Google'}
            </button>
          )}
          {error && !inApp && <p css={S.errorNote} role="alert">{ERRORS[error]}</p>}
          {!mode && !inApp && (
            <div css={S.emailActions}>
              <button type="button" className="link" disabled={busy || !returnLink} onClick={() => choose('login')}>Sign in with email</button>
              <button type="button" className="link" disabled={busy || !returnLink} onClick={() => choose('register')}>Create an account with email</button>
            </div>
          )}
          {showHandoff && (
            <div css={S.warnNote} role="status">
              <TriangleAlert size={16} aria-hidden="true" />
              <div css={{ minWidth: 0 }}>
                <p>
                  {inApp && `Google sign-in may be blocked inside ${inApp.app}. `}
                  Use email below. To use Google, open this page in {browser} using the browser menu, or copy the link and paste it there.
                </p>
                <div css={S.noteActions}>
                  <button type="button" css={S.noteBtn} onClick={copyLink}>
                    {copied ? 'Link copied' : 'Copy sign-in link'}
                  </button>
                </div>
                {copied === false && (
                  <label>
                    Select and copy your sign-in link
                    <input readOnly value={returnLink} onFocus={e => e.currentTarget.select()}
                      css={{ width: '100%', fontSize: '1rem', marginTop: 6 }} />
                  </label>
                )}
              </div>
            </div>
          )}
          {mode && (
            <form onSubmit={submitEmail} method="post" css={S.emailForm} data-clarity-mask="true" data-no-track>
              <h2>{mode === 'register' ? 'Create a free account' : mode === 'reset' ? 'Reset password' : 'Sign in with email'}</h2>
              <label>Email address
                <input type="email" name="email" required autoComplete="email" autoCapitalize="none" />
              </label>
              {mode !== 'reset' && (
                <label>Password
                  <input key={mode} name="password" type="password" required
                    minLength={mode === 'register' ? 8 : undefined}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'} />
                  {mode === 'register' && <small>Use at least 8 characters.</small>}
                </label>
              )}
              {notice && <p role="status">{notice}</p>}
              <button className="btn btn--primary" type="submit" disabled={busy || loading || !!user}>
                {busy ? 'Please wait…' : mode === 'register' ? 'Create account' : mode === 'reset' ? 'Send reset link' : 'Sign in'}
              </button>
              <div css={S.emailActions}>
                {mode !== 'login' && <button type="button" className="link" disabled={busy} onClick={() => choose('login')}>Sign in with email</button>}
                {mode === 'login' && <>
                  <button type="button" className="link" disabled={busy} onClick={() => choose('register')}>Create a free account</button>
                  <button type="button" className="link" disabled={busy} onClick={() => choose('reset')}>Forgot password?</button>
                </>}
              </div>
            </form>
          )}
          {(error || inApp) && <p><Link className="link" href="/sprint">Practise without an account</Link></p>}
          <p css={S.legal}>By signing in or creating an account, you agree to our <Link href="/terms" style={{ textDecoration: 'underline' }}>Terms of Service</Link> and <Link href="/privacy" style={{ textDecoration: 'underline' }}>Privacy Policy</Link>.</p>
        </div>
      </div>
    </main>
  )
}
