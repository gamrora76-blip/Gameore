import { randomUUID } from 'node:crypto'

const fields = {
  venues: 'venue description address contact',
  branches: 'venue branch address contact status',
  facilities: 'venue branch facility sport type capacity amenities status',
  'operating-hours': 'venue branch day open close status',
  pricing: 'venue branch facility rule amount start end',
  maintenance: 'venue branch facility start end reason status',
  bookings: 'venue branch facility customer date time amount',
  profile: 'name email',
  settings: 'bookings payments cancellations maintenance language',
}

export function workspace(user) {
  return {
    version: 0, venues: [], branches: [], facilities: [], slots: [], pricing: [],
    maintenance: [], bookings: [], 'operating-hours': [], notifications: [],
    reviews: [], refunds: [], payments: [],
    profile: [{ name: user.name, phone: user.phone || user._id, email: '' }],
    settings: [{ bookings: 'On', payments: 'On', cancellations: 'On', maintenance: 'On', language: 'English' }],
    ...user.workspace,
  }
}

const clock = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
const minutes = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
function validDate(value) {
  const day = new Date(value)
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !isNaN(day) && day.toISOString().startsWith(value)
}
function check(valid, message = 'Check your input.') {
  if (!valid) throw new RangeError(message)
}

function available(data, facility, date, time, duration = 60) {
  check([30,60,90,120].includes(duration))
  check(validDate(date) && clock(time))
  const day = new Date(date).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })
  const hours = data['operating-hours'].find(h => h.branch === facility.branch && h.day === day)
  const start = minutes(time)
  const opening = minutes(hours?.open || '06:00')
  check(hours?.status !== 'Closed' && !data['operating-hours'].some(h => h.branch === facility.branch && h.holiday === date)
    && start >= opening && start + duration <= minutes(hours?.close || '22:00') && (start - opening) % 30 === 0,
  'Choose a slot within opening hours.')
  check(!data.bookings.some(b => b.facility === facility.facility && b.date === date &&
    b.status !== 'Cancelled' && minutes(b.time) < start + duration && minutes(b.time) + 60 > start), 'Slot already reserved.')
}

