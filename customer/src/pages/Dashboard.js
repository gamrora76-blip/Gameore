import { createElement as h, useState, useRef, useEffect } from 'react'
import { Search, MapPin, SlidersHorizontal, Star, Heart, LogOut, X, ArrowRight, CalendarDays, Check } from 'lucide-react'
import { api } from '../api.js'
import { sports } from '../data/venues.js'
import Court from '../components/Court.js'
import logo from '../assets/gameora.png'
import '../styles/dashboard.css'

const icon = (component, props) => h(component, { size: 18, 'aria-hidden': true, ...props })
const button = (label, onClick, props) => h('button', { type: 'button', onClick, ...props }, label)
const price = v => 'INR ' + v.price.toLocaleString('en-IN')
const dateLabel = date => new Date(date+'T12:00:00').toLocaleDateString('en-IN', {weekday:'short',day:'numeric',month:'short'})
const defaults = { sport: 'All sports', query: '', type: '', budget: '', rating: '', sort: 'Name' }

export default function Dashboard({ player, logout }) {
  const [tab, setTab] = useState('Explore')
  const [filters, setFilters] = useState(defaults)
  const [expanded, expand] = useState(false)
  const [venues, setVenues] = useState([])
  const [days, setDays] = useState([])
  const [slots, setSlots] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [slotError, setSlotError] = useState('')
  const [refresh, reload] = useState(0)
  const [saved, save] = useState([])
  const [bookings, update] = useState([])
  const [venue, select] = useState(null)
  const [day, setDay] = useState('')
  const [time, setTime] = useState('')
  const dialog = useRef(null)
  useEffect(() => {
    const controller = new AbortController()
    let fetching = false
    async function refreshVenues() {
      if (fetching || document.hidden) return
      fetching = true
      try {
        const data = await api('dashboard', null, controller.signal)
        setVenues(data.venues)
        setDays(data.days)
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message)
      } finally {
        fetching = false
      }
    }
    const timer = setInterval(refreshVenues, 30000)
    window.addEventListener('focus', refreshVenues)
    api('dashboard', null, controller.signal).then(data => {
      setVenues(data.venues)
      setDays(data.days)
      save(data.saved)
      update(data.bookings)
      setLoading(false)
    }).catch(err => {
      if (!controller.signal.aborted) { setError(err.message); setLoading(false) }
    })
    return () => {
      controller.abort()
      clearInterval(timer)
      window.removeEventListener('focus', refreshVenues)
    }
  }, [])
  useEffect(() => {
    if (!venue || !day) return
    const controller = new AbortController()
    api('facilities/' + venue.id + '/slots?date=' + day, null, controller.signal)
      .then(result => setSlots(result.slots))
      .catch(err => { if (!controller.signal.aborted) setSlotError(err.message) })
    return () => controller.abort()
  }, [venue, day, refresh])
  async function toggle(v, liked) {
    setBusy(true)
    setError('')
    try {
      const target = !v.facility || saved.includes(v.venueId) ? 'venues/' + v.venueId : 'facilities/' + v.id
      const result = await api(target + '/saved', {saved:!liked})
      save(result.saved)
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  const change = (key, value) => setFilters(prev => ({ ...prev, [key]: value }))
  const dropdown = (key, label, values) => h('label', null, label,
    h('select', { value: filters[key], onChange: e => change(key, e.target.value) },
      values.map(([value, text]) => h('option', { key: value, value }, text))))
  const results = venues.filter(v =>
    (tab !== 'Saved' || (saved.includes(v.id) || saved.includes(v.venueId))) &&
    (filters.sport === 'All sports' || filters.sport === v.sport) &&
    (!filters.type || filters.type === v.type) &&
    (!filters.budget || (v.price != null && v.price <= Number(filters.budget))) &&
    (!filters.rating || v.rating >= Number(filters.rating)) &&
    [v.name, v.sport, v.area, v.branch, v.facility, v.description].join(' ').toLowerCase().includes(filters.query.trim().toLowerCase())
  ).sort((a,b) => filters.sort === 'Price' ? (a.price ?? Infinity)-(b.price ?? Infinity) : filters.sort === 'Rating' ? b.rating-a.rating : a.name.localeCompare(b.name))

  function open(v) {
    setSlots(null)
    setSlotError('')
    select(v)
    setDay(days[0])
    setTime('')
    dialog.current.showModal()
  }
  const chosen = slots?.find(s => s.time === time)
  async function addBooking() {
    if (!chosen || busy) return
    setBusy(true)
    setSlotError('')
    try {
      const booking = await api('facilities/' + venue.id + '/bookings', {date:day, time, price:chosen.price})
      update(list => [booking, ...list])
      dialog.current.close()
      setTab('My bookings')
    } catch (err) {
      setSlotError(err.message)
      setTime('')
      setSlots(null)
      reload(n => n+1)
    } finally { setBusy(false) }
  }
  function card(v) {
    const liked = (saved.includes(v.id) || saved.includes(v.venueId))
    return h('article', { key: v.id },
      h('div', { className: 'court' }, h(Court, { id: Math.max(0, sports.indexOf(v.sport)) }),
        v.photo && h('img', { src:v.photo, alt:'', loading:'lazy', style:{position:'absolute', inset:0, width:'100%', height:'100%', objectFit:'cover'}, onError:e=>{e.currentTarget.hidden=true} }),
        h('span', null, v.sport || 'Approved venue'),
        button(icon(Heart, { fill: liked ? 'currentColor' : 'none' }),
          () => toggle(v, liked),
          { disabled:busy, 'aria-label': 'Save ' + v.name, 'aria-pressed': liked })),
      h('div', { className: 'info' },
        h('div', { className: 'spread' }, h('h3', null, v.name), h('b', null, icon(Star,{size:15,fill:'#ffbd32',color:'#ffbd32'}), v.rating ?? "New")),
        h('div', { className: 'location' }, icon(MapPin,{size:15}), [v.branch, v.facility, v.area, v.type].filter(Boolean).join(' / ')),
        v.description && h('p',null,v.description),
        v.price == null ? h('div',{className:'rate'},'Bookings not open yet') :
        h('div', { className: 'spread rate' }, h('strong', null, 'From ' + price(v), h('span', null, ' / hour')),
          button(['View slots ', icon(ArrowRight,{key:'arrow'})], () => open(v)))))
  }

  return h('div', { className: 'dash' },
    h('header', null, h('div', { className: 'wrap spread' },
      h('img', { src: logo, alt: 'Gameora' }),
      h('nav', null, ['Explore','My bookings','Saved'].map(item =>
        button(item, () => { setTab(item); setFilters(defaults) }, { key:item, 'aria-pressed': tab === item }))),
      h('div', { className: 'account' }, h('b', null, player[0].toUpperCase()), h('strong',null,player),
        button(icon(LogOut), () => logout().catch(err => setError(err.message)), { 'aria-label':'Log out', title:'Log out' })))),
    h('div', { className: 'wrap content' },
      error && h('div',{role:'alert'},error,button('Reload',()=>location.reload())),
      loading ? h('p', {role:'status'}, 'Loading venues...') : tab === 'My bookings' ? h('div', null,
        h('h2', null, 'My bookings'),
        h('p', null, 'Show your booking reference at check-in.'),
        !bookings.length && button('Explore venues', () => setTab('Explore'), { className:'solid' }),
        bookings.map(item => h('article', { className:'plan spread', key:item.id },
          icon(CalendarDays), h('div', null, h('h3',null,item.name), [item.branch,item.facility,item.sport,item.id].join(' / ')),
          h('strong', null, dateLabel(item.date) + ' / ' + item.time + ' / 1 hour'), price(item),
          h('span',null,item.status+' / Payment: '+item.payment)))) :
      h('div', null,
        h('div', { className:'hero' },
          h('div', null, icon(MapPin,{size:16}), 'All locations'),
          h('h1', null, 'Find your next ', h('span', null, 'game.')),
          h('label', null, icon(Search), h('input', { type:'search', 'aria-label':'Search venues', placeholder:'Search venues, sports or areas', value:filters.query, onChange:e => change('query',e.target.value) }))),
        h('div', { className:'sports' }, ['All sports', ...new Set([...sports, ...venues.map(v=>v.sport)])].map(s =>
          button(s, () => change('sport',s), { key:s, 'aria-pressed':s === filters.sport }))),
        h('div', { className:'spread heading' }, h('h2',null, tab === 'Saved' ? 'Saved venues' : 'Venues'),
          button([icon(SlidersHorizontal,{key:'filter'}),'Filters'], () => expand(!expanded), { 'aria-expanded':expanded })),
        expanded && h('div', { className:'filters' },
          dropdown('type','Facility',[['','All types'],['Indoor','Indoor'],['Outdoor','Outdoor']]),
          dropdown('budget','Hourly price',[['','Any price'],['600','Up to INR 600'],['1000','Up to INR 1,000']]),
          dropdown('rating','Rating',[['','Any rating'],['4.7','4.7+'],['4.9','4.9+']]),
          dropdown('sort','Sort by',[['Name','Name'],['Price','Lowest price'],['Rating','Highest rating']]),
          button('Reset', () => setFilters(defaults))),
        h('div', { className:'grid' }, results.map(card)),
        !venues.length ? h('div', { className:'empty' }, 'No venues available yet.') :
        !results.length && h('div', { className:'empty' }, tab === 'Saved' && !saved.length ? 'Tap the heart on a venue to save it here.' : 'No matching venues.',
          button('Show all venues', () => { setTab('Explore'); setFilters(defaults) }))),
      h('p', { className:'note' }, 'Times are shown in India Standard Time.')),
    h('dialog', { ref:dialog, onClose:()=>select(null), onCancel:e=>{if(busy)e.preventDefault()}, 'aria-label':'Venue availability' }, venue && h('div', null,
      h('div', { className:'spread' }, h('h2',null,venue.name), button(icon(X), () => dialog.current.close(), { disabled:busy, 'aria-label':'Close' })),
      h('p',null,[venue.branch,venue.facility,venue.area,venue.sport,venue.type].join(' / ')),
      h('label', null, 'Select a date', h('select', { value:day, disabled:busy, onChange:e => { setSlots(null); setSlotError(''); setDay(e.target.value); setTime('') } },
        days.map(d => h('option',{key:d,value:d},dateLabel(d))))),
      h('h3', null, 'One-hour slots'),
      slotError && h('p',{role:'alert'},slotError),
      slots === null ? !slotError && h('p',null,'Loading slots...') :
        !slots.length ? h('p',null,'No slots available for this date.') :
        h('div',{className:'sports'},slots.map(s => button(s.time+' / '+price(s), () => setTime(s.time), {
          key:s.time, 'aria-pressed':time === s.time, disabled:busy
        }))),
      chosen && h('strong',null,'Total: ' + price(chosen)),
      h('p',null,'Confirming reserves this hour. Payment remains pending.'),
      button([icon(Check,{key:'check'}),busy ? 'Booking...' : 'Confirm booking'],addBooking,{className:'solid', disabled:!chosen || busy}))))
}
