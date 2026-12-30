import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import {
  Building2,
  MapPin,
  Trophy,
  Clock,
  IndianRupee,
  BookOpen,
  CalendarDays,
  QrCode,
  ChartNoAxesCombined,
  CircleX,
  ScanLine,
  Plus,
} from 'lucide-react'
const Icons = {
  Building2,
  MapPin,
  Trophy,
  Clock,
  IndianRupee,
  BookOpen,
  CalendarDays,
  QrCode,
  ChartNoAxesCombined,
  CircleX,
  ScanLine,
  Plus,
}
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { today, dateAt } from '../data'

export const money = (n) => '₹' + n.toLocaleString('en-IN')
export const revenue = (rows) =>
  rows.reduce(
    (sum, b) =>
      sum + (b.payment === 'Paid' && b.status !== 'Cancelled' ? b.amount : 0),
    0,
  )
export function Stats({ items }) {
  return (
    <div className="stats">
      {items.map(([label, value, icon]) => {
        const Icon = Icons[icon || 'IndianRupee']
        return (
          <section className="card" key={label}>
            <Icon />
            <span>{label}</span>
            <strong>{value}</strong>
          </section>
        )
      })}
    </div>
  )
}
export function Charts({ rows }) {
  const [days, setDays] = useState(7)
  const values = Array.from({ length: days }, (_, i) => {
    const date = dateAt(i - days + 1)
    const entries = rows.filter((b) => b.date === date)
    return {
      day: date.slice(5),
      Revenue: revenue(entries),
      Bookings: entries.length,
    }
  })
  const sports = [...new Set(rows.map((b) => b.sport))].map((sport) => ({
    sport,
    Bookings: rows.filter((b) => b.sport === sport).length,
  }))
  return (
    <>
      <section className="card wide">
        <div className="line">
          <h2>Revenue</h2>
          <select
            aria-label="Revenue period"
            value={days}
            onChange={(e) => setDays(+e.target.value)}
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
          </select>
        </div>
        <strong className="total">
          {money(values.reduce((sum, v) => sum + v.Revenue, 0))}
        </strong>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={values}>
            <defs>
              <linearGradient id="income" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#14a66b" stopOpacity=".26" />
                <stop offset="1" stopColor="#14a66b" stopOpacity=".02" />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#edf1ef" />
            <XAxis dataKey="day" axisLine={false} tickLine={false} />
            <YAxis width={48} axisLine={false} tickLine={false} />
            <Tooltip formatter={money} />
            <Area
              type="monotone"
              dataKey="Revenue"
              stroke="#07965a"
              strokeWidth={3}
              fill="url(#income)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </section>
      {['Booking trends', 'Popular sports'].map((label, i) => (
        <section className="card" key={label}>
          <h2>{label}</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={i ? sports : values}>
              <XAxis
                dataKey={i ? 'sport' : 'day'}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip />
              <Bar
                dataKey="Bookings"
                fill={i ? '#4268a5' : '#12a86c'}
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </section>
      ))}
    </>
  )
}
export default function Dashboard() {
  const { data, visible } = useOutletContext()
  const rows = data.bookings.filter(visible)
  const active = rows.filter((b) => b.status !== 'Cancelled')
  const daily = active.filter((b) => b.date === today)
  const upcoming = active
    .filter((b) => b.date > today)
    .sort((a, b) => a.date.localeCompare(b.date))
  const enabled = data.facilities.filter(
    (f) => visible(f) && f.status === 'Active',
  )
  const facilities = enabled.length
  const minutes = t => Number(t.slice(0,2)) * 60 + Number(t.slice(3))
  const weekday = new Date().toLocaleDateString('en', { weekday: 'long' })
  let free = 0
  for (const f of enabled) {
    const hours = data['operating-hours'].filter(h => h.branch === f.branch)
    const schedule = hours.find(h => h.day === weekday)
    if (schedule?.status === 'Closed' || hours.some(h => h.holiday === today) ||
        !data.branches.some(b => b.branch === f.branch && b.status === 'Active')) continue
    for (let t = minutes(schedule?.open || '06:00'); t + 60 <= minutes(schedule?.close || '22:00'); t += 60) {
      const stamp = n => today + 'T' + String(Math.floor(n / 60)).padStart(2,'0') + ':' + String(n % 60).padStart(2,'0')
      if (daily.some(b => b.facility === f.facility && Math.abs(minutes(b.time) - t) < 60)) continue
      if ([t,t+30].some(n => data.slots.includes(f.id + ':' + today + ':' + n))) continue
      if (data.maintenance.some(m => m.facility === f.facility && m.status !== 'Completed' && m.start < stamp(t+60) && m.end > stamp(t))) continue
      free++
    }
  }
  const stats = [
    ['Total venues', data.venues.filter(visible).length, 'Building2'],
    ['Total branches', data.branches.filter(visible).length, 'MapPin'],
    ['Active facilities', facilities, 'Trophy'],
    ["Today's bookings", daily.length, 'BookOpen'],
    ['Upcoming bookings', upcoming.length, 'CalendarDays'],
    ['Available slots', free, 'Clock'],
    ["Today's revenue", money(revenue(daily))],
    [
      'Monthly revenue',
      money(
        revenue(
          active.filter(
            (b) => b.date.slice(0, 7) === today.slice(0, 7) && b.date <= today,
          ),
        ),
      ),
    ],
    ['Cancelled bookings', rows.length - active.length, 'CircleX'],
    [
      "Today's check-ins",
      daily.filter((b) => b.status === 'Checked in').length,
      'ScanLine',
    ],
  ]
  return (
    <>
      <div className="actions">
        {[
          ['venues', 'Add Venue', 'Building2'],
          ['branches', 'Add Branch', 'MapPin'],
          ['facilities', 'Add Facility', 'Plus'],
          ['slots', 'Configure Slots', 'Clock'],
          ['check-in', 'Scan QR Code', 'QrCode'],
          ['reports', 'View Reports', 'ChartNoAxesCombined'],
        ].map(([path, label, icon], i) => {
          const Icon = Icons[icon]
          return (
            <Link key={path} to={'/' + path + (i < 3 ? '?add=1' : '')}>
              <Icon />
              {label}
            </Link>
          )
        })}
      </div>
      <Stats items={stats} />
      <div className="charts">
        <Charts rows={active} />
        <section className="card">
          <h2>Slot availability</h2>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={[
                  { name: 'Available', value: free },
                  { name: 'Booked', value: daily.length },
                ]}
                dataKey="value"
                innerRadius={55}
                outerRadius={78}
              >
                <Cell fill="#0ca66a" />
                <Cell fill="#d5e2eb" />
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="line">
            <span>{free} available</span>
            <span>{daily.length} booked</span>
          </div>
        </section>
        <section className="card wide">
          <div className="line">
            <h2>Recent bookings</h2>
            <Link to="/bookings?add=1">+ New Booking</Link>
            <Link to="/bookings">View all</Link>
          </div>
          <div className="scroll">
            <table>
              <tbody>
                {daily.map((b) => (
                  <tr key={b.id}>
                    <td>{b.customer}</td>
                    <td>{b.facility}</td>
                    <td>{b.time}</td>
                    <td>{money(b.amount)}</td>
                    <td>{b.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!daily.length && 'No bookings today'}
        </section>
        {[
          [
            'Upcoming bookings',
            'calendar',
            upcoming
              .slice(0, 4)
              .map((b) => b.customer + ' · ' + b.date + ' ' + b.time),
          ],
          [
            'Venue approval',
            'venues',
            data.venues.filter(visible).map((v) => v.venue + ' · ' + v.status),
          ],
          [
            'Recent notifications',
            'notifications',
            data.notifications.map((n) => n.message),
          ],
          [
            'Maintenance alerts',
            'maintenance',
            data.maintenance
              .filter(visible)
              .map((m) => m.facility + ' · ' + m.reason),
          ],
        ].map(([title, path, items]) => (
          <section className="card" key={path}>
            <Link to={'/' + path}>
              <h2>{title}</h2>
            </Link>
            {items.map((item, i) => (
              <p key={i}>{item}</p>
            ))}
            {!items.length && 'No records'}
          </section>
        ))}
      </div>
    </>
  )
}
