import { createElement as h, useState, useRef } from 'react'
import { Search, MapPin, SlidersHorizontal, Star, Heart, LogOut, X, ArrowRight, CalendarDays, Check } from 'lucide-react'
import { sports, venues } from '../data/venues.js'
import Court from '../components/Court.js'
import logo from '../assets/gameora.png'
import '../styles/dashboard.css'

const icon = (component, props) => h(component, { size: 18, 'aria-hidden': true, ...props })
const button = (label, onClick, props) => h('button', { type: 'button', onClick, ...props }, label)
const price = v => 'INR ' + v.price.toLocaleString('en-IN')
const days = Array.from({ length: 7 }, (_, i) => {
  const date = new Date()
  date.setDate(date.getDate() + i + 1)
  return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
})
const slots = ['7 AM', '9 AM', '4 PM', '6 PM', '8 PM']
const defaults = { sport: 'All sports', query: '', type: '', budget: '', rating: '', sort: 'Nearest' }

export default function Dashboard({ player, logout }) {
  const [tab, setTab] = useState('Explore')
  const [filters, setFilters] = useState(defaults)
  const [expanded, expand] = useState(false)
  const [saved, save] = useState([])
  const [bookings, update] = useState([])
  const [venue, select] = useState(null)
  const [day, setDay] = useState(days[0])
  const [time, setTime] = useState('')
  const dialog = useRef(null)
  const change = (key, value) => setFilters(prev => ({ ...prev, [key]: value }))
  const dropdown = (key, label, values) => h('label', null, label,
    h('select', { value: filters[key], onChange: e => change(key, e.target.value) },
      values.map(([value, text]) => h('option', { key: value, value }, text))))
  const results = venues.filter(v =>
    (tab !== 'Saved' || saved.includes(v.id)) &&
    (filters.sport === 'All sports' || filters.sport === v.sport) &&
    (!filters.type || filters.type === v.type) &&
    (!filters.budget || v.price <= Number(filters.budget)) &&
    v.rating >= Number(filters.rating) &&
    [v.name, v.sport, v.area, 'Hyderabad'].join(' ').toLowerCase().includes(filters.query.trim().toLowerCase())
  ).sort((a,b) => filters.sort === 'Price' ? a.price-b.price : filters.sort === 'Rating' ? b.rating-a.rating : a.distance-b.distance)

  function open(v) {
    select(v)
    setDay(days[0])
    setTime('')
    dialog.current.showModal()
  }
  function addBooking() {
    update([{ venue, day, time }, ...bookings])
    dialog.current.close()
    setTab('My bookings')
  }
  function card(v) {
    const liked = saved.includes(v.id)
    return h('article', { key: v.id },
      h('div', { className: 'court' }, h(Court, { id: v.id }),
        h('span', null, v.sport),
        button(icon(Heart, { fill: liked ? 'currentColor' : 'none' }),
          () => save(liked ? saved.filter(id => id !== v.id) : [...saved, v.id]),
          { 'aria-label': 'Save ' + v.name, 'aria-pressed': liked })),
      h('div', { className: 'info' },
        h('div', { className: 'spread' }, h('h3', null, v.name), h('b', null, icon(Star,{size:15,fill:'#ffbd32',color:'#ffbd32'}), v.rating)),
        h('div', { className: 'location' }, icon(MapPin,{size:15}), v.area + ' / ' + v.distance + ' km / ' + v.type),
        h('div', { className: 'spread rate' }, h('strong', null, price(v), h('span', null, ' / hour')),
          button(['View slots ', icon(ArrowRight,{key:'arrow'})], () => open(v)))))
  }

  return h('div', { className: 'dash' },
    h('header', null, h('div', { className: 'wrap spread' },
      h('img', { src: logo, alt: 'Gameora' }),
      h('nav', null, ['Explore','My bookings','Saved'].map(item =>
        button(item, () => { setTab(item); setFilters(defaults) }, { key:item, 'aria-pressed': tab === item }))),
      h('div', { className: 'account' }, h('b', null, player[0].toUpperCase()), h('strong',null,player),
        button(icon(LogOut), logout, { 'aria-label':'Log out', title:'Log out' })))),
    h('div', { className: 'wrap content' },
      tab === 'My bookings' ? h('div', null,
        h('h2', null, 'My bookings'),
        h('p', null, 'These demo plans are not confirmed reservations. No payment has been taken.'),
        !bookings.length && button('Explore venues', () => setTab('Explore'), { className:'solid' }),
        bookings.map(item => h('article', { className:'plan spread', key:item.venue.id+item.day+item.time },
          icon(CalendarDays), h('div', null, h('h3',null,item.venue.name), item.venue.area + ' / ' + item.venue.sport),
          h('strong', null, item.day + ' / ' + item.time + ' / 1 hour'), price(item.venue),
          button('Remove plan', () => update(bookings.filter(b => b !== item)))))) :
      h('div', null,
        h('div', { className:'hero' },
          h('div', null, icon(MapPin,{size:16}), 'Hyderabad'),
          h('h1', null, 'Find your next ', h('span', null, 'game.')),
          h('label', null, icon(Search), h('input', { type:'search', 'aria-label':'Search venues', placeholder:'Search venues, sports or areas', value:filters.query, onChange:e => change('query',e.target.value) }))),
        h('div', { className:'sports' }, ['All sports', ...sports].map(s =>
          button(s, () => change('sport',s), { key:s, 'aria-pressed':s === filters.sport }))),
        h('div', { className:'spread heading' }, h('h2',null, tab === 'Saved' ? 'Saved venues' : 'Nearby venues'),
          button([icon(SlidersHorizontal,{key:'filter'}),'Filters'], () => expand(!expanded), { 'aria-expanded':expanded })),
        expanded && h('div', { className:'filters' },
          dropdown('type','Facility',[['','All types'],['Indoor','Indoor'],['Outdoor','Outdoor']]),
          dropdown('budget','Hourly price',[['','Any price'],['600','Up to INR 600'],['1000','Up to INR 1,000']]),
          dropdown('rating','Rating',[['','Any rating'],['4.7','4.7+'],['4.9','4.9+']]),
          dropdown('sort','Sort by',[['Nearest','Nearest'],['Price','Lowest price'],['Rating','Highest rating']]),
          button('Reset', () => setFilters(defaults))),
        h('div', { className:'grid' }, results.map(card)),
        !venues.length ? h('div', { className:'empty' }, 'No venues available yet.') :
        !results.length && h('div', { className:'empty' }, tab === 'Saved' && !saved.length ? 'Tap the heart on a venue to save it here.' : 'No matching venues.',
          button('Show all venues', () => { setTab('Explore'); setFilters(defaults) }))),
      h('p', { className:'note' }, 'Saved venues and plans reset when you reload or log out.')),
    h('dialog', { ref:dialog, 'aria-label':'Venue availability' }, venue && h('div', null,
      h('div', { className:'spread' }, h('h2',null,venue.name), button(icon(X), () => dialog.current.close(), { 'aria-label':'Close' })),
      h('p',null,[venue.area,venue.sport,venue.type].join(' / ')),
      h('label', null, 'Select a date', h('select', { value:day, onChange:e => { setDay(e.target.value); setTime('') } },
        days.map(d => h('option',{key:d},d)))),
      h('h3', null, 'One-hour slots'),
      h('div',{className:'sports'},slots.map((s,i) => button(s, () => setTime(s), {
        key:s, 'aria-pressed':time === s,
        disabled:i === (venue.id + days.indexOf(day)) % slots.length || bookings.some(b => b.venue === venue && b.day === day && b.time === s)
      }))),
      h('strong',null,'Estimated total: ' + price(venue)),
      h('p',null,'Sample availability. Saving a plan does not reserve a slot or charge you.'),
      button([icon(Check,{key:'check'}),'Save demo plan'],addBooking,{className:'solid', disabled:!time}))))
}
