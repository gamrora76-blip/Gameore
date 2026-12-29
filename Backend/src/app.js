import express from 'express'
import { fileURLToPath } from 'node:url'
import { authRoutes } from './auth/routes.js'
import { authenticate } from './auth/session.js'
import customer from './customer/routes.js'
import admin from './admin/routes.js'
import manager from './venue-manager/routes.js'

export function createApp(users, env, transport = fetch, isReady = () => true) {
  const app = express()
  app.disable('x-powered-by')
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (!isReady()) return res.status(503).json({ error: 'Database unavailable. Try again shortly.' })
    if (req.method === 'POST' && !req.is('application/json')) {
      return res.status(415).json({ error: 'Expected JSON.' })
    }
    next()
  }, express.json({ limit: '4kb' }))

  const auth = authRoutes(users, env, transport)
  const signedIn = authenticate(users, env)
  app.use('/api/auth', auth)
  app.use('/api', auth)
  app.get('/api/me', signedIn, (req, res) => res.json(req.user))
  app.use('/api/customer', signedIn, customer)
  app.use('/api/admin/auth', authRoutes(users, env, transport, 'admin'))
  app.use('/api/admin', signedIn, admin)
  app.use('/api/venue-manager/auth', authRoutes(users, env, transport, 'venue-manager'))
  app.use('/api/venue-manager', signedIn, manager)
  app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown endpoint.' }))

  const adminRoot = fileURLToPath(new URL('../../admin/public/', import.meta.url))
  app.use('/admin', express.static(adminRoot))
  app.get(['/admin/login', '/admin/signup'], (req, res) => res.sendFile('index.html', { root: adminRoot }))
  app.use('/venue-manager', express.static(fileURLToPath(new URL('../../venue-manager/dist/', import.meta.url))))
  app.use(express.static(fileURLToPath(new URL('../../customer/dist/', import.meta.url))))
  app.use((err, req, res, next) => {
    if (err.status === 400 || err.status === 413) return res.status(err.status).json({ error: 'Invalid request.' })
    console.error(err.name)
    res.status(503).json({ error: 'Service unavailable. Please try again later.' })
  })
  return app
}