export function change(data, page, item) {
  check(item && typeof item === 'object' && !Array.isArray(item))
  if (page === 'slots') {
    const f = data.facilities.find(row => row.id === item.facilityId)
    check(f && typeof item.time === 'string' && typeof item.date === 'string')
    available(data, f, item.date, item.time, item.duration)
    const keys = Array.from({ length: (item.duration ?? 60) / 30 }, (_, i) =>
      f.id + ':' + item.date + ':' + (minutes(item.time) + i * 30))
    data.slots = keys.some(k => data.slots.includes(k))
      ? data.slots.filter(k => !keys.includes(k)) : [...data.slots, ...keys]
    return
  }
  if (page === 'check-in') {
    const booking = data.bookings.find(row => row.id === item.id)
    check(booking?.status === 'Confirmed', 'Booking unavailable or already checked in.')
    check(booking.date === new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' }), 'Check-in is only available on the booking date.')
    booking.status = 'Checked in'
    booking.checkedInAt = new Date().toISOString()
    return
  }
  if (page === 'notifications') {
    const note = data.notifications.find(n => n.id === item.id)
    check(note)
    note.status = note.status === 'Read' ? 'Unread' : 'Read'
    return
  }
  check(typeof page === 'string' && Object.hasOwn(fields, page))
  const rows = data[page]
  const single = page === 'profile' || page === 'settings'
  const old = single ? rows[0] : rows.find(r => r.id === item.id)
  check(!item.id || old, 'Unknown record.')
  const row = { id: old?.id || randomUUID(), updatedAt: new Date().toISOString() }
  for (const key of fields[page].split(' ')) {
    const value = item[key]
    if (key === 'amount' || key === 'capacity') {
      check(Number.isFinite(value) && value >= 0 && value <= 10000000 &&
        (key === 'capacity' ? Number.isInteger(value) && value > 0 : /^\d+(\.\d{1,2})?$/.test(String(value))))
      row[key] = value
    } else {
      check(typeof value === 'string' && value.trim() && value.length <= 500, 'Check ' + key + '.')
      row[key] = value.trim()
    }
  }
  if (row.contact) check(/^\+?\d{7,15}$/.test(row.contact), 'Enter a valid contact number.')
  if (item.image && ['venues', 'facilities', 'profile'].includes(page)) {
    check(typeof item.image === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(item.image) && item.image.length <= 6700000, 'Choose a PNG, JPEG or WebP under 5 MB.')
    row.image = item.image
  }
  for (const key of ['venue','branch','facility']) {
    if (old?.[key]) check(old[key] === row[key], 'Linked names cannot be changed.')
  }
  const unique = key => check(!rows.some(r => r !== old && r[key].toLowerCase() === row[key].toLowerCase()), 'Name already in use.')
  if (row.venue && page !== 'venues') check(data.venues.some(v => v.venue === row.venue), 'Unknown venue.')
  const branch = data.branches.find(b => b.venue === row.venue && b.branch === row.branch)
  if (row.branch && page !== 'branches') check(branch, 'Unknown branch.')
  const facility = data.facilities.find(f => f.branch === row.branch && f.facility === row.facility && f.venue === row.venue)
  if (row.facility && page !== 'facilities') check(facility, 'Unknown facility.')
  switch (page) {
    case 'venues':
      unique('venue')
      row.status = 'Pending'
      break
    case 'branches':
      unique('branch')
      check(['Active','Inactive'].includes(row.status))
      break
    case 'facilities':
      unique('facility')
      check(['Indoor','Outdoor'].includes(row.type) && ['Active','Unavailable'].includes(row.status))
      break
    case 'operating-hours':
      check(clock(row.open) && clock(row.close) && row.open < row.close && ['Open','Closed'].includes(row.status))
      check(['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].includes(row.day))
      check(!rows.some(h => h !== old && h.branch === row.branch && h.day === row.day), 'Edit the existing hours for this day.')
      if (item.holiday) check(typeof item.holiday === 'string' && validDate(item.holiday))
      row.holiday = item.holiday || ''
      break
    case 'pricing':
      check(clock(row.start) && clock(row.end) && row.start < row.end && ['Base','Peak','Weekend','Holiday','Promotion'].includes(row.rule))
      break
    case 'maintenance':
      check([row.start,row.end].every(t => t.length === 16 && validDate(t.slice(0,10)) && t[10] === 'T' && clock(t.slice(11))) && row.start < row.end)
      check(['Scheduled','In progress','Completed'].includes(row.status))
      break
    case 'bookings': {
      check(!old && branch.status === 'Active' && facility.status === 'Active', 'Facility unavailable.')
      available(data, facility, row.date, row.time)
      const start = row.date + 'T' + row.time
      const end = new Date(Date.parse(start + 'Z') + 3600000).toISOString().slice(0,16)
      check(!([0,30].some(offset => data.slots.includes(facility.id + ':' + row.date + ':' + (minutes(row.time) + offset)))) &&
        !data.maintenance.some(m => m.facility === row.facility && m.status !== 'Completed' && m.start < end && m.end > start), 'Slot blocked.')
      row.id = 'GB' + randomUUID().replaceAll('-', '').slice(0,16).toUpperCase()
      row.status = 'Confirmed'
      row.payment = 'Pending'
      row.sport = facility.sport
      data.notifications.unshift({ id: randomUUID(), message: 'Booking confirmed ' + row.id, date: row.updatedAt.slice(0,10), status: 'Unread' })
      break
    }
    case 'profile':
      check(/^\S+@\S+\.\S+$/.test(row.email) && row.name.length <= 100)
      row.phone = old.phone
      break
    case 'settings':
      check(['English','Hindi','Kannada'].includes(row.language))
      for (const k of ['bookings','payments','maintenance','cancellations']) check(['On','Off'].includes(row[k]))
  }
  if (old) rows[rows.indexOf(old)] = row
  else rows.push(row)
}
