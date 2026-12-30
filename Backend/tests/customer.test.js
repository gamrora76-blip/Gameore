import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createApp } from '../src/app.js'
import { digest } from '../src/auth/session.js'
import { workspace } from '../src/venue-manager/workspace.js'

test('customers see approved facilities, save them and reserve only available priced hours', async t => {
  const a = { _id: '1', name: 'Sam' }
  const b = { _id: '2', name: 'Sam' }
  const manager = { _id: 'manager:3', role: 'venue-manager', name: 'Owner' }
  const data = manager.workspace = workspace(manager)
  data.version = 1
  data.venues.push({ id: 'v1', address: 'Park', venue: 'Arena', status: 'Pending' })
  data.branches.push({ venue: 'Arena', branch: 'City', status: 'Active', address: 'Park' })
  const court = { id: 'f1', venue: 'Arena', branch: 'City', facility: 'Court', sport: 'Tennis', type: 'Indoor', status: 'Active' }
  data.facilities.push(court)
  data.pricing.push({ facility: 'Court', rule: 'Base', start: '08:00', end: '12:00', amount: 500 })
  let racing = false
  const users = {
    find() { return [structuredClone(manager)] },
    async findOne(filter) {
      if (racing && filter['workspace.facilities.id']) {
        const copy = structuredClone(manager)
        await new Promise(resolve => setTimeout(resolve, 50))
        return copy
      }
      if (filter['workspace.facilities.id'] === 'f1') return structuredClone(manager)
      const hash = filter['session.hash']
      return [a,b,manager].find((_,i) => digest(String(i+1).repeat(64)) === hash)
    },
    findOneAndUpdate(filter, change) {
      const account = filter._id === '1' ? a : b
      if (change.$addToSet) account.saved = [change.$addToSet.saved]
      if (change.$pull) account.saved = []
      if (Array.isArray(change)) account.customerRef ??= change[0].$set.customerRef.$ifNull[1]
      return account
    },
    updateOne(filter, update) {
      assert.equal(filter._id, manager._id)
      if (filter['workspace.version'] !== data.version) return { matchedCount: 0 }
      data.version += update.$inc['workspace.version']
      data.bookings.push(update.$push['workspace.bookings'])
      data.notifications.unshift(...update.$push['workspace.notifications'].$each)
      return { matchedCount: 1 }
    }
  }
  const server = createApp(users, { MSG91_TEST_MODE: 'true' }).listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  async function request(path, body, session = '1', status = 200) {
    const res = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + path, {
      method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined,
      headers: { cookie: 'session=' + session.repeat(64), 'Content-Type': 'application/json' }
    })
    if (racing) return res.status
    const result = await res.json()
    assert.equal(res.status, status, JSON.stringify(result))
    return result
  }
  const home = 'customer/dashboard'
  const path = 'customer/facilities/f1/'
  await request(home, null, '', 401)
  await request(home, null, '3', 403)
  const { days, venues } = await request(home)
  assert.deepEqual(venues, [])
  const date = days[0]
  const times = path + 'slots?date=' + date
  await request(times, null, '1', 404)
  data.venues[0].status = 'Approved'
  const branches = data.branches
  const facilities = data.facilities
  data.branches = []
  data.facilities = []
  const approved = (await request(home)).venues
  assert.equal(approved.length, 1)
  assert.equal(approved[0].name, 'Arena')
  assert.equal(approved[0].price, null)
  data.venues[0].status = 'Rejected'
  assert.deepEqual((await request(home)).venues, [])
  data.venues[0].status = 'Approved'
  data.branches = branches
  data.facilities = facilities
  court.status = 'Unavailable'
  assert.equal((await request(home)).venues[0].id, 'v1')
  await request(times, null, '1', 404)
  court.status = 'Active'
  const ready = (await request(home)).venues
  assert.equal(ready.length, 1)
  assert.equal(ready[0].price, 500)
  await request(path + 'saved', { saved: true })
  assert.deepEqual((await request(home)).saved, ['f1'])
  assert.deepEqual((await request(home, null, '2')).saved, [])
  await request(path + 'saved', { saved: false })
  assert.deepEqual((await request(home)).saved, [])
  data.slots.push('f1:' + date + ':480')
  data.maintenance.push({ facility: 'Court', start: date + 'T09:30', end: date + 'T10:00' })
  assert.deepEqual((await request(times)).slots.map(s => s.time), ['10:00','11:00'])
  const book = path + 'bookings'
  const attempt = { date, time: '10:00', price: 500, customer: 'Forged', payment: 'Paid' }
  await request(book, { ...attempt, price: 1 }, '1', 409)
  await request(book, { ...attempt, time: '08:00' }, '1', 409)
  const booked = await request(book, attempt, '1', 201)
  await request(book, attempt, '2', 409)
  assert.equal((await request(home)).bookings[0].id, booked.id)
  assert.deepEqual((await request(home, null, '2')).bookings, [])
  const record = (await request('venue-manager/workspace', null, '3')).bookings[0]
  assert.equal(record.customerRef, undefined)
  assert.equal(record.customer, 'Sam')
  assert.equal(record.payment, 'Pending')
  assert.equal(record.amount, 500)
  assert.equal(data.notifications.length, 1)
  assert.deepEqual((await request(times)).slots.map(s => s.time), ['11:00'])
  racing = true
  const race = await Promise.all(['1','2'].map(id => request(book, { ...attempt, time: '11:00' }, id)))
  assert.deepEqual(race.sort(), [201,409])
  assert.equal(data.bookings.length, 2)
})
