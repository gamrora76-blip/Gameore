import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { randomBytes, randomInt } from 'node:crypto'
import { createWidget } from './msg91.js'
import { digest, normalize, sessionHash } from './session.js'

const token = () => randomBytes(32).toString('hex')
const lifetime = 86400000

export function authRoutes(users, env, transport) {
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
    const { phone, name, signup } = req.body ?? {}
    const key = normalize(phone)
    if (!key || typeof signup !== 'boolean' ||
        (signup && (typeof name !== 'string' || !name.trim() || name.length > 100))) {
      return res.status(400).json({ error: 'Check your phone number and account details.' })
    }
    const exists = await users.findOne({ _id: key }, { projection: { _id: 1 } })
    if (signup === Boolean(exists)) {
      return res.status(409).json({ error: signup ? 'Account already exists. Log in instead.' : 'Sign up first.' })
    }
    const id = token()
    const code = demo ? String(randomInt(1000, 10000)) : undefined
    const reqId = demo ? null : await widget('sendOtp', { identifier: key })
    if (!demo && !reqId) return res.status(502).json({ error: 'Unable to send OTP. Check the number or try later.' })
    for (const [previous, item] of pending) {
      if (item.phone === key || item.expires <= Date.now()) pending.delete(previous)
    }
    pending.set(id, { phone: key, name: signup ? name.trim() : null, code, reqId,
      expires: Date.now() + 300000, attempts: 5 })
    res.json({ id, demoCode: code })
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
      const session = { hash: digest(value), expires: new Date(Date.now() + lifetime) }
      if (item.name) {
        await users.insertOne({ _id: item.phone, name: item.name, session })
      } else {
        const result = await users.updateOne({ _id: item.phone }, { $set: { session } })
        if (!result.matchedCount) return invalid()
      }
      res.cookie('session', value, { httpOnly: true, sameSite: 'lax', secure: env.NODE_ENV === 'production', maxAge: lifetime })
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
