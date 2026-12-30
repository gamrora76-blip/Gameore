import { Router } from 'express'
import { randomUUID } from 'node:crypto'
import { change, checkSlot } from '../venue-manager/workspace.js'

const managers = { role: 'venue-manager', 'workspace.venues.0': { $exists: true } }
const priority = ['Promotion', 'Weekend', 'Peak', 'Base']
const pad = n => String(n).padStart(2, '0')

function dates() {
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' })
  return Array.from({ length: 7 }, (_, i) =>
    new Date(Date.parse(today) + (i + 1) * 86400000).toISOString().slice(0, 10))
}

function listing(data, f) {
  const venue = data.venues.find(v => v.venue === f.venue && v.status === 'Approved')
  const branch = data.branches.find(b => b.branch === f.branch && b.venue === f.venue && b.status === 'Active')
  if (!venue || !branch || f.status !== 'Active') return null
  const rates = data.pricing.filter(r => r.facility === f.facility && priority.includes(r.rule))
  const reviews = data.reviews.filter(r => r.venue === f.venue)
  return {
    id: f.id, venueId: venue.id, name: f.venue, facility: f.facility, branch: f.branch, area: branch.address || venue.address,
    sport: f.sport, type: f.type, price: rates.length ? Math.min(...rates.map(r => r.amount)) : null,
    rating: reviews.length ? Number((reviews.reduce((s,r) => s + r.rating, 0) / reviews.length).toFixed(1)) : null,
  }
}

function slots(data, f, date) {
  const day = new Date(date)
  const weekend = [0,6].includes(day.getUTCDay())
  const weekday = day.toLocaleDateString('en', { weekday: 'long', timeZone: 'UTC' })
  const hours = data['operating-hours'].find(h => h.branch === f.branch && h.day === weekday)
  const [hour, minute] = (hours?.open || '06:00').split(':').map(Number)
  const rates = data.pricing.filter(r => r.facility === f.facility &&
    priority.includes(r.rule) && (r.rule !== 'Weekend' || weekend))
    .sort((a,b) => priority.indexOf(a.rule) - priority.indexOf(b.rule) || String(b.updatedAt).localeCompare(String(a.updatedAt)))
  const result = []
  for (let n = hour * 60 + minute; n + 60 <= 1440; n += 60) {
    const time = pad(Math.floor(n / 60)) + ':' + pad(n % 60)
    const end = pad(Math.floor(n / 60) + 1) + ':' + pad(n % 60)
    const rate = rates.find(r => r.start <= time && r.end >= end)
    if (!rate) continue
    try {
      checkSlot(data, f, date, time)
      result.push({ time, price: rate.amount })
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
    }
  }
  return result
}

function summary(b) {
  return { id: b.id, name: b.venue, branch: b.branch, facility: b.facility, sport: b.sport,
    date: b.date, time: b.time, price: b.amount, payment: b.payment, status: b.status }
}

export async function customerDashboard(users, account) {
  const venues = []
  const bookings = []
  const projection = {
    'workspace.venues.image': 1, 'workspace.venues.id': 1, 'workspace.venues.description': 1,
    'workspace.venues.venue': 1, 'workspace.venues.address': 1, 'workspace.venues.status': 1,
    'workspace.branches': 1, 'workspace.pricing': 1, 'workspace.reviews': 1,
    'workspace.facilities.id': 1, 'workspace.facilities.facility': 1, 'workspace.facilities.venue': 1,
    'workspace.facilities.branch': 1, 'workspace.facilities.status': 1, 'workspace.facilities.sport': 1,
    'workspace.facilities.type': 1, 'workspace.bookings': 1,
  }
  for await (const { workspace: data } of users.find(managers, { projection })) {
    const cards = data.facilities.map(f => listing(data, f)).filter(Boolean)
    venues.push(...cards)
    for (const venue of data.venues) {
      if (venue.status !== 'Approved') continue
      const photo = venue.image?.startsWith('/api/venue-manager/photos/') ? '/api/customer/venues/' + venue.id + '/photo' : null
      const matching = cards.filter(card => card.venueId === venue.id)
      if (matching.length) {
        for (const card of matching) card.photo = photo
        continue
      }
      venues.push({
        id: venue.id, venueId: venue.id, name: venue.venue, area: venue.address,
        description: venue.description, photo, price: null, rating: null,
      })
    }
    if (account.customerRef) {
      for (const b of data.bookings) {
        if (b.customerRef === account.customerRef) bookings.push(summary(b))
      }
    }
  }
  bookings.sort((a,b) => (a.date + a.time).localeCompare(b.date + b.time))
  return { venues, bookings, saved: account.saved || [], days: dates() }
}

