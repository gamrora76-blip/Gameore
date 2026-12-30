export const groups = {
  Overview: [['dashboard', 'Dashboard', 'LayoutDashboard']],
  'Venue management': [
    ['venues', 'My Venues', 'Building2'],
    ['branches', 'Branches', 'MapPin'],
    ['facilities', 'Sports & Facilities', 'Trophy'],
    ['slots', 'Slot Management', 'Clock'],
    ['operating-hours', 'Operating Hours', 'CalendarClock'],
    ['pricing', 'Pricing Management', 'IndianRupee'],
    ['maintenance', 'Maintenance', 'Wrench'],
  ],
  'Booking management': [
    ['bookings', 'All Bookings', 'BookOpen'],
    ['calendar', 'Booking Calendar', 'CalendarDays'],
    ['check-in', 'QR Check-in', 'QrCode'],
    ['refunds', 'Cancellations & Refunds', 'RotateCcw'],
  ],
  'Finance & performance': [
    ['payments', 'Payments', 'Wallet'],
    ['reports', 'Reports & Analytics', 'ChartNoAxesCombined'],
    ['reviews', 'Reviews & Ratings', 'Star'],
  ],
  Account: [
    ['notifications', 'Notifications', 'Bell'],
    ['profile', 'My Profile', 'UserRound'],
    ['settings', 'Settings', 'Settings'],
  ],
}
export const today = new Date().toLocaleDateString('sv-SE')
export const dateAt = (offset) => {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return date.toLocaleDateString('sv-SE')
}

async function request(path, body) {
  const response = await fetch('/api/venue-manager/' + path, body ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  } : {})
  if ([401,403].includes(response.status)) {
    location.replace('/venue-manager/login')
    throw Error('Please sign in again.')
  }
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw Error(result.error || 'Request failed. Please try again.')
  return result
}

export const service = {
  load: () => request('workspace'),
  save: (version, page, item) => request('workspace', { version, page, item }),
  password: body => request('settings/password', body),
}
