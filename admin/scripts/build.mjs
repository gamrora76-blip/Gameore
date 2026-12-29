import { build, context } from 'esbuild'
import { cp } from 'node:fs/promises'

const dev = process.argv.includes('--dev')
const options = {
  entryPoints: ['src/main.js'],
  bundle: true,
  outfile: dev ? 'public/app.js' : 'dist/app.js',
  external: ['./assets/*'],
  minify: !dev
}


if (dev) {
  const preview = await context(options)
  await preview.serve({
    servedir: 'public',
    fallback: 'public/index.html',
    host: '127.0.0.1',
    port: 5173
  })
  console.log('http://127.0.0.1:5173/login')
} else {
  await cp('public/assets', 'dist/assets', { recursive: true })
  await cp('public/index.html', 'dist/index.html')
  await build(options)
}
