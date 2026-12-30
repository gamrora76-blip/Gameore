import { useEffect, useState, useRef } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Link,
  Navigate,
  Outlet,
  useLocation,
} from 'react-router-dom'
import {
  LayoutDashboard,
  Building2,
  MapPin,
  Trophy,
  Clock,
  CalendarClock,
  IndianRupee,
  Wrench,
  BookOpen,
  CalendarDays,
  QrCode,
  RotateCcw,
  Wallet,
  ChartNoAxesCombined,
  Star,
  Bell,
  UserRound,
  Settings,
  LogOut,
  Menu,
  ChevronDown,
} from 'lucide-react'
const Icons = {
  LayoutDashboard,
  Building2,
  MapPin,
  Trophy,
  Clock,
  CalendarClock,
  IndianRupee,
  Wrench,
  BookOpen,
  CalendarDays,
  QrCode,
  RotateCcw,
  Wallet,
  ChartNoAxesCombined,
  Star,
  Bell,
  UserRound,
  Settings,
  LogOut,
  Menu,
  ChevronDown,
}
import logo from './assets/gameora.png'
import BrandPanel from './components/BrandPanel'
import AuthPage from './pages/AuthPage'
import Dashboard from './pages/Dashboard'
import Workspace from './pages/Workspace'
import { groups, service } from './data'
import './styles/workspace.css'

const pages = Object.values(groups).flat()
export default function App() {
  return (
    <BrowserRouter basename="/venue-manager">
      <Routes>
        {['login', 'signup', 'reset'].map((mode) => (
          <Route key={mode} path={mode} element={<Auth />} />
        ))}
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          {pages.map(([path]) => (
            <Route
              key={path}
              path={path}
              element={
                path === 'dashboard' ? (
                  <Dashboard />
                ) : (
                  <Workspace key={path} page={path} />
                )
              }
            />
          ))}
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
function Auth() {
  const { pathname, hash } = useLocation()
  const mode = hash.slice(1) || pathname.slice(1)
  if (!['signup', 'login', 'reset'].includes(mode))
    return <Navigate to="/dashboard" replace />
  return (
    <main className="mx-auto grid w-full max-w-[470px] overflow-hidden rounded-3xl bg-white shadow-2xl md:max-w-[1080px] md:grid-cols-[1.11fr_1fr]">
      <BrandPanel />
      <AuthPage key={mode} mode={mode} />
    </main>
  )
}
function Layout() {
  const { pathname } = useLocation()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [collapsed, setCollapsed] = useState(false)
  const [mobile, setMobile] = useState(false)
  const [venue, setVenue] = useState('')
  const [branch, setBranch] = useState('')
  const [notice, setNotice] = useState('')
  const dialog = useRef(null)
  const menu = useRef(null)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/venue-manager/me', { signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401 || response.status === 403)
          return location.replace('/venue-manager/login')
        if (!response.ok) throw Error()
        const user = await response.json()
        const mock = await service.load()
        Object.assign(mock.profile[0], { name: user.name, phone: user.phone })
        setData(mock)
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError('Session unavailable. Reload to retry.')
      })
    return () => controller.abort()
  }, [])
  useEffect(() => {
    setMobile(false)
    if (menu.current) menu.current.open = false
    window.scrollTo(0, 0)
  }, [pathname])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 3000)
    return () => clearTimeout(timer)
  }, [notice])
  async function logout() {
    try {
      const response = await fetch('/api/venue-manager/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      })
      if (!response.ok) throw Error()
      location.replace('/venue-manager/login')
    } catch {
      setError('Logout failed. Try again.')
    }
  }
  if (!data)
    return (
      <div role="status">
        {error || <div className="skeleton">Loading workspace…</div>}
      </div>
    )
  const profile = data.profile[0]
  const branches = data.branches.filter((b) => !venue || b.venue === venue)
  const visible = (row) =>
    (!venue || !row.venue || row.venue === venue) &&
    (!branch || !row.branch || row.branch === branch)
  async function save(page, rows) {
    setData(await service.save(data, page, rows))
    setNotice('Changes saved for this session')
  }
  const title = pages.find(([path]) => pathname === '/' + path)?.[1]
  return (
    <main
      className={
        'dashboard ' + (collapsed ? 'compact ' : '') + (mobile ? 'opened' : '')
      }
    >
      <title>{title} | Gameora</title>
      {mobile && (
        <button
          className="shade"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <aside>
        <Link to="/dashboard" className="brand">
          <img src={logo} alt="Gameora" />
        </Link>
        <nav>
          {Object.entries(groups).map(([group, items]) => (
            <section key={group}>
              <small>{group}</small>
              {items.map(([path, label, icon]) => {
                const Icon = Icons[icon]
                return (
                  <NavLink key={path} to={'/' + path} title={label}>
                    <Icon />
                    <span>{label}</span>
                  </NavLink>
                )
              })}
            </section>
          ))}
          <button title="Logout" onClick={() => dialog.current.showModal()}>
            <Icons.LogOut />
            <span>Logout</span>
          </button>
        </nav>
      </aside>
      <div className="body">
        <header>
          <button
            aria-label="Toggle navigation"
            onClick={() =>
              matchMedia('(max-width: 850px)').matches
                ? setMobile(!mobile)
                : setCollapsed(!collapsed)
            }
          >
            <Icons.Menu />
          </button>
          <strong>Venue Manager</strong>
          <div className="selectors">
            <select
              aria-label="Venue"
              value={venue}
              onChange={(e) => {
                setVenue(e.target.value)
                setBranch('')
              }}
            >
              <option value="">All venues</option>
              {data.venues.map((v) => (
                <option key={v.venue}>{v.venue}</option>
              ))}
            </select>
            <select
              aria-label="Branch"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
            >
              <option value="">All branches</option>
              {branches.map((b) => (
                <option key={b.branch}>{b.branch}</option>
              ))}
            </select>
          </div>
          <Link aria-label="Notifications" className="bell" to="/notifications">
            <Icons.Bell />
            {data.notifications.some((n) => n.status === 'Unread') && <i />}
          </Link>
          <details ref={menu}>
            <summary>
              <b>{profile.name[0]}</b>
              <span>{profile.name}</span>
              <Icons.ChevronDown />
            </summary>
            <div className="card">
              <Link to="/profile">My Profile</Link>
              <Link to="/settings">Settings</Link>
              <button onClick={() => dialog.current.showModal()}>Logout</button>
            </div>
          </details>
        </header>
        <article>
          <div className="line">
            <h1>{title}</h1>
            <span className="muted">Demo workspace</span>
          </div>
          <Outlet context={{ data, save, visible, venue, branch }} />
        </article>
      </div>
      {notice && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
      <dialog ref={dialog}>
        <h2>Log out of Gameora?</h2>
        <p>Unsaved demo changes will be lost.</p>
        {error && <p role="alert">{error}</p>}
        <div className="line">
          <button onClick={() => dialog.current.close()}>Cancel</button>
          <button className="primary" onClick={logout}>
            Logout
          </button>
        </div>
      </dialog>
    </main>
  )
}
