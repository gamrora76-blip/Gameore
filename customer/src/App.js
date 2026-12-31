import { createElement as h, useState, useEffect } from 'react'
import AuthPage from './pages/AuthPage.js'
import Dashboard from './pages/Dashboard.js'
import emblem from './assets/cricket.png'

export default function App() {
  const [route, setRoute] = useState(location.hash)
  const [player, setPlayer] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  function retry() {
    setAttempt(value => value + 1)
  }
  useEffect(() => {
    const controller = new AbortController()
    let timer
    async function restore() {
      try {
        const response = await fetch('/api/customer/me', {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)])
        })
        if (!response.ok && response.status !== 401) throw Error()
        const user = response.ok ? await response.json() : null
        if (controller.signal.aborted) return
        setError('')
        const name = user && !user.isVenueManager ? user.name : ''
        setPlayer(name)
        if (name) location.hash = 'dashboard'
        else if (location.hash === '#dashboard') location.hash = 'login'
      } catch {
        if (controller.signal.aborted) return
        setError('Sign-in is temporarily unavailable. Retrying automatically.')
        timer = setTimeout(restore, 10000)
      }
    }
    restore()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [attempt])
  useEffect(() => {
    const clear = () => setPlayer('')
    window.addEventListener('customer-signed-out', clear)
    return () => window.removeEventListener('customer-signed-out', clear)
  }, [])
  const signup = route === '#signup'
  const dashboard = route === '#dashboard'
  useEffect(() => {
    const navigate = () => setRoute(location.hash)
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  useEffect(() => {
    document.title = (dashboard ? 'Dashboard' : signup ? 'Sign up' : 'Log in') + ' | Gameora'
  }, [signup, dashboard])

  if (player) return h(Dashboard, { player, async logout() {
    const response = await fetch('/api/auth/logout', {
      method:'POST', headers:{'Content-Type':'application/json'}, body:'{}'
    })
    if (!response.ok) throw Error('Unable to log out.')
    setPlayer('')
    location.hash = 'login'
  } })

  return h('main', null,
    h('aside', null, h('img', { src: emblem, alt: '' })),
    h('section', null, h(AuthPage, { key: String(signup), signup, checking:player === null, serviceError:error, retry, onVerified() { setPlayer(null); retry() } }))
  )
}
