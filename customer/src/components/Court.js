import { createElement as h } from 'react'

const colors = [
  ['#106852','#2d985c'], ['#04553e','#10836a'], ['#12357a','#3275c5'],
  ['#8c3720','#cc6640'], ['#783a17','#df904d'], ['#135874','#2ca4b3']
]

export default function Court({ id }) {
  const [edge, floor] = colors[id]
  const cricket = id === 0
  return h('svg', { viewBox: '0 0 400 164', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': true },
    h('rect', { width: 400, height: 164, fill: edge }),
    h('g', { transform: 'rotate(-15 200 82)', stroke: '#ffffffbb', strokeWidth: 2, fill: 'none' },
      h('rect', { x: 33, y: -13, width: 334, height: 190, rx: cricket ? 95 : 0, fill: floor }),
      Array.from({ length: 7 }, (_, i) => h('rect', { key: i, x: 70+i*42, y: 0, width: 21, height: 164, stroke: 'none', fill: '#ffffff0b' })),
      cricket ? h('g', null,
        h('ellipse', { cx: 200, cy: 82, rx: 120, ry: 68, strokeDasharray: '5 5' }),
        h('rect', { x: 140, y: 66, width: 120, height: 32, fill: '#dbb676', stroke: 'none' }),
        h('path', { d: 'M151 62v40m98-40v40M145 75v14m110-14v14' })
      ) : id === 1 || id === 4 ? h('g', null,
        h('circle', { cx: 200, cy: 82, r: 32 }),
        h('path', { d: 'M200-13v190M33 30h59v104H33m0-75h23v46H33M367 30h-59v104h59m0-75h-23v46h23' })
      ) : h('g', null,
        h('path', { d: 'M33 6h334M33 158h334M61-13v190M339-13v190M132-13v190M268-13v190M61 82h71m136 0h71' }),
        h('path', { d: 'M201-30v230', stroke: '#00163466', strokeWidth: 9 }),
        h('path', { d: 'M198-30v230', stroke: 'white', strokeWidth: 3 })
      )
    )
  )
}
