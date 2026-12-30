import { managerCredentials } from '../venue-manager/credentials.js'
import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { randomBytes, randomInt } from 'node:crypto'
import { createWidget } from './msg91.js'
import { adminPhones, digest, normalize, sessionHash } from './session.js'

const token = () => randomBytes(32).toString('hex')
const lifetime = 86400000

export function authRoutes(users, env, transport, portal = 'customer') {
  const manager = portal === 'venue-manager'
  const admins = adminPhones(env)
  const router = Router()
  const widget = createWidget(env, transport)
  const demo = env.MSG91_TEST_MODE === 'true'
  if (demo && env.NODE_ENV === 'production') throw Error('Test mode disabled in production')
  if (!demo && (!env.WIDGET_ID || !(env.AUTHKEY || env.TOKEN_AUTH))) throw Error('Missing MSG91 settings')
  const pending = new Map()
  const limit = rateLimit({
    windowMs: 60000, limit: 10,
    message: { error: 'Too many requests. Try again in a minute.' }
  })
  router.post('/otp', limit, async (req, res) => {
    const { phone, name, mode, password, remember } = req.body ?? {}
    if (manager && !['signup', 'login', 'reset'].includes(mode)) {
      return res.status(400).json({ error: 'Invalid authentication mode.' })
    }
    const signup = manager ? mode === 'signup' : req.body?.signup
    const key = normalize(phone)
    if (!key || typeof signup !== 'boolean' ||
        (signup && (typeof name !== 'string' || !name.trim() || name.length > 100))) {
      return res.status(400).json({ error: 'Check your phone number and account details.' })
    }
    if (portal === 'admin' && !admins.has(key)) {
      return res.status(403).json({ error: demo ? 'Admin access requires live OTP verification.' : 'This number is not authorized for admin access.' })
    }
    const accountId = manager ? 'manager:' + key : key
    const exists = await users.findOne({ _id: accountId })
    const credentials = manager ? await managerCredentials(exists, mode, password) : {}
    if (credentials.error) return res.status(400).json(credentials)
    if (!manager && signup === Boolean(exists)) {
      return res.status(409).json({ error: signup ? 'Account already exists. Log in instead.' : 'Sign up first.' })
    }
    const id = token()
    const code = demo ? String(randomInt(1000, 10000)) : undefined
    const reqId = demo ? null : await widget('sendOtp', { identifier: key })
    if (!demo && !reqId) return res.status(502).json({ error: 'Unable to send OTP. Check the number or try later.' })
    for (const [previous, item] of pending) {
      if (item.phone === key || item.expires <= Date.now()) pending.delete(previous)
    }
    const expires = Date.now() + 300000
    pending.set(id, { phone: key, accountId, credentials, previousHash: exists?.passwordHash,
      duration: manager && remember === true && mode === 'login' ? 30 * lifetime : lifetime,
      name: signup ? name.trim() : null, code, reqId,
      expires, attempts: 5 })
    res.json({ id, expires, demoCode: code })
  })

  router.post('/verify', async (req, res) => {
    const { id, code } = req.body ?? {}
    const item = pending.get(id)
    const invalid = () => res.status(400).json({ error: 'Invalid or expired OTP. Try again or request a new code.' })
    if (!item || item.busy || item.expires <= Date.now()) return invalid()
    item.busy = true
    try {
      const valid = typeof code === 'string' && /^\d{4,8}$/.test(code) &&
        (demo ? code === item.code : await widget('verifyOtp', { reqId: item.reqId, otp: code }))
      if (!valid || pending.get(id) !== item || item.expires <= Date.now()) {
        if (--item.attempts === 0) pending.delete(id)
        return invalid()
      }
      pending.delete(id)
      const value = token()
      const session = { hash: digest(value), expires: new Date(Date.now() + item.duration) }
      if (item.name) {
        const profile = manager ? { role: 'venue-manager', phone: item.phone, ...item.credentials } : {}
        await users.insertOne({ _id: item.accountId, name: item.name, session, ...profile })
      } else {
        const filter = { _id: item.accountId }
        if (manager) Object.assign(filter, { role: 'venue-manager', passwordHash: item.previousHash })
        const result = await users.updateOne(filter, { $set: { session, ...item.credentials } })
        if (!result.matchedCount) return invalid()
      }
      res.cookie('session', value, { httpOnly: true, sameSite: 'lax', secure: env.NODE_ENV === 'production', maxAge: item.duration })
      res.json({ verified: true })
    } finally {
      item.busy = false
    }
  })

  router.post('/logout', async (req, res) => {
    await users.updateOne({ 'session.hash': sessionHash(req) }, { $unset: { session: '' } })
    res.clearCookie('session').sendStatus(204)
  })
  return router
}
