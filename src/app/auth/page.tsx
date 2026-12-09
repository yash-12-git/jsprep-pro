/** @jsxImportSource @emotion/react */
'use client'
import { useAuth, type SignInError } from '@/hooks/useAuth'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Chrome, Gift, TriangleAlert } from 'lucide-react'
import { hasPendingInvite } from '@/lib/rewardsClient'
import { track } from '@/lib/analytics'
import Link from 'next/link'
import * as S from './styles'

// Google refuses to sign in inside apps' built-in browsers ("disallowed_useragent"),
// so visitors arriving from a LinkedIn or Instagram post could never get past here.
const IN_APP: [RegExp, string][] = [
  [/LinkedInApp/i, 'LinkedIn'],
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

  useEffect(() => setInvited(hasPendingInvite()), [])
  useEffect(() => {
    const app = inAppBrowser(navigator.userAgent)
    if (!app) return
    setInApp({ app, android: /Android/i.test(navigator.userAgent) })
    track('in_app_browser_seen', { app })
  }, [])
  useEffect(() => {
    if (loading || !user) return
    // Only follow same-site paths, so this can't redirect to another website.
    const next = new URLSearchParams(window.location.search).get('next')
    router.push(next && /^\/(?!\/)/.test(next) ? next : '/dashboard')
  }, [user, loading, router])

  async function onGoogle() {
    setError(null)
    setBusy(true)
    setError(await signInWithGoogle())
    setBusy(false)
  }

  async function copyLink() {
    const url = window.location.href
    try {
      await navigator.clipboard.writeText(url)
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
      setCopied(document.execCommand('copy'))
    } finally {
      field.remove()
    }
  }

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
          {inApp ? (
            <div css={S.warnNote} role="status">
              <TriangleAlert size={16} aria-hidden="true" />
              <div>
                <p>
                  Google sign-in doesn&apos;t work inside {inApp.app}&apos;s built-in
                  browser. Copy the link and open it in{' '}
                  {inApp.android ? 'Chrome' : 'Safari or Chrome'} to sign in.
                </p>
                {/* An intent:// "Open in Chrome" link was tried here, but LinkedIn's
                    browser loads it as a page and shows an error, and its ⋮ menu
                    has no "Open in browser". Copying the link is the one route
                    that works in every in-app browser. */}
                <p css={S.hint}>
                  {copied === false
                    ? 'Couldn’t copy automatically. Press and hold jsprep.pro/auth to copy it.'
                    : copied
                      ? `Now open ${inApp.android ? 'Chrome' : 'Safari or Chrome'}, paste it into the address bar and sign in.`
                      : 'jsprep.pro/auth'}
                </p>
                <div css={S.noteActions}>
                  <button type="button" css={S.noteBtn} onClick={copyLink}>
                    {copied ? 'Link copied' : 'Copy link'}
                  </button>
                  <Link css={S.noteBtn} href="/sprint">
                    Practise without an account
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <button css={S.googleBtn} onClick={onGoogle} disabled={busy}>
              <Chrome size={18} /> {busy ? 'Waiting for Google…' : 'Continue with Google'}
            </button>
          )}
          {error && !inApp && (
            <p css={S.errorNote} role="alert">{ERRORS[error]}</p>
          )}
          <p css={S.legal}>By signing in, you agree to our <Link href="/terms" style={{ textDecoration: 'underline' }}>Terms of Service</Link> and <Link href="/privacy" style={{ textDecoration: 'underline' }}>Privacy Policy</Link>.</p>
        </div>
      </div>
    </main>
  )
}
