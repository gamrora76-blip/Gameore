import { Router } from 'express'
import { randomUUID } from 'node:crypto'
import { requireAccess, sessionHash } from '../auth/session.js'

async function dashboard(users, account) {
  const venues = []
  const bookings = []
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' })
  const projection = {
    name: 1, 'workspace.version': 1, 'workspace.venues.id': 1, 'workspace.venues.venue': 1,
    'workspace.venues.address': 1, 'workspace.venues.status': 1, 'workspace.venues.description': 1,
    'workspace.branches.branch': 1, 'workspace.branches.venue': 1,
    'workspace.facilities.sport': 1, 'workspace.facilities.venue': 1,
    'workspace.bookings': 1, 'workspace.refunds': 1,
  }
  const managers = users.find({ role: 'venue-manager', 'workspace.venues.0': { $exists: true } }, { projection })
  for await (const { name, workspace } of managers) {
    const ids = new Map()
    for (const v of workspace.venues) {
      ids.set(v.venue, v.id)
      const sports = workspace.facilities.filter(f => f.venue === v.venue).map(f => f.sport)
      venues.push({
        id: v.id, version: workspace.version, name: v.venue, city: v.address,
        description: v.description, manager: name, status: v.status,
        sport: [...new Set(sports)].join(', ') || 'Unspecified',
        branches: workspace.branches.filter(b => b.venue === v.venue).map(b => b.branch),
      })
    }
    for (const b of workspace.bookings) {
      const day = (Date.parse(today) - Date.parse(b.date)) / 86400000
      if (!(day >= 0 && day < 180)) continue
      const refund = workspace.refunds.filter(r => r.bookingId === b.id && r.status === 'Refunded')
        .reduce((total, r) => total + (r.refund ?? r.amount ?? 0), 0)
      bookings.push({
        id: b.id, venueId: ids.get(b.venue), date: b.date, day, customer: b.customer,
        venue: b.venue, branch: b.branch, sport: b.sport, status: b.status, amount: b.amount,
        collected: ['Paid', 'Refunded'].includes(b.payment) ? b.amount : 0,
        refund, commission: b.commission ?? 0,
      })
    }
  }
  return { name: account.name, days: account.adminDays || 7, venues, bookings: bookings.sort((a,b) => a.day - b.day) }
}

export default function admin(users) {
  const router = Router()
  router.use(requireAccess('isAdmin'))
  router.get('/me', (req, res) => res.json(req.user))
  router.get('/dashboard', async (req, res) => res.json(await dashboard(users, req.account)))
  router.post('/preferences', async (req, res) => {
    const days = req.body?.days
    if (![7, 30, 90].includes(days)) return res.status(400).json({ error: 'Invalid date range.' })
    const result = await users.updateOne({ _id: req.account._id, 'session.hash': sessionHash(req) }, { $set: { adminDays: days } })
    if (!result.matchedCount) return res.status(401).json({ error: 'Sign in again.' })
    res.json({ days })
  })
  router.post('/venues/:id/review', async (req, res) => {
    const { version, status } = req.body ?? {}
    if (!Number.isSafeInteger(version) || version < 1 || !['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid venue decision.' })
    }
    const now = new Date().toISOString()
    const result = await users.updateOne({
      role: 'venue-manager', 'workspace.version': version,
      'workspace.venues': { $elemMatch: { id: req.params.id, status: { $ne: status } } },
    }, {
      $set: { 'workspace.venues.$.status': status, 'workspace.venues.$.updatedAt': now },
      $inc: { 'workspace.version': 1 },
      $push: { 'workspace.notifications': { id: randomUUID(), message: 'Venue application ' + status.toLowerCase(),
        venueId: req.params.id, date: now.slice(0,10), status: 'Unread' } },
    })
    if (!result.matchedCount) return res.status(409).json({ error: 'Venue changed. Reload before reviewing it again.' })
    res.json({ status })
  })
  return router
}
