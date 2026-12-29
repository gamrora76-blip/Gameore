import { createElement as h, useState } from 'react'
import { Phone, User, KeyRound, ArrowRight } from 'lucide-react'
import Field from '../components/Field.js'
import logo from '../assets/gameora.png'

export default function AuthPage({ signup, onVerified }) {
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

  function issueCode() {
    let next
    do {
      next = String(1000 + Math.floor(Math.random() * 9000))
    } while (next === code)
    reset(next)
  }

  function submit(event) {
    event.preventDefault()
    if (!code) {
      if (signup && !name.trim()) return setError('Enter your full name.')
      if (!/^\+?[0-9]{7,15}$/.test(phone.replace(/[\s()-]/g, ''))) {
        return setError('Enter a phone number with 7 to 15 digits, including the country code if needed.')
      }
      issueCode()
    } else if (entry !== code) {
      setError('Incorrect OTP. Try again or request a new code.')
    } else {
      setError('')
      onVerified(name.trim() || 'Player')
    }
  }

  const details = h('div', null,
    h('h1', null, signup ? 'Create an account' : 'Welcome back'),
    h('p', null, (signup ? 'Sign up' : 'Log in') + ' with your mobile number.'),
    signup && h(Field, { id: 'fullName', label: 'Full name', icon: User, autoComplete: 'name',
      placeholder: 'Enter your full name', value: name, onChange: e => setName(e.target.value) }),
    h(Field, { id: 'phone', label: 'Mobile number', icon: Phone, type: 'tel', autoComplete: 'tel',
      placeholder: 'Enter your mobile number', value: phone, onChange: e => setPhone(e.target.value) }),
    h('small', null, 'Demo only. Your OTP will appear here. No SMS will be sent.')
  )

  const verification = h('div', null,
    h('h1', null, 'Verify your number'),
    h('p', null, 'Enter the four-digit code for ', h('strong', null, phone), '.'),
    h('div', { className: 'demo', role: 'status' }, 'Demo OTP ', h('strong', null, code)),
    h(Field, { id: 'otp', label: 'One-time password', icon: KeyRound, autoFocus: true,
      inputMode: 'numeric', autoComplete: 'one-time-code', placeholder: 'Enter 4 digits',
      pattern: '[0-9]{4}', title: 'Enter four digits', value: entry,
      onChange: e => setEntry(e.target.value.replace(/\D/g, '').slice(0, 4)) }),
    h('div', { className: 'options' },
      h('button', { type: 'button', onClick: () => reset() }, 'Change number'),
      h('button', { type: 'button', onClick: issueCode }, 'Resend OTP')
    )
  )

  return h('div', { className: 'auth' },
    h('img', { className: 'brand', src: logo, alt: 'Gameora - Discover. Book. Play.' }),
    h('form', { onSubmit: submit, onInput: () => setError('') },
      code ? verification : details,
      error && h('div', { role: 'alert' }, error),
      h('button', { type: 'submit', className: 'primary' },
        code ? 'Verify & ' + action.toLowerCase() : 'Get OTP', h(ArrowRight, { size: 19 }))
    ),
    h('footer', null, signup ? 'Already have an account? ' : "Don't have an account? ",
      h('a', { href: signup ? '#login' : '#signup' }, signup ? 'Log in' : 'Sign up'))
  )
}

