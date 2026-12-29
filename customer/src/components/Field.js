import { createElement as h } from 'react'

export default function Field({ label, icon, id, ...props }) {
  return h('div', { className: 'field' },
    h('label', { htmlFor: id }, label),
    h('div', { className: 'input' },
      h(icon, { size: 19, 'aria-hidden': true }),
      h('input', { id, required: true, ...props })
    )
  )
}
