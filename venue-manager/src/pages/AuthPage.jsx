import { useState } from 'react'
import PasswordField from '../components/PasswordField'

const pages = {
  login: ['Welcome back', 'Sign in to pick up where you left off.', 'Send login OTP'],
  signup: ['Create account', 'Sign up to manage your venue on Gameora.', 'Send signup OTP'],
  reset: ['Reset password', 'Enter your registered mobile number.', 'Send reset OTP'],
}

export default function AuthPage({ mode }) {
  const [heading, intro, action] = pages[mode]
  const [notice, setNotice] = useState('')
  const [challenge, setChallenge] = useState(null)
  const [busy, setBusy] = useState(false)
  const signup = mode === 'signup'
  const reset = mode === 'reset'

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy) return
    if (reset) {
      setNotice('SMS verification is not connected yet. No OTP was sent.')
      return
    }
    const fields = new FormData(event.currentTarget)
    const body = challenge
      ? { id: challenge.id, code: fields.get('code') }
      : { mode, phone: fields.get('phone'), password: fields.get('password'),
          name: fields.get('name'), remember: fields.has('remember') }
    setBusy(true)
    setNotice('')
    try {
      const response = await fetch('/api/venue-manager/auth/' + (challenge ? 'verify' : 'otp'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20000),
      })
      const result = await response.json()
      if (!response.ok) {
        setNotice(result.error || 'Please try again.')
      } else if (challenge && result.verified) {
        location.assign('/venue-manager/dashboard')
      } else if (!challenge && result.id) {
        setChallenge({ ...result, phone: body.phone })
      } else {
        setNotice('Unexpected response. Please try again.')
      }
    } catch {
      setNotice('Unable to reach the server. Please try again.')
    } finally {
      setBusy(false)
    }
  }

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
      <form key={challenge ? 'verify' : 'details'} className="mt-7 grid gap-5 text-sm font-semibold" onSubmit={handleSubmit}>
        {challenge ? (
          <>
            <label>Enter the OTP sent to {challenge.phone}
              <input className="field" name="code" inputMode="numeric" autoComplete="one-time-code"
                required pattern="[0-9]{4,8}" maxLength={8} title="Enter 4 to 8 digits" autoFocus />
            </label>
            {challenge.demoCode && <p>Test OTP {challenge.demoCode}</p>}
            <button type="button" disabled={busy} onClick={() => {
              setChallenge(null)
              setNotice('')
            }}>Back to request a new OTP</button>
          </>
        ) : <>
        {signup && (
          <label>Full name
            <input name="name" className="field" autoComplete="name" required pattern=".*\S.*" maxLength={100} placeholder="Enter your full name" />
          </label>
        )}
        <label>Mobile number
          <input name="phone" className="field" type="tel" autoComplete="tel-national" inputMode="numeric" required
            pattern="[0-9]{10}" title="Enter a 10-digit mobile number" placeholder="Enter your 10-digit number" />
        </label>
        {!reset && <PasswordField signup={signup} />}
        {mode === 'login' && (
          <div className="-mt-3 flex items-center justify-between gap-2 text-xs sm:text-sm">
            <label className="flex items-center gap-2 font-normal text-slate-600">
              <input name="remember" className="size-4 accent-green-700" type="checkbox" /> Keep me signed in
            </label>
            <a href="#reset">Forgot password?</a>
          </div>
        )}
        </>}
        <button type="submit" disabled={busy} className="flex h-14 items-center justify-between rounded-xl bg-linear-to-r from-[#009f43] to-[#008b31] px-5 text-base text-white shadow-lg shadow-green-700/20 hover:brightness-90 disabled:opacity-60">
          {busy ? 'Please wait…' : challenge ? 'Verify OTP' : action}<span className="text-3xl font-normal" aria-hidden="true">→</span>
        </button>
      </form>
      <p role="status" className="my-4 text-sm text-red-800">{notice}</p>
      {reset && <a href="#login">← Back to login</a>}
      <p className="mt-8 text-center text-xs text-slate-500">Never share your password or OTP.</p>
    </section>
  )
}
