import express from 'express'
import { rateLimit } from 'express-rate-limit'
import { requireAccess, sessionHash } from '../auth/session.js'
import { managerCredentials } from './credentials.js'
import { workspace, change } from './workspace.js'

export default function manager(users) {
  const router = express.Router()
  router.use(requireAccess('isVenueManager'))
  router.get('/me', (req, res) => res.json(req.user))
  router.get('/workspace', (req, res) => res.json(workspace(req.account)))

  const owner = req => ({
    _id: req.account._id, role: 'venue-manager', 'session.hash': sessionHash(req),
    'session.expires': { $gt: new Date() },
  })
  router.post('/workspace', express.json({ limit: '7mb' }), async (req, res) => {
    const data = workspace(req.account)
    const conflict = () => res.status(409).json({ error: 'Workspace changed. Reload before saving.' })
    if (req.body?.version !== data.version) return conflict()
    try {
      change(data, req.body.page, req.body.item)
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      return res.status(400).json({ error: error.message })
    }
    const filter = { ...owner(req), 'workspace.version': data.version || { $exists: false } }
    data.version++
    if (Buffer.byteLength(JSON.stringify(data)) > 12000000) {
      return res.status(413).json({ error: 'Workspace full. Reduce image sizes.' })
    }
    const result = await users.updateOne(filter, { $set: { workspace: data, name: data.profile[0].name } })
    if (!result.matchedCount) return conflict()
    res.json(data)
  })
  router.post('/settings/password', rateLimit({ windowMs: 60000, limit: 5 }), async (req, res) => {
    const { currentPassword, newPassword } = req.body ?? {}
    const verified = await managerCredentials(req.account, 'login', currentPassword)
    if (verified.error) return res.status(400).json(verified)
    const credentials = await managerCredentials(req.account, 'reset', newPassword)
    if (credentials.error) return res.status(400).json(credentials)
    const result = await users.updateOne({ ...owner(req), passwordHash: req.account.passwordHash }, { $set: credentials })
    if (!result.matchedCount) return res.status(409).json({ error: 'Please sign in again.' })
    res.json({ changed: true })
  })
  return router
}
