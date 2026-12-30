import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createApp } from '../src/app.js'
import { digest } from '../src/auth/session.js'
import { workspace } from '../src/venue-manager/workspace.js'

test('admin dashboard, manager decisions, preferences and access control', async t => {
  const admin = { _id: '919876543210', name: 'Reviewer' }
  const manager = { _id: 'manager:919999999999', name: 'Owner', role: 'venue-manager' }
  const data = manager.workspace = workspace(manager)
  data.version = 1
  data.venues.push({ id: 'v1', venue: 'Arena', status: 'Pending', image: 'private' })
  data.branches.push({ venue: 'Arena', branch: 'North' })
  data.facilities.push({ venue: 'Arena', sport: 'Cricket' })
  const date = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' })
  data.bookings.push({ id: 'b1', date, venue: 'Arena', amount: 300, payment: 'Pending' })
  const users = {
    findOne(query) {
      const hash = query['session.hash']
      if (hash === digest('a'.repeat(64))) return admin
      if (hash === digest('b'.repeat(64))) return manager
    },
    find(query) {
      assert.equal(query.role, 'venue-manager')
      return [manager]
    },
    updateOne(filter, update) {
      if (filter._id === admin._id) {
        Object.assign(admin, update.$set)
      } else {
        const target = filter['workspace.venues'].$elemMatch
        const venue = data.venues.find(v => v.id === target.id && v.status !== target.status.$ne)
        if (!venue || filter['workspace.version'] !== data.version) return { matchedCount: 0 }
        venue.status = update.$set['workspace.venues.$.status']
        data.version += update.$inc['workspace.version']
        data.notifications.push(update.$push['workspace.notifications'])
      }
      return { matchedCount: 1 }
    }
  }
  const app = createApp(users, { ADMIN_PHONES: admin._id, WIDGET_ID: 'widget', AUTHKEY: 'key' })
  const server = app.listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  async function request(path, body, status = 200, session = 'a') {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + path, {
      method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined,
      headers: { 'Content-Type': 'application/json', cookie: 'session=' + session.repeat(64) }
    })
    assert.equal(response.status, status)
    return response.json()
  }
  await request('admin/dashboard', null, 401, '')
  await request('admin/dashboard', null, 403, 'b')
  const report = await request('admin/dashboard')
  assert.equal(report.bookings[0].collected, 0)
  assert.equal(report.venues[0].image, undefined)
  assert.equal(report.venues[0].sport, 'Cricket')
  const path = 'admin/venues/v1/review'
  const decision = { version: 1, status: 'Approved' }
  await request(path, decision, 403, 'b')
  await request(path, { ...decision, status: 'Invalid' }, 400)
  await request(path, decision)
  await request(path, { ...decision, status: 'Rejected' }, 409)
  const updated = await request('venue-manager/workspace', null, 200, 'b')
  assert.equal(updated.venues[0].status, 'Approved')
  assert.equal(updated.notifications.length, 1)
  await request(path, { version: 2, status: 'Rejected' })
  await request('admin/preferences', { days: 90 })
  const latest = await request('admin/dashboard')
  assert.equal(latest.days, 90)
  assert.equal(latest.venues[0].status, 'Rejected')
})
