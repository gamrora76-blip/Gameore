import { createElement as h, useState } from 'react'
import { Phone, User, KeyRound, ArrowRight } from 'lucide-react'
import Field from '../components/Field.js'
import logo from '../assets/gameora.png'

export default function AuthPage({ signup, onVerified, checking, serviceError, retry }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [entry, setEntry] = useState('')
  const [error, setError] = useState('')
  const action = signup ? 'Sign up' : 'Log in'

  function reset(nextCode = '') {
    setCode(nextCode)
    setEntry('')
    setError('')
  }

  const [busy, setBusy] = useState(false)

  async function request(path, body, done) {
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/' + path, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })
      const data = response.status === 204 ? {} : await response.json()
      if (!response.ok) return setError(data.error)
      await done(data)
    } catch {
      setError('Could not reach the server. Try again.')
    } finally {
      setBusy(false)
    }
  }

  function issueCode() {
    request('otp', { name, phone, signup }, reset)
  }

  function submit(event) {
    event.preventDefault()
    if (busy || checking) return
    if (!code) return issueCode()
    request('verify', { id: code.id, code: entry }, onVerified)
  }

  const details = h('div', null,
    h('h1', null, signup ? 'Create an account' : 'Welcome back'),
    h('p', null, (signup ? 'Sign up' : 'Log in') + ' with your mobile number.'),
    signup && h(Field, { id: 'fullName', label: 'Full name', icon: User, autoComplete: 'name',
      placeholder: 'Enter your full name', disabled: busy, value: name, onChange: e => setName(e.target.value) }),
    h(Field, { id: 'phone', label: 'Mobile number', icon: Phone, type: 'tel', autoComplete: 'tel',
      placeholder: 'Enter your mobile number', disabled: busy, value: phone, onChange: e => setPhone(e.target.value) }),
    h('small', null, 'For numbers outside India, include + and the country code.')
  )

  const verification = h('div', null,
    h('h1', null, 'Verify your number'),
    h('p', null, 'Enter the code for ', h('strong', null, phone), '.'),
    code.demoCode && h('div', { className: 'demo', role: 'status' }, 'Demo OTP ', h('strong', null, code.demoCode)),
    h(Field, { id: 'otp', label: 'One-time password', icon: KeyRound, autoFocus: true,
      inputMode: 'numeric', autoComplete: 'one-time-code', placeholder: 'Enter OTP',
      pattern: '[0-9]{4,8}', title: 'Enter 4 to 8 digits', value: entry,
      onChange: e => setEntry(e.target.value.replace(/\D/g, '').slice(0, 8)) }),
    h('div', { className: 'options' },
      h('button', { type: 'button', disabled: busy, onClick: () => reset() }, 'Change number'),
      h('button', { type: 'button', disabled: busy || checking, onClick: issueCode }, 'Resend OTP')
    )
  )

  return h('div', { className: 'auth' },
    h('img', { className: 'brand', src: logo, alt: 'Gameora - Discover. Book. Play.' }),
    h('form', { onSubmit: submit, onInput: () => setError('') },
      code ? verification : details,
      serviceError && h('div', { role: 'status', className:'connection' }, serviceError,
        h('button', { type:'button', onClick:retry }, 'Retry now')),
      error && h('div', { role: 'alert' }, error),
      h('button', { type: 'submit', disabled: busy || checking, className: 'primary' },
        checking ? 'Checking connection...' : code ? 'Verify & ' + action.toLowerCase() : 'Get OTP', h(ArrowRight, { size: 19 }))
    ),
    h('footer', null, signup ? 'Already have an account? ' : "Don't have an account? ",
      h('a', { href: signup ? '#login' : '#signup' }, signup ? 'Log in' : 'Sign up'))
  )
}

