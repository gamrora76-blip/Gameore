import { context } from 'esbuild'
const build = await context({entryPoints:['src.js'], bundle:true, outfile:'public/app.js'})
await build.watch()
console.log('Watching admin files. Open http://127.0.0.1:3000/admin/ with the shared backend running.')
