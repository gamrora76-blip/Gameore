import { useState, useRef } from 'react'
import { useOutletContext } from 'react-router-dom'
import { ScanLine } from 'lucide-react'
import { today } from '../data'
import { Table } from './Workspace'

export default function Operations({ page }) {
  const { data, visible, save } = useOutletContext()
  const [date, setDate] = useState(today)
  const [facility, setFacility] = useState('')
  const [view, setView] = useState('Weekly')
  const [duration, setDuration] = useState(60)
  const [result, setResult] = useState('')
  const [booking, setBooking] = useState(null)
  const dialog = useRef(null)
  const facilities = data.facilities.filter(visible)
  const selected =
    facilities.find((f) => f.facility === facility) || facilities[0]
  const rows = data.bookings.filter(visible)
  if (page === 'check-in')
    return (
      <>
        <section className="card scanner">
          <ScanLine size={96} />
          <h2>Demo QR check-in</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const id = new FormData(e.target)
                .get('reference')
                .trim()
                .toUpperCase()
              const match = rows.find((b) => b.id === id)
              setBooking(match)
              setResult(
                !match
                  ? 'Unknown booking'
                  : match.status === 'Cancelled'
                    ? 'Booking cancelled'
                    : match.status === 'Checked in'
                      ? 'Already checked in'
                      : 'Demo reference verified',
              )
            }}
          >
            <label>
              Booking reference
              <input name="reference" required placeholder="GB1025" />
            </label>
            <button className="primary">Verify reference</button>
          </form>
          <p role="status">{result}</p>
          {booking && (
            <p>
              {booking.customer} · {booking.facility} · {booking.date}{' '}
              {booking.time}
            </p>
          )}
          {result === 'Demo reference verified' && (
            <button
              className="primary"
              onClick={() => {
                const entry = { ...booking, status: 'Checked in' }
                save(
                  'bookings',
                  data.bookings.map((b) => (b === booking ? entry : b)),
                )
                save('check-in', [...data['check-in'], entry])
                setResult('Demo check-in recorded')
              }}
            >
              Check in
            </button>
          )}
        </section>
        <h2>Check-in history</h2>
        <Table
          rows={rows.filter((b) => b.status === 'Checked in')}
          columns={['id', 'customer', 'date', 'time', 'facility']}
        />
      </>
    )
  const calendar = page === 'calendar'
  const day = new Date(date + 'T12:00:00')
  const start = new Date(day)
  if (view === 'Weekly') start.setDate(day.getDate() - ((day.getDay() + 6) % 7))
  if (view === 'Monthly') start.setDate(1)
  const count =
    view === 'Monthly'
      ? new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate()
      : view === 'Weekly'
        ? 7
        : 1
  const schedule = data['operating-hours'].find(
    (r) =>
      r.branch === selected?.branch &&
      r.venue === selected?.venue &&
      r.day === day.toLocaleDateString('en', { weekday: 'long' }),
  )
  const minutes = (value) =>
    Number(value.slice(0, 2)) * 60 + Number(value.slice(3))
  const opening = minutes(schedule?.open || '06:00')
  const closing = minutes(schedule?.close || '22:00')
  const slots = Array.from(
    { length: Math.max(0, Math.floor((closing - opening) / duration)) },
    (_, i) => {
      const n = opening + i * duration
      const time =
        String(Math.floor(n / 60)).padStart(2, '0') +
        ':' +
        String(n % 60).padStart(2, '0')
      const key = selected?.facility + date + time
      const maintenance = data.maintenance.some(
        (m) =>
          m.facility === selected?.facility &&
          m.status !== 'Completed' &&
          (m.start.slice(0, 10) < date ||
            (m.start.slice(0, 10) === date &&
              minutes(m.start.slice(11)) < n + duration)) &&
          m.end > date + 'T' + time,
      )
      const booked = rows.find(
        (b) =>
          b.facility === selected?.facility &&
          b.date === date &&
          b.status !== 'Cancelled' &&
          minutes(b.time) < n + duration &&
          minutes(b.time) + 60 > n,
      )
      const blocked = data.slots.includes(key)
      const status = booked
        ? booked.payment === 'Pending'
          ? 'Reserved'
          : 'Booked'
        : maintenance || blocked
          ? 'Blocked'
          : 'Available'
      return (
        <button
          key={key}
          disabled={!!booked || maintenance}
          className={'card ' + status}
          onClick={() =>
            save(
              'slots',
              blocked
                ? data.slots.filter((k) => k !== key)
                : [...data.slots, key],
            )
          }
        >
          <strong>{time}</strong>
          <span>{status}</span>
          {!booked && !maintenance && (blocked ? 'Unblock' : 'Block')}
        </button>
      )
    },
  )
  return (
    <>
      <div className="actions">
        <label>
          Date{' '}
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value || today)}
          />
        </label>
        <select
          aria-label="Facility"
          value={
            calendar && facilities.some((f) => f.facility === facility)
              ? facility
              : calendar
                ? ''
                : selected?.facility || ''
          }
          onChange={(e) => setFacility(e.target.value)}
        >
          {calendar && <option value="">All facilities</option>}
          {facilities.map((f) => (
            <option key={f.facility}>{f.facility}</option>
          ))}
        </select>
        {calendar ? (
          <select
            aria-label="View"
            value={view}
            onChange={(e) => setView(e.target.value)}
          >
            {['Daily', 'Weekly', 'Monthly'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        ) : (
          <select
            aria-label="Slot duration"
            value={duration}
            onChange={(e) => setDuration(+e.target.value)}
          >
            {[30, 60, 90, 120].map((n) => (
              <option key={n} value={n}>
                {n} minutes
              </option>
            ))}
          </select>
        )}
      </div>
      {calendar ? (
        <div className="calendar">
          {Array.from({ length: count }, (_, i) => {
            const d = new Date(start)
            d.setDate(start.getDate() + i)
            return (
              <section key={i} className="card">
                <strong>
                  {d.toLocaleDateString('en-IN', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                  })}
                </strong>
                {rows
                  .filter(
                    (b) =>
                      b.date === d.toLocaleDateString('sv-SE') &&
                      (!facilities.some((f) => f.facility === facility) ||
                        b.facility === facility),
                  )
                  .map((b) => (
                    <button
                      key={b.id}
                      className={'badge ' + b.status}
                      onClick={() => {
                        setBooking(b)
                        dialog.current.showModal()
                      }}
                    >
                      {b.time} {b.customer}
                    </button>
                  ))}
              </section>
            )
          })}
        </div>
      ) : !selected ? (
        'No facilities'
      ) : schedule?.status === 'Closed' || schedule?.holiday === date ? (
        'Closed for this date'
      ) : (
        <div className="stats">{slots}</div>
      )}
      <dialog ref={dialog}>
        <h2>Booking details</h2>
        {booking &&
          Object.entries(booking).map(([k, v]) => (
            <p key={k}>
              {k} · {v}
            </p>
          ))}
        <button onClick={() => dialog.current.close()}>Close</button>
      </dialog>
    </>
  )
}
