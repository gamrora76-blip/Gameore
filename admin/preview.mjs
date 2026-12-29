import { context } from 'esbuild'
const build = await context({entryPoints:['src.js'], bundle:true, outfile:'public/app.js'})
await build.serve({servedir:'public', fallback:'public/index.html', host:'127.0.0.1', port:5173})
console.log('http://127.0.0.1:5173')

