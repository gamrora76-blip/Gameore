import { randomUUID } from 'node:crypto'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import { requireAccess, sessionHash } from '../auth/session.js'
import { managerCredentials } from './credentials.js'
import { workspace, change } from './workspace.js'

const imagePath = '/api/venue-manager/photos/'
const photoError = 'Choose a PNG, JPEG or WebP up to 15 MB.'

function decodePhoto(value) {
  const match = typeof value === 'string' && /^data:(image\/(?:png|jpeg|webp));base64,/.exec(value)
  if (!match) return null
  const encoded = value.slice(match[0].length)
  if (encoded.length > 20_000_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return null
  const bytes = Buffer.from(encoded, 'base64')
  if (bytes.length > 15_000_000) return null
  const type = match[1]
  const valid = type === 'image/png' ? bytes.subarray(0,8).toString('hex') === '89504e470d0a1a0a'
    : type === 'image/jpeg' ? bytes.subarray(0,3).toString('hex') === 'ffd8ff'
    : bytes.subarray(0,4).toString() === 'RIFF' && bytes.subarray(8,12).toString() === 'WEBP'
  return valid ? { bytes, type } : null
}

function managerView(data) {
  return { ...data, bookings: data.bookings.map(({ customerRef, ...booking }) => booking) }
}

export default function manager(users) {
  const router = express.Router()
  router.use(requireAccess('isVenueManager'))
  router.get('/me', (req, res) => res.json(req.user))
  router.get('/workspace', (req, res) => res.json(managerView(workspace(req.account))))

  const photos = () => users.db.collection(users.collectionName + '_manager_photos')
  router.get('/photos/:id', async (req, res) => {
    const photo = await photos().findOne({ _id: req.params.id, owner: req.account._id })
    if (!photo) return res.sendStatus(404)
    res.set('X-Content-Type-Options', 'nosniff').type(photo.type).send(Buffer.from(photo.bytes.buffer))
  })

  const owner = req => ({
    _id: req.account._id, role: 'venue-manager', 'session.hash': sessionHash(req),
    'session.expires': { $gt: new Date() },
  })
  router.post('/workspace', express.json({ limit: '21mb' }), async (req, res) => {
    const data = workspace(req.account)
    const conflict = () => res.status(409).json({ error: 'Workspace changed. Reload before saving.' })
    if (req.body?.version !== data.version) return conflict()
    let row
    try {
      row = change(data, req.body.page, req.body.item)
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      return res.status(400).json({ error: error.message })
    }
    const previous = row?.image
    const image = req.body.item.image
    let photo
    if (image && image !== previous && ['venues', 'facilities', 'profile'].includes(req.body.page)) {
      const decoded = decodePhoto(image)
      if (!decoded) return res.status(400).json({ error: photoError })
      photo = { _id: randomUUID(), owner: req.account._id, ...decoded }
      row.image = imagePath + photo._id
    }
    const filter = { ...owner(req), 'workspace.version': data.version || { $exists: false } }
    data.version++
    if (Buffer.byteLength(JSON.stringify(data)) > 12000000) {
      return res.status(413).json({ error: 'Workspace full.' })
    }
    if (photo) await photos().insertOne(photo)
    const result = await users.updateOne(filter, { $set: { workspace: data, name: data.profile[0].name } })
    if (!result.matchedCount) {
      if (photo) await photos().deleteOne({ _id: photo._id, owner: req.account._id })
      return conflict()
    }
    if (photo && previous?.startsWith(imagePath)) {
      await photos().deleteOne({ _id: previous.slice(imagePath.length), owner: req.account._id })
    }
    res.json(managerView(data))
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
