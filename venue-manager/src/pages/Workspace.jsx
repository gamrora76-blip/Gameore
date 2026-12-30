import { useEffect, useRef, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import { today, dateAt, service } from '../data'
import { Stats, Charts, money, revenue } from './Dashboard'
import Operations from './Operations'

const fields = {
  bookings: 'customer venue branch facility date time amount',
  venues: 'venue description address contact image',
  branches: 'venue branch address contact status',
  facilities:
    'venue branch facility sport type capacity amenities image status',
  'operating-hours': 'venue branch day open close holiday status',
  pricing: 'venue branch facility rule amount start end',
  maintenance: 'venue branch facility start end reason status',
  profile: 'name email phone image',
  settings: 'bookings payments cancellations maintenance language',
}
const choices = {
  day: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],
  branches: ['Active', 'Inactive'],
  facilities: ['Active', 'Unavailable'],
  maintenance: ['Scheduled', 'In progress', 'Completed'],
  'operating-hours': ['Open', 'Closed'],
  type: ['Indoor', 'Outdoor'],
  rule: ['Base', 'Peak', 'Weekend', 'Holiday', 'Promotion'],
  language: ['English', 'Hindi', 'Kannada'],
}
const label = (key) => key[0].toUpperCase() + key.slice(1)
export function Table({ rows, columns, open }) {
  const [sort, setSort] = useState('')
  const [page, setPage] = useState(0)
  const [reverse, setReverse] = useState(false)
  const sorted = [...rows].sort((a, b) =>
    sort
      ? String(a[sort]).localeCompare(String(b[sort]), 'en', {
          numeric: true,
        }) * (reverse ? -1 : 1)
      : 0,
  )
  const index = Math.min(page, Math.max(0, Math.ceil(rows.length / 8) - 1))
  return (
    <section className="card scroll">
      {!rows.length ? (
        <p>No matching records</p>
      ) : (
        <table>
          <thead>
            <tr>
              {columns.map((key) => (
                <th key={key}>
                  <button
                    onClick={() => {
                      setReverse(sort === key && !reverse)
                      setSort(key)
                    }}
                  >
                    {label(key)} {sort === key ? (reverse ? '↓' : '↑') : ''}
                  </button>
                </th>
              ))}
              {open && <th>Details</th>}
            </tr>
          </thead>
          <tbody>
            {sorted.slice(index * 8, index * 8 + 8).map((row, i) => (
              <tr key={i}>
                {columns.map((key) => (
                  <td key={key}>
                    {key === 'status' || key === 'payment' ? (
                      <span className={'badge ' + row[key]}>{row[key]}</span>
                    ) : key === 'amount' || key === 'refund' ? (
                      money(row[key])
                    ) : key === 'rating' ? (
                      '★ '.repeat(row[key])
                    ) : (
                      row[key]
                    )}
                  </td>
                ))}
                {open && (
                  <td>
                    <button onClick={() => open(row)}>View</button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {rows.length > 8 && (
        <div className="line">
          <button disabled={!index} onClick={() => setPage(index - 1)}>
            Previous
          </button>
          {index + 1} / {Math.ceil(rows.length / 8)}
          <button
            disabled={(index + 1) * 8 >= rows.length}
            onClick={() => setPage(index + 1)}
          >
            Next
          </button>
        </div>
      )}
    </section>
  )
}
function Editor({ page, row, submit }) {
  const { data, venue, branch } = useOutletContext()
  const [draft, setDraft] = useState({ venue, branch, ...row })
  const [error, setError] = useState('')
  const [reading, setReading] = useState(false)
  function change(key, value) {
    setDraft(previous => ({
      ...previous,
      [key]: value,
      ...(key === 'venue'
        ? { branch: '', facility: '' }
        : key === 'branch'
          ? { facility: '' }
          : {}),
    }))
  }
  async function save(e) {
    e.preventDefault()
    if (reading) return
    if (draft.start >= draft.end || draft.open >= draft.close)
      return setError('End time must follow start time.')
    try {
      await submit(draft)
    } catch (err) {
      setError(err.message)
    }
  }
  return (
    <form onSubmit={save}>
      {fields[page].split(' ').map((key) => {
        const options =
          key === 'venue' && page !== 'venues'
            ? data.venues.map((v) => v.venue)
            : key === 'branch' && page !== 'branches'
              ? data.branches
                  .filter((b) => b.venue === draft.venue)
                  .map((b) => b.branch)
              : key === 'facility' && page !== 'facilities'
                ? data.facilities
                    .filter(
                      (f) =>
                        f.branch === draft.branch && f.venue === draft.venue,
                    )
                    .map((f) => f.facility)
                : key === 'status'
                  ? choices[page]
                  : page === 'settings' && key !== 'language'
                    ? ['On', 'Off']
                    : choices[key]
        const type = ['capacity', 'amount'].includes(key)
          ? 'number'
          : key === 'email'
            ? 'email'
            : ['holiday', 'date'].includes(key)
              ? 'date'
              : ['open', 'close', 'start', 'end', 'time'].includes(key)
                ? page === 'maintenance'
                  ? 'datetime-local'
                  : 'time'
                : 'text'
        return (
          <label key={key}>
            {label(key)}
            {key === 'image' ? (
              <>
                <input
                  type="file"
                  disabled={reading}
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    const file = e.target.files[0]
                    if (!file) return
                    if (file.size > 15_000_000 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
                      e.target.value = ''
                      return setError('Choose a PNG, JPEG or WebP up to 15 MB.')
                    }
                    setError('')
                    setReading(true)
                    const reader = new FileReader()
                    reader.onload = () => change(key, reader.result)
                    reader.onerror = () => setError('Could not read the selected image.')
                    reader.onloadend = () => setReading(false)
                    reader.readAsDataURL(file)
                  }}
                />
                {draft.image && <img src={draft.image} alt="Preview" />}
              </>
            ) : options ? (
              <select
                disabled={!!row.id && ["venue","branch","facility"].includes(key)}
                required
                value={draft[key] || ''}
                onChange={(e) => change(key, e.target.value)}
              >
                <option value="">Select</option>
                {options.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            ) : (
              <input
                required={key !== 'holiday'}
                readOnly={key === 'phone' || (!!row.id && ['venue','branch','facility'].includes(key))}
                step={key === 'amount' ? '0.01' : undefined}
                min={key === 'capacity' ? 1 : 0}
                type={type}
                value={draft[key] ?? ''}
                onChange={(e) =>
                  change(
                    key,
                    type === 'number' ? +e.target.value : e.target.value,
                  )
                }
              />
            )}
          </label>
        )
      })}
      {page === 'maintenance' && draft.start && draft.end && (
        <p>
          Blocked slots {draft.start} – {draft.end}
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={reading}>{reading ? "Reading photo..." : "Save changes"}</button>
    </form>
  )
}
export default function Workspace({ page }) {
  const { data, save, visible } = useOutletContext()
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [payment, setPayment] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [selected, setSelected] = useState(params.has('add') ? {} : null)
  const [editing, setEditing] = useState(params.has('add'))
  const dialog = useRef(null)
  useEffect(() => {
    if (params.has('add')) dialog.current?.showModal()
  }, [])
  const source = data[page] || data.bookings
  const rows = source
    .filter(visible)
    .filter(
      (r) =>
        Object.values(r).some((v) =>
          String(v).toLowerCase().includes(query.toLowerCase()),
        ) &&
        (!payment || r.payment === payment) &&
        (!status || r.status === status) &&
        (!from || r.date >= from) &&
        (!to || r.date <= to),
    )
  const columns = Object.keys(source[0] || {}).filter(
    (k) => !(k === 'id' && page !== 'bookings') && !['image', 'description', 'blocked','updatedAt'].includes(k),
  )
  function open(row, edit = false) {
    setSelected(row)
    setEditing(edit)
    dialog.current.showModal()
  }
  function close() {
    setSelected(null)
    if (params.has('add')) setParams({})
  }
  if (['slots', 'calendar', 'check-in'].includes(page))
    return <Operations page={page} />
  const editable = fields[page]
  const single = ['settings', 'profile'].includes(page)
  const reports = page === 'reports'
  const sum = (status) =>
    rows.filter((r) => r.status === status).reduce((s, r) => s + r.amount, 0)
  return (
    <>
      {!single && (
        <div className="actions">
          <input
            placeholder="Search records"
            aria-label="Search records"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {columns.includes('status') && (
            <select
              aria-label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">All statuses</option>
              {[...new Set(source.map((r) => r.status))].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          )}
          {columns.includes('date') && (
            <>
              <label>
                From{' '}
                <input
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </label>
              <label>
                To{' '}
                <input
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              </label>
            </>
          )}
          {page === 'bookings' && (
            <select
              aria-label="Payment"
              value={payment}
              onChange={(e) => setPayment(e.target.value)}
            >
              <option value="">All payments</option>
              <option>Paid</option>
              <option>Pending</option>
            </select>
          )}
          {editable && (
            <button className="primary" onClick={() => open({}, true)}>
              +{' '}
              {page === 'bookings'
                ? 'New Booking'
                : page === 'maintenance'
                  ? 'Schedule maintenance'
                  : 'Add ' + label(page.replace(/s$/, ''))}
            </button>
          )}
          {reports && (
            <button
              className="primary"
              onClick={() => {
                const csv = [
                  columns,
                  ...rows.map((row) => columns.map((key) => row[key])),
                ]
                  .map((row) =>
                    row
                      .map((v) => '"' + String(v).replaceAll('"', '""') + '"')
                      .join(','),
                  )
                  .join('\n')
                const a = document.createElement('a')
                a.href = URL.createObjectURL(
                  new Blob([csv], { type: 'text/csv' }),
                )
                a.download = 'gameora-report.csv'
                a.click()
                setTimeout(() => URL.revokeObjectURL(a.href), 1000)
              }}
            >
              Export CSV
            </button>
          )}
        </div>
      )}
      {page === 'payments' && (
        <Stats items={['Paid', 'Pending'].map((s) => [s, money(sum(s))])} />
      )}
      {page === 'reviews' && (
        <h2>
          Average rating{' '}
          {rows.length
            ? (rows.reduce((s, r) => s + r.rating, 0) / rows.length).toFixed(1)
            : '—'}{' '}
          / 5
        </h2>
      )}
      {reports ? (
        <>
          <Stats
            items={[
              [
                'Daily revenue',
                money(revenue(rows.filter((r) => r.date === today))),
              ],
              [
                'Weekly revenue',
                money(
                  revenue(
                    rows.filter((r) => r.date >= dateAt(-6) && r.date <= today),
                  ),
                ),
              ],
              [
                'Monthly revenue',
                money(
                  revenue(
                    rows.filter(
                      (r) =>
                        r.date.slice(0, 7) === today.slice(0, 7) &&
                        r.date <= today,
                    ),
                  ),
                ),
              ],
              [
                'Cancellations',
                rows.filter((r) => r.status === 'Cancelled').length,
                'CircleX',
              ],
            ]}
          />
          <div className="charts">
            <Charts rows={rows} />
            {['branch', 'facility'].map((key) => (
              <section key={key} className="card">
                <h2>{label(key)} performance</h2>
                {[...new Set(rows.map((r) => r[key]))].map((name) => {
                  const group = rows.filter((r) => r[key] === name)
                  return (
                    <p key={name}>
                      {name} · {group.length} bookings · {money(revenue(group))}
                    </p>
                  )
                })}
              </section>
            ))}
          </div>
        </>
      ) : single ? (
        <section className="card">
          {source[0].image && <img src={source[0].image} alt="Profile" />}
          {columns.map((k) => (
            <p key={k}>
              {label(k)} · {source[0][k]}
            </p>
          ))}
          <button className="primary" onClick={() => open(source[0], true)}>
            Edit
          </button>
          {page === 'settings' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault()
                const form = e.currentTarget
                try {
                  await service.password(Object.fromEntries(new FormData(form)))
                  form.reset()
                  setSelected({ message: 'Password updated.' })
                } catch (err) {
                  setSelected({ message: err.message })
                }
                setEditing(false)
                dialog.current.showModal()
              }}
            >
              <h2>Change password</h2>
              {['Current password', 'New password'].map((k) => (
                <label key={k}>
                  {k}
                  <input
                    required
                    name={k === 'Current password' ? 'currentPassword' : 'newPassword'}
                    type="password"
                    minLength={8}
                    maxLength={128}
                  />
                </label>
              ))}
              <button className="primary">Change password</button>
            </form>
          )}
        </section>
      ) : (
        <Table rows={rows} columns={columns} open={open} />
      )}
      <dialog ref={dialog} onClose={close}>
        <div className="line">
          <h2>{editing ? 'Edit details' : 'Details'}</h2>
          <button onClick={() => dialog.current.close()}>Close</button>
        </div>
        {selected &&
          (editing ? (
            <Editor
              page={page}
              row={selected}
              submit={async (draft) => {
                await save(page, draft, true)
                dialog.current.close()
              }}
            />
          ) : (
            <>
              {Object.entries(selected).map(([k, v]) =>
                k === 'image' ? (
                  <img key={k} src={v} alt="Preview" />
                ) : (
                  <p key={k}>
                    {label(k)} · {v}
                  </p>
                ),
              )}
              {editable && !selected.message && page !== 'bookings' && (
                <button className="primary" onClick={() => setEditing(true)}>
                  Edit
                </button>
              )}
              {page === 'notifications' && (
                <button
                  className="primary"
                  onClick={() => {
                    save(page, selected)
                    dialog.current.close()
                  }}
                >
                  Mark as {selected.status === 'Read' ? 'unread' : 'read'}
                </button>
              )}
            </>
          ))}
      </dialog>
    </>
  )
}