export default function customer(users) {
  const router = Router()
  router.get('/me', (req, res) => res.json(req.user))
  router.use((req, res, next) => {
    if (req.user.isVenueManager) return res.status(403).json({ error: 'Sign in with a customer account.' })
    next()
  })
  router.get('/dashboard', async (req, res) => {
    res.json(await customerDashboard(users, req.account))
  })

  async function facility(req, res, next) {
    const id = req.params.id
    const owner = await users.findOne({ ...managers, 'workspace.facilities.id': id }, { projection: { workspace: 1 } })
    const f = owner?.workspace.facilities.find(row => row.id === id)
    if (!f || !listing(owner.workspace, f)) return res.status(404).json({ error: 'Facility no longer available.' })
    req.owner = owner
    req.facility = f
    next()
  }
  async function approvedVenue(req, res, next) {
    const query = { role: 'venue-manager', 'workspace.venues': {
      $elemMatch: { id: req.params.id, status: 'Approved' },
    } }
    const owner = await users.findOne(query, { projection: { 'workspace.venues.$': 1 } })
    if (!owner) return res.sendStatus(404)
    req.approvedVenue = owner.workspace.venues[0]
    req.managerId = owner._id
    next()
  }
  router.get('/venues/:id/photo', approvedVenue, async (req, res) => {
    const image = req.approvedVenue.image
    const prefix = '/api/venue-manager/photos/'
    if (!image?.startsWith(prefix)) return res.sendStatus(404)
    const photo = await users.db.collection(users.collectionName + '_manager_photos')
      .findOne({ _id: image.slice(prefix.length), owner: req.managerId })
    if (!photo) return res.sendStatus(404)
    res.set('X-Content-Type-Options', 'nosniff').type(photo.type).send(Buffer.from(photo.bytes.buffer))
  })
  router.post('/venues/:id/saved', approvedVenue, setSaved)
  router.post('/facilities/:id/saved', facility, setSaved)
  async function setSaved(req, res) {
    const saved = req.body?.saved
    if (typeof saved !== 'boolean') return res.status(400).json({ error: 'Invalid preference.' })
    const op = saved ? '$addToSet' : '$pull'
    const account = await users.findOneAndUpdate({ _id: req.account._id }, { [op]: { saved: req.params.id } },
      { returnDocument: 'after', projection: { saved: 1 } })
    res.json({ saved: account.saved || [] })
  }
  router.get('/facilities/:id/slots', facility, (req, res) => {
    const { date } = req.query
    if (!dates().includes(date)) return res.status(400).json({ error: 'Choose one of the next seven days.' })
    res.json({ slots: slots(req.owner.workspace, req.facility, date) })
  })
  router.post('/facilities/:id/bookings', facility, async (req, res) => {
    const { date, time, price } = req.body ?? {}
    const { workspace: data } = req.owner
    const f = req.facility
    const conflict = () => res.status(409).json({ error: 'Availability or price changed. Select a slot again.' })
    if (!dates().includes(date)) return conflict()
    const slot = slots(data, f, date).find(s => s.time === time)
    if (!slot || slot.price !== price) return conflict()
    const account = await users.findOneAndUpdate({ _id: req.account._id },
      [{ $set: { customerRef: { $ifNull: ['$customerRef', randomUUID()] } } }],
      { returnDocument: 'after', projection: { customerRef: 1 } })
    change(data, 'bookings', { customer: req.user.name, venue: f.venue, branch: f.branch,
      facility: f.facility, date, time, amount: slot.price })
    const booking = data.bookings.at(-1)
    booking.customerRef = account.customerRef
    if (Buffer.byteLength(JSON.stringify(data)) > 12000000) {
      return res.status(409).json({ error: 'Venue cannot accept more bookings.' })
    }
    const result = await users.updateOne({ _id: req.owner._id, 'workspace.version': data.version }, {
      $inc: { 'workspace.version': 1 },
      $push: { 'workspace.bookings': booking, 'workspace.notifications': { $each: [data.notifications[0]], $position: 0 } },
    })
    if (!result.matchedCount) return conflict()
    res.status(201).json(summary(booking))
  })
  return router
}
