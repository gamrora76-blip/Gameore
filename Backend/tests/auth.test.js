import test from 'node:test'
import assert from 'node:assert/strict'

import { createApp } from '../src/app.js'

for (const demo of [true, false]) {
test(demo ? 'demo authentication' : 'MSG91 authentication', async t => {
  let user
  const users = {
    findOne(query) {
      if (query._id) return user?._id === query._id && user
      return user?.session?.hash === query['session.hash'] && user
    },
    insertOne(doc) { user = doc },
    updateOne(query, change) {
      if (change.$unset && user.session.hash === query['session.hash']) delete user.session
      if (change.$set) Object.assign(user, change.$set)
      return { matchedCount: 1 }
    }
  }
  const env = { MSG91_TEST_MODE: String(demo), WIDGET_ID: 'widget', TOKEN_AUTH: 'token', ADMIN_PHONES: '9876543210' }
  async function transport(url, options) {
    assert.equal(demo, false)
    const body = JSON.parse(options.body)
    assert.equal(body.tokenAuth, 'token')
    if (url.endsWith('/sendOtp')) {
      assert.equal(body.identifier, '919876543210')
      return Response.json({ type: 'success', message: 'request' })
    }
    assert.equal(body.reqId, 'request')
    return Response.json({ type: body.otp === '123456' ? 'success' : 'error', message: 'verified' })
  }
  const server = createApp(users, env, transport).listen(0, '127.0.0.1')
  t.after(() => server.close())
  await new Promise(resolve => server.once('listening', resolve))
  let cookie = ''
  async function api(path, body, status = 200) {
    const res = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + path, {
      method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', cookie },
      body: JSON.stringify(body)
    })
    assert.equal(res.status, status)
    if (path.endsWith('verify') && res.ok) cookie = res.headers.get('set-cookie').split(';')[0]
    if (status !== 204) return res.json()
  }
  const details = { phone: '9876543210', name: 'Sam', signup: true }
  await api('admin/auth/otp', { ...details, phone: '8765432109', isAdmin: true }, 403)
  if (demo) {
    await api('admin/auth/otp', details, 403)
  } else {
    const challenge = await api('admin/auth/otp', details)
    assert.ok(challenge.expires > Date.now())
    assert.equal(challenge.demoCode, undefined)
    const proof = { id: challenge.id, code: '123456' }
    await api('auth/verify', proof, 400)
    await api('admin/auth/verify', { ...proof, code: '000000' }, 400)
    await api('admin/auth/verify', proof)
    assert.equal(user.role, 'admin')
    assert.equal((await api('admin/me')).isAdmin, true)
    await api('admin/auth/logout', {}, 204)
    await api('admin/me', undefined, 401)
    const login = await api('admin/auth/otp', { phone: details.phone, signup: false })
    await api('admin/auth/verify', { id: login.id, code: '123456' })
    assert.equal((await api('admin/me')).name, 'Sam')
    await api('admin/auth/logout', {}, 204)
    user = undefined
  }
  const issue = async () => {
    const { id, demoCode } = await api('otp', { ...details, role: 'admin' })
    assert.equal(Boolean(demoCode), demo)
    return { id, code: demoCode || "123456" }
  }
  await api('admin/me', undefined, 401)
  await api('venue-manager/me', undefined, 401)
  await api('auth/otp', {}, 400)
  const old = await issue()
  const current = await issue()
  await api('verify', old, 400)
  await api('verify', current)
  assert.equal(user.role, 'customer')
  await api('verify', current, 400)
  assert.equal((await api('me')).name, 'Sam')
  assert.equal((await api('me')).isAdmin, !demo)
  await api('customer/me')
  await api('admin/me', undefined, demo ? 403 : 200)
  await api('venue-manager/me', undefined, 403)
  user.role = 'venue-manager'
  await api('venue-manager/me', undefined, demo ? 403 : 200)
  await api('auth/logout', {}, 204)
  await api('me', undefined, 401)
  await api('otp', details, 409)
  details.signup = false
  const locked = await issue()
  for (let i = 0; i < 5; i++) await api('verify', { ...locked, code: '0000' }, 400)
  await api('verify', locked, 400)
  await api('verify', await issue())
  assert.equal((await api('me')).phone, '919876543210')
})
}
