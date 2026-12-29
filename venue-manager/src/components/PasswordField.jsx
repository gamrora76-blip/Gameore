import { useState } from 'react'

export default function PasswordField({ signup }) {
  const [visible, setVisible] = useState(false)
  return (
    <div>
      <div className="flex justify-between">
        <label htmlFor="password">Password</label>
        {!signup && <a href="#reset">Forgot password?</a>}
      </div>
      <div className="relative">
        <input id="password" name="password" maxLength={128} className="field pr-14" required
          type={visible ? 'text' : 'password'}
          autoComplete={signup ? 'new-password' : 'current-password'}
          minLength={signup ? 8 : 1}
          placeholder={signup ? 'At least 8 characters' : 'Enter your password'} />
        <button type="button" className="absolute inset-y-0 right-0 grid w-14 place-items-center text-slate-500"
          aria-label={visible ? 'Hide password' : 'Show password'}
          onClick={() => setVisible(!visible)}>
          <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/>
            <circle cx="12" cy="12" r="3"/>
            {visible && <path d="M3 3L21 21"/>}
          </svg>
        </button>
      </div>
    </div>
  )
}
