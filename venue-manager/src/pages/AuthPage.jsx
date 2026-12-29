import { useEffect, useState } from 'react'
import PasswordField from '../components/PasswordField'

const pages = {
  login: ['Welcome back', 'Sign in to pick up where you left off.', 'Send login OTP'],
  signup: ['Create account', 'Sign up to manage your venue on Gameora.', 'Send signup OTP'],
  reset: ['Reset password', 'Enter your mobile number and a new password.', 'Send reset OTP'],
}

export default function AuthPage({ mode }) {
  const [heading, intro, action] = pages[mode]
  const [notice, setNotice] = useState('')
  const signup = mode === 'signup'
  const reset = mode === 'reset'

  const [busy, setBusy] = useState(false)
  const [challenge, setChallenge] = useState(null)
  const [user, setUser] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/venue-manager/me', { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(profile => { if (!controller.signal.aborted) setUser(profile) })
      .catch(() => {})
    return () => controller.abort()
  }, [])

  async function submitAuth(path, body) {
    setBusy(true)
    setNotice('')
    try {
      const response = await fetch('/api/venue-manager/auth/' + path, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })
      if (response.status === 204) {
        setUser(null)
        setChallenge(null)
        location.hash = 'login'
        return
      }
      const result = await response.json()
      if (!response.ok) return setNotice(result.error)
      if (path === 'otp') return setChallenge(result)
      setChallenge(null)
      const profile = await fetch('/api/venue-manager/me')
      if (!profile.ok) return setNotice('Session unavailable. Please log in again.')
      setUser(await profile.json())
    } catch {
      setNotice('Unable to reach the server. Try again.')
    } finally {
      setBusy(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    if (challenge) return submitAuth('verify', { id: challenge.id, code: data.get('code') })
    submitAuth('otp', { mode, name: data.get('name'), phone: data.get('phone'),
      password: data.get('password'), remember: data.has('remember') })
  }

  if (user) return (
    <section className="self-center p-10">
      <small className="text-green-700">Gameora venue manager</small>
      <h1 className="my-4 text-3xl font-bold">Welcome, {user.name}</h1>
      <p>Signed in as +{user.phone}</p>
      <button className="mt-6 rounded-xl bg-green-700 px-6 py-3 text-white" disabled={busy}
        onClick={() => submitAuth('logout', {})}>Log out</button>
      <p role="status">{notice}</p>
    </section>
  )

  return (
    <section className="min-w-0 self-center px-[7%] py-8 md:py-14 lg:px-[14%]">
      <title>{heading + ' | Gameora Venue Manager'}</title>
      <small className="text-green-700">Gameora venue manager</small>
      <h1 className="mt-4 mb-3 text-4xl font-bold tracking-tighter">{heading}</h1>
      <p className="text-slate-500">{intro}</p>
      {!reset && (
        <nav aria-label="Account" className="mt-7 flex rounded-xl bg-gray-100 p-1.5">
          {['login', 'signup'].map(tab => (
            <a key={tab} href={'#' + tab} aria-current={mode === tab ? 'page' : undefined}
              className="flex-1 rounded-lg py-3 text-center font-semibold text-slate-500 aria-[current=page]:bg-white aria-[current=page]:text-slate-900 aria-[current=page]:shadow-sm">
              {tab === 'login' ? 'Log in' : 'Sign up'}
            </a>
          ))}
        </nav>
      )}
      <form className="mt-7 grid gap-5 text-sm font-semibold" onSubmit={handleSubmit}>
        {challenge ? (
          <div>
            <label>Enter the OTP sent to your mobile
              <input key="otp" name="code" className="field" autoFocus required autoComplete="one-time-code"
                inputMode="numeric" pattern="[0-9]{4,8}" maxLength={8} />
            </label>
            {challenge.demoCode && <p>Test OTP {challenge.demoCode}</p>}
            <button type="button" disabled={busy} className="mt-4 text-green-700"
              onClick={() => { setChallenge(null); setNotice('') }}>Start over or request another OTP</button>
          </div>
        ) : (
        <fieldset className="grid gap-5" disabled={busy}>
        {signup && (
          <label>Full name
            <input className="field" name="name" autoComplete="name" required pattern=".*\S.*" maxLength={100} placeholder="Enter your full name" />
          </label>
        )}
        <label>Mobile number
          <input className="field" name="phone" type="tel" autoComplete="tel-national" inputMode="numeric" required
            pattern="[0-9]{10}" title="Enter a 10-digit mobile number" placeholder="Enter your 10-digit number" />
        </label>
        <PasswordField signup={signup || reset} />
        {mode === 'login' && (
          <label className="flex items-center gap-2 font-normal text-slate-600">
            <input className="size-4 accent-green-700" name="remember" type="checkbox" /> Keep me signed in
          </label>
        )}
        </fieldset>
        )}
        <button disabled={busy} type="submit" className="flex h-14 items-center justify-between rounded-xl bg-linear-to-r from-[#009f43] to-[#008b31] px-5 text-base text-white shadow-lg shadow-green-700/20 hover:brightness-90">
          {busy ? 'Please wait...' : challenge ? 'Verify OTP' : action}<span className="text-3xl font-normal" aria-hidden="true">→</span>
        </button>
      </form>
      <p role="status" className="my-4 text-sm text-red-800">{notice}</p>
      {reset && <a href="#login">← Back to login</a>}
      <p className="mt-8 text-center text-xs text-slate-500">Never share your password or OTP.</p>
    </section>
  )
}
