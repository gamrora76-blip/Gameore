import { build, context } from 'esbuild'
import { cp } from 'node:fs/promises'

const dev = process.argv.includes('--dev')
const options = {
  entryPoints: ['src/main.js'],
  bundle: true,
  outfile: 'dist/app.js',
  external: ['./assets/*'],
  minify: !dev
}


await cp('public/assets', 'dist/assets', { recursive: true })
await cp('public/index.html', 'dist/index.html')
if (dev) {
  const preview = await context(options)
  await preview.watch()
  console.log('Watching admin sources. Open http://127.0.0.1:3000/admin/ with the shared server running.')
} else {
  await build(options)
}
