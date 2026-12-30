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
const venue = 'Greenfield Arena'
const branch = 'Indiranagar'
const facilities = ['Main Turf', 'Court 1', 'Court 2', 'Cricket Net']
const sports = ['Football', 'Badminton', 'Tennis', 'Cricket']
const bookings = Array.from({ length: 48 }, (_, i) => ({
  id: 'GB' + (1024 + i),
  customer: [
    'Arjun Mehta',
    'Priya Sharma',
    'Rohan Das',
    'Neha Kapoor',
    'Vikram Rao',
  ][i % 5],
  venue,
  branch,
  sport: sports[i % 4],
  facility: facilities[i % 4],
  date: dateAt(Math.floor(i / 8) - 3),
  time: String(9 + (i % 8)).padStart(2, '0') + ':00',
  amount: [1200, 500, 700, 900][i % 4],
  payment: i % 5 ? 'Paid' : 'Pending',
  status: i % 11 === 0 ? 'Cancelled' : i % 3 ? 'Confirmed' : 'Checked in',
}))
export const seed = {
  venues: [
    {
      venue,
      description: 'Multi-sport complex',
      address: '100 Feet Road, Bengaluru',
      contact: '9876543210',
      status: 'Approved',
    },
    {
      venue: 'Parkside Sports',
      description: 'Indoor courts',
      address: 'HSR Layout, Bengaluru',
      contact: '9876543211',
      status: 'Pending',
    },
  ],
  branches: [
    {
      venue,
      branch,
      address: '100 Feet Road',
      contact: '9876543210',
      status: 'Active',
    },
    {
      venue,
      branch: 'Koramangala',
      address: '5th Block',
      contact: '9876543212',
      status: 'Active',
    },
  ],
  facilities: facilities.map((facility, i) => ({
    venue,
    branch,
    facility,
    sport: sports[i],
    type: i === 1 ? 'Indoor' : 'Outdoor',
    capacity: 12,
    amenities: 'Parking, lockers',
    status: 'Active',
  })),
  'operating-hours': [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ].map((day) => ({
    venue,
    branch,
    day,
    open: '06:00',
    close: '22:00',
    holiday: '',
    status: 'Open',
  })),
  pricing: ['Base', 'Peak', 'Weekend', 'Holiday', 'Promotion'].map(
    (rule, i) => ({
      venue,
      branch,
      facility: facilities[0],
      rule,
      amount: 1200 + i * 100,
      start: '06:00',
      end: '22:00',
    }),
  ),
  maintenance: [
    {
      venue,
      branch,
      facility: 'Main Turf',
      start: today + 'T18:00',
      end: today + 'T20:00',
      reason: 'Turf resurfacing',
      status: 'Scheduled',
    },
  ],
  bookings,
  payments: bookings.map((b, i) => ({
    id: 'TX' + (301 + i),
    booking: b.id,
    venue,
    branch,
    date: b.date,
    method: i % 2 ? 'UPI' : 'Card',
    amount: b.amount,
    status: b.payment,
  })),
  refunds: bookings
    .filter((b) => b.status === 'Cancelled')
    .map((b) => ({
      ...b,
      reason: 'Schedule change',
      refund: b.amount,
      transaction: 'RF' + b.id,
      status: 'Pending',
    })),
  reviews: bookings
    .slice(0, 4)
    .map((b, i) => ({
      venue,
      customer: b.customer,
      date: b.date,
      rating: i === 2 ? 4 : 5,
      review: [
        'Great turf and lighting',
        'Clean courts',
        'Easy parking',
        'Excellent staff',
      ][i],
    })),
  notifications: [
    'Booking confirmed',
    'Payment received',
    'Booking cancelled',
    'Turf maintenance scheduled',
  ].map((message, i) => ({
    message,
    date: today,
    status: i < 2 ? 'Unread' : 'Read',
  })),
  profile: [
    { name: 'Aditi Rao', email: 'aditi@example.com', phone: '9876543210' },
  ],
  settings: [
    {
      bookings: 'On',
      payments: 'On',
      cancellations: 'On',
      maintenance: 'On',
      language: 'English',
    },
  ],
  slots: [],
  'check-in': [],
}
export const service = {
  async load() {
    return structuredClone(seed)
  },
  async save(data, page, rows) {
    data[page] = rows
    return { ...data }
  },
}
