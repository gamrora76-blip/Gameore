import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createApp } from '../src/app.js'

test('manager signup, password login, OTP reset and logout', async t => {
  let account
  const users = {
    findOne(query) {
      if (query._id) return query._id === account?._id ? account : null
      return account?.session?.hash === query['session.hash'] ? account : null
    },
    insertOne(doc) { account = doc },
    updateOne(query, change) {
      if (change.$unset) delete account.session
      else {
        assert.equal(query.passwordHash, account.passwordHash)
        Object.assign(account, change.$set)
      }
      return { matchedCount: 1 }
    }
  }
  const app = createApp(users, { MSG91_TEST_MODE: 'true' })
  const server = app.listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  let cookie = ''
  async function request(path, body, status = 200) {
    const res = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + path, {
      method: body ? 'POST' : 'GET', body: JSON.stringify(body),
      headers: { cookie, 'Content-Type': 'application/json' }
    })
    assert.equal(res.status, status)
    if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0]
    if (status !== 204) return res.json()
  }
  const auth = 'venue-manager/auth/'
  const details = { name: 'Sam', phone: '9876543210', password: 'test-password' }
  const issue = (mode, extra, status) => request(auth + 'otp', { ...details, mode, ...extra }, status)
  const verify = ({ id, demoCode }) => request(auth + 'verify', { id, code: demoCode })
  const signup = await issue('signup')
  assert.equal(account, undefined)
  await request('auth/verify', { id: signup.id, code: signup.demoCode }, 400)
  await verify(signup)
  assert.ok(account.passwordHash && !account.password)
  assert.equal((await request('venue-manager/me')).phone, '919876543210')
  await request('admin/me', undefined, 403)
  await request(auth + 'logout', {}, 204)
  await request('venue-manager/me', undefined, 401)
  await issue('login', { password: 'bad-password' }, 400)
  await verify(await issue('login', { remember: true }))
  assert.ok(account.session.expires > Date.now() + 29 * 86400000)
  const old = account.passwordHash
  const reset = await issue('reset', { password: 'new-password' })
  assert.equal(account.passwordHash, old)
  await verify(reset)
  assert.notEqual(account.passwordHash, old)
  await issue('login', {}, 400)
  await verify(await issue('login', { password: 'new-password' }))
})
