import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const derive = promisify(scrypt)
const options = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }

export async function managerCredentials(account, mode, password) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    return { error: 'Enter a password with 8 to 128 characters.' }
  }
  if (mode === 'signup' && account) return { error: 'Manager already registered. Log in instead.' }
  if (mode !== 'signup' && account?.role !== 'venue-manager') {
    return { error: 'Check your manager account details.' }
  }
  const salt = mode === 'login' ? account.salt : randomBytes(16).toString('hex')
  const hash = await derive(password, salt, 64, options)
  if (mode === 'login') {
    if (!timingSafeEqual(hash, Buffer.from(account.passwordHash, 'hex'))) {
      return { error: 'Check your manager account details.' }
    }
    return {}
  }
  return { salt, passwordHash: hash.toString('hex') }
}
