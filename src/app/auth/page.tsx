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

// Google refuses to sign in inside apps' built-in browsers ("disallowed_useragent"),
// so visitors arriving from a LinkedIn or Instagram post could never get past here.
const IN_APP: [RegExp, string][] = [
  [/LinkedInApp/i, 'LinkedIn'],
  [/TikTok|BytedanceWebview/i, 'TikTok'],
  [/Instagram/i, 'Instagram'],
  [/FBAN|FBAV|FB_IAB/i, 'Facebook'],
  [/MicroMessenger/i, 'WeChat'],
  [/Snapchat/i, 'Snapchat'],
  [/\bLine\//i, 'LINE'],
  [/; wv\)/i, 'this app'],
]

function inAppBrowser(ua: string): string | null {
  return IN_APP.find(([re]) => re.test(ua))?.[1] ?? null
}

const ERRORS: Record<SignInError, string> = {
  cancelled: 'Google sign-in was cancelled. You can try again or continue practising as a guest.',
  storage: 'Open this link in a regular browser window with site storage enabled, then try again.',
  'popup-blocked':
    'Your browser blocked the Google sign-in window. Allow pop-ups for jsprep.pro, then try again.',
  network: 'Couldn’t reach Google. Check your connection and try again.',
  other: 'Sign-in didn’t work. Try again, or open jsprep.pro in Chrome or Safari.',
}

export default function AuthPage() {
  const { user, loading, signInWithGoogle } = useAuth()
  const router = useRouter()
  const [invited, setInvited] = useState(false)
  const [inApp, setInApp] = useState<{ app: string; android: boolean } | null>(null)
  const [error, setError] = useState<SignInError | null>(null)
  const [busy, setBusy] = useState(false)
  // null until tried; false means the browser refused to copy.
  const [copied, setCopied] = useState<boolean | null>(null)

  const [returnLink, setReturnLink] = useState('')
  useEffect(() => {
    const url = new URL(window.location.href)
    const direct = url.searchParams.get('ref')
    const invite = direct && /^[a-z0-9]{8}$/i.test(direct) ? direct : pendingInviteCode()
    setInvited(!!invite)
    if (invite) url.searchParams.set('ref', invite)
    setReturnLink(url.href)
    const app = inAppBrowser(navigator.userAgent)
    if (app) {
      setInApp({ app, android: /Android/i.test(navigator.userAgent) })
      track('in_app_browser_seen', { app })
    }
  }, [])
  useEffect(() => {
    if (loading || !user) return
    // Only follow same-site paths, so this can't redirect to another website.
    const next = new URLSearchParams(window.location.search).get('next')
    router.push(next && /^\/(?!\/)/.test(next) ? next : '/dashboard')
  }, [user, loading, router])

  async function onGoogle() {
    if (busy || user || inApp) return
    setError(null)
    setBusy(true)
    try {
      setError(await signInWithGoogle())
    } catch {
      setError('other')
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
      setCopied(ok)
    } finally {
      field.remove()
    }
  }

  const showHandoff = inApp || error === 'storage' || error === 'popup-blocked'
  const browser = inApp?.android ? 'Chrome' : 'Safari or Chrome'
  return (
    <main css={S.page}>
      <div css={S.glow} />
      <div css={S.container}>
        <div css={S.box}>
          <div css={S.logo}>JS</div>
          <h1 css={S.title}>Welcome to JSPrep Pro</h1>
          <p css={S.subtitle}>Continue with Google to sign in or create a free account. It saves your progress, keeps your streak and gets you AI feedback on your answers.</p>
          {invited && (
            <div css={S.inviteNote}>
              <Gift size={16} aria-hidden="true" />
              <p>
                Your friend&apos;s invite is saved. New here? Continuing with Google
                creates your free account; there&apos;s no separate sign-up. Finish
                one Interview Sprint and you both get 2 weeks of Pro.
              </p>
            </div>
          )}
          {!inApp && (
            <button type="button" css={S.googleBtn} data-track="google_sign_in" onClick={onGoogle}
              disabled={busy || !returnLink || !!user}>
              <Chrome size={18} /> {busy || user ? 'Waiting for Google…' : error ? 'Try Google again' : 'Continue with Google'}
            </button>
          )}
          {error && !inApp && <p css={S.errorNote} role="alert">{ERRORS[error]}</p>}
          {showHandoff && (
            <div css={S.warnNote} role="status">
              <TriangleAlert size={16} aria-hidden="true" />
              <div css={{ minWidth: 0 }}>
                <p>
                  {inApp && `Google sign-in may be blocked inside ${inApp.app}. `}
                  Open this page in {browser} using the browser menu, or copy the link and paste it there.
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
          {(error || inApp) && <p><Link className="link" href="/sprint">Practise without an account</Link></p>}
          <p css={S.legal}>By signing in, you agree to our <Link href="/terms" style={{ textDecoration: 'underline' }}>Terms of Service</Link> and <Link href="/privacy" style={{ textDecoration: 'underline' }}>Privacy Policy</Link>.</p>
        </div>
      </div>
    </main>
  )
}
