import { createElement as h, useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { Phone, User, KeyRound, ArrowRight, CircleCheck } from 'lucide-react'
import emblem from './cricket.png'
import logo from './gameora.png'
import './style.css'

function Field({ label, icon, id, ...props }) {
  return h('div', { className: 'field' },
    h('label', { htmlFor: id }, label),
    h('div', { className: 'input' },
      h(icon, { size: 19, 'aria-hidden': true }),
      h('input', { id, required: true, ...props })
    )
  )
}

function AuthForm({ signup }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [entry, setEntry] = useState('')
  const [error, setError] = useState('')
  const [verified, setVerified] = useState(false)
  const action = signup ? 'Sign up' : 'Log in'

  function reset(nextCode = '') {
    setCode(nextCode)
    setEntry('')
    setError('')
    setVerified(false)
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
      done(data)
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
    if (!code) return issueCode()
    request('verify', { id: code.id, code: entry }, () => setVerified(true))
  }

  const details = h('div', null,
    h('h1', null, signup ? 'Create an account' : 'Welcome back'),
    h('p', null, (signup ? 'Sign up' : 'Log in') + ' with your mobile number.'),
    signup && h(Field, { id: 'fullName', label: 'Full name', icon: User, autoComplete: 'name',
      placeholder: 'Enter your full name', value: name, onChange: e => setName(e.target.value) }),
    h(Field, { id: 'phone', label: 'Mobile number', icon: Phone, type: 'tel', autoComplete: 'tel',
      placeholder: 'Enter your mobile number', value: phone, onChange: e => setPhone(e.target.value) }),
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
      h('button', { type: 'button', disabled: busy, onClick: issueCode }, 'Resend OTP')
    )
  )

  const success = h('div', { role: 'status' },
    h(CircleCheck, { size: 48, color: '#007b38' }),
    h('h1', null, 'OTP verified'),
    h('p', null, signup ? 'Account created. You are signed in.' : 'You are signed in.'),
    h('button', { type: 'button', disabled: busy, className: 'primary', onClick: () => request('logout', {}, () => reset()) }, 'Log out')
  )

  return h('div', { className: 'auth' },
    h('img', { className: 'brand', src: logo, alt: 'Gameora - Discover. Book. Play.' }),
    verified && error && h('div', { role: 'alert' }, error),
    verified ? success : h('form', { onSubmit: submit, onInput: () => setError('') },
      code ? verification : details,
      error && h('div', { role: 'alert' }, error),
      h('button', { type: 'submit', disabled: busy, className: 'primary' },
        code ? 'Verify & ' + action.toLowerCase() : 'Get OTP', h(ArrowRight, { size: 19 }))
    ),
    h('footer', null, signup ? 'Already have an account? ' : "Don't have an account? ",
      h('a', { href: signup ? '#login' : '#signup' }, signup ? 'Log in' : 'Sign up'))
  )
}

function App() {
  const [signup, setSignup] = useState(location.hash === '#signup')
  useEffect(() => {
    const navigate = () => setSignup(location.hash === '#signup')
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  useEffect(() => {
    document.title = (signup ? 'Sign up' : 'Log in') + ' | Gameora'
  }, [signup])

  return h('main', null,
    h('aside', null,
      h('img', { src: emblem, alt: '' })),
    h('section', null, h(AuthForm, { key: String(signup), signup }))
  )
}

createRoot(document.getElementById('root')).render(h(App))


