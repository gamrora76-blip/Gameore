import { useEffect, useState } from 'react'
import BrandPanel from './components/BrandPanel'
import AuthPage from './pages/AuthPage'

function getPage() {
  return ['#signup', '#reset'].includes(location.hash) ? location.hash.slice(1) : 'login'
}

export default function App() {
  const [page, setPage] = useState(getPage)
  useEffect(() => {
    const navigate = () => setPage(getPage())
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  return (
    <main className="mx-auto grid w-full max-w-[470px] overflow-hidden rounded-3xl bg-white shadow-2xl md:max-w-[1080px] md:grid-cols-[1.11fr_1fr]">
      <BrandPanel />
      <AuthPage key={page} mode={page} />
    </main>
  )
}
