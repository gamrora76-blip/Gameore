import { MongoClient } from 'mongodb'

export function createDatabase(env) {
  const client = new MongoClient(env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 })
  const db = client.db(env.MONGODB_DB || (client.db().databaseName === 'test' ? 'gameore' : undefined))
  const demo = env.MSG91_TEST_MODE === 'true'
  const users = db.collection(demo ? 'demo_users' : 'users')
  let ready = false
  async function connect() {
    try {
      await client.connect()
      await users.createIndex({ 'session.hash': 1 }, { sparse: true })
      ready = true
      console.log('MongoDB connected')
    } catch (error) {
      console.error('Database unavailable, retrying in 30 seconds.', error.name)
      setTimeout(connect, 30000).unref()
    }
  }
  void connect()
  return { users, isReady: () => ready }
}
