import { createHash } from 'node:crypto'

export const digest = value => createHash('sha256').update(value).digest('hex')
export function normalize(value) {
  const raw = typeof value === 'string' ? value.replace(/[\s()-]/g, '') : ''
  if (!/^\+?[1-9]\d{6,14}$/.test(raw)) return ''
  return raw.length === 10 ? '91' + raw : raw.replace(/^\+/, '')
}

export const sessionHash = req => digest(req.headers.cookie?.match(/(?:^|;\s*)session=([a-f0-9]{64})(?:;|$)/)?.[1] ?? '')

export function adminPhones(env) {
  if (env.MSG91_TEST_MODE === 'true') return new Set()
  return new Set((env.ADMIN_PHONES || '').split(',').map(normalize).filter(Boolean))
}

export function authenticate(users, env) {
  const admins = adminPhones(env)
  return async (req, res, next) => {
    const user = await users.findOne({ 'session.hash': sessionHash(req), 'session.expires': { $gt: new Date() } })
    if (!user) return res.status(401).json({ error: 'Log in first.' })
    const live = env.MSG91_TEST_MODE !== 'true'
    req.account = user
    req.user = {
      name: user.name,
      phone: user.phone ?? user._id,
      isAdmin: admins.has(user._id),
      isVenueManager: user.role === 'venue-manager' && (live || user._id.startsWith('manager:'))
    }
    next()
  }
}

export function requireAccess(flag) {
  return (req, res, next) => {
    if (!req.user[flag]) return res.status(403).json({ error: 'Access denied.' })
    next()
  }
}
