import { fileURLToPath } from 'node:url'
import { createApp } from './src/app.js'
import { createDatabase } from './src/config/database.js'

if (import.meta.main) {
  try {
    process.loadEnvFile(fileURLToPath(new URL('./.env', import.meta.url)))
    const env = process.env
    const port = Number(env.PORT || 3000)
    const { users, isReady } = createDatabase(env)
    const demo = env.MSG91_TEST_MODE === 'true'
    const app = createApp(users, env, fetch, isReady)
    app.listen(port, '127.0.0.1', () => console.log('Listening on', port, demo ? 'Test OTP' : 'Live MSG91'))
  } catch (error) {
    console.error('Startup failed. Check .env and MongoDB connectivity.', error.name, error.code)
    process.exit(1)
  }
}
