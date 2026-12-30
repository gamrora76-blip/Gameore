import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { Binary } from 'mongodb'
import { createApp } from '../src/app.js'

test('manager photo limit, retrieval and ownership', async t => {
  const owner = { _id: 'manager:1', name: 'Sam', role: 'venue-manager' }
  let photo
  const photos = {
    insertOne(doc) { photo = { ...doc, bytes: new Binary(doc.bytes) } },
    findOne(query) { return query.owner === photo.owner && query._id === photo._id ? photo : null }
  }
  const users = {
    collectionName: 'demo_users',
    db: { collection: () => photos },
    findOne: () => structuredClone(owner),
    updateOne(filter, update) {
      owner.workspace = update.$set.workspace
      return { matchedCount: 1 }
    }
  }
  const server = createApp(users, { MSG91_TEST_MODE: 'true' }).listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const url = 'http://127.0.0.1:' + server.address().port
  const bytes = Buffer.alloc(15_000_001)
  bytes.write('89504e470d0a1a0a', 'hex')
  function upload(size) {
    const item = { venue: 'Park', address: 'Street', contact: '9876543210', description: 'Court',
      image: 'data:image/png;base64,' + bytes.subarray(0,size).toString('base64') }
    return fetch(url + '/api/venue-manager/workspace', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ version: 0, page: 'venues', item })
    })
  }
  const rejected = await upload(15_000_001)
  assert.equal(rejected.status, 400)
  assert.match((await rejected.json()).error, /15 MB/)
  assert.equal(photo, undefined)
  const result = await upload(15_000_000)
  assert.equal(result.status, 200)
  const path = (await result.json()).venues[0].image
  assert.ok(path.startsWith('/api/venue-manager/photos/'))
  const response = await fetch(url + path)
  assert.equal(response.headers.get('content-type'), 'image/png')
  assert.equal((await response.arrayBuffer()).byteLength, 15_000_000)
  owner._id = 'manager:2'
  assert.equal((await fetch(url + path)).status, 404)
})
