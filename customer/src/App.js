import { createElement as h, useState, useEffect } from 'react'
import AuthPage from './pages/AuthPage.js'
import Dashboard from './pages/Dashboard.js'
import emblem from './assets/cricket.png'

export default function App() {
  const [route, setRoute] = useState(location.hash)
  const [player, setPlayer] = useState('Player')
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

  if (dashboard) return h(Dashboard, { player, logout() {
    setPlayer('Player')
    location.hash = 'login'
  } })

  return h('main', null,
    h('aside', null, h('img', { src: emblem, alt: '' })),
    h('section', null, h(AuthPage, { key: String(signup), signup, onVerified(name) {
      setPlayer(name)
      location.hash = 'dashboard'
    } }))
  )
}
