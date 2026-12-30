import { createElement as h, useState, useEffect } from 'react'
import AuthPage from './pages/AuthPage.js'
import Dashboard from './pages/Dashboard.js'
import emblem from './assets/cricket.png'

export default function App() {
  const [route, setRoute] = useState(location.hash)
  const [player, setPlayer] = useState(null)
  const [error, setError] = useState('')
  async function restore() {
    try {
      setError('')
      const response = await fetch('/api/customer/me')
      if (response.status === 401) return setPlayer('')
      if (!response.ok) throw Error()
      const user = await response.json()
      setPlayer(user.isVenueManager ? '' : user.name)
      if (!user.isVenueManager) location.hash = 'dashboard'
    } catch {
      setError('Could not load your session.')
    }
  }
  useEffect(() => {
    restore()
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

  if (error) return h('div', {role:'alert'}, error, h('button', {onClick:restore}, 'Retry'))
  if (player === null) return h('p', {role:'status'}, 'Loading...')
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
    h('section', null, h(AuthPage, { key: String(signup), signup, onVerified:restore }))
  )
}
