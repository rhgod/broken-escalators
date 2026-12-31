import '@fontsource-variable/overpass/wght.css'
import './style.css'
import { fetchOutages, fetchTotal, type Outage } from './data.ts'
import { drawEscalator, stepAt } from './escalator.ts'
import { lineColour, lineText } from './lines.ts'
import { byNewest, groupOutages, searchStations, since, todayInIstanbul, type Group } from './outages.ts'
import snapshot from './snapshot.json'

const REFRESH = 5 * 60_000
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const number = new Intl.NumberFormat('tr-TR')
const percent = new Intl.NumberFormat('tr-TR', { style: 'percent', maximumFractionDigits: 1 })
const clock = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' })
const dateAndClock = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Istanbul' })

let outages: Outage[] = []
let total = snapshot.total
let live = false

/** Text from the service is only ever set as text, never as markup. */
function el(tag: string, className = '', ...children: (Node | string)[]) {
  const node = document.createElement(tag)
  if (className) node.className = className
  node.append(...children)
  return node
}

function badge(line: string) {
  const node = el('span', 'line', line)
  node.style.background = lineColour(line)
  node.style.color = lineText(line)
  return node
}

const reason = (type: string) => type.toLocaleLowerCase('tr')

function groupRow(group: Group, today: string) {
  const count = group.count > 1 ? `${group.count} merdiven, ` : ''
  const row = el(
    'li',
    '',
    badge(group.line),
    el('strong', '', group.station),
    el('span', 'since', since(group.date, today)),
    el('span', 'reason', `${count}${reason(group.type)}`),
  )
  if (group.station === 'Hacıosman' && group.date === '2011-01-01') {
    row.append(el('span', 'note', 'İstasyon 29 Nisan 2011’de açıldı. Kayda göre bu merdivenler istasyon açılmadan durmuş.'))
  }
  return row
}

function renderEscalator() {
  const box = $('escalator')
  const steps = byNewest(outages)
  box.innerHTML = drawEscalator(steps.map((s) => s.line), box.clientWidth)
}

const DEFAULT_CAPTION = 'Her basamak, duran bir merdiven. Yukarı çıktıkça daha uzun süredir duruyor.'

function showStep(index: number | null) {
  const steps = byNewest(outages)
  const step = index === null ? undefined : steps[index]
  document.querySelectorAll<SVGElement>('[data-step]').forEach((node) => {
    node.classList.toggle('dim', !!step && node.dataset.step !== String(index))
  })
  if (step) $('caption').replaceChildren(badge(step.line), ` ${step.station}: ${reason(step.type)}, ${since(step.date, todayInIstanbul())}`)
  else $('caption').textContent = steps.length ? DEFAULT_CAPTION : 'Kayıtlarda duran merdiven yok. Keyfini çıkar.'
}

function renderSearch() {
  const today = todayInIstanbul()
  const query = $<HTMLInputElement>('search').value
  const found = searchStations(snapshot.stations, query)
  const rows = found.map((station) => {
    const groups = groupOutages(outages.filter((o) => o.stationId === station.id))
    const stopped = groups.reduce((sum, g) => sum + g.count, 0)
    const row = el(
      'li',
      stopped ? 'stopped' : '',
      badge(station.line),
      el('strong', '', station.name),
      el('span', 'since', stopped ? `${station.escalators} merdivenden ${stopped} tanesi duruyor` : `${station.escalators} merdivenin hepsi yürüyor`),
    )
    for (const g of groups) row.append(el('span', 'reason', `${g.count > 1 ? `${g.count} merdiven: ` : ''}${reason(g.type)}, ${since(g.date, today)}`))
    return row
  })
  if (!found.length && query.trim()) rows.push(el('li', 'none', 'Yürüyen merdiveni olan böyle bir durak bulamadık. Adın bir kısmını yazmayı dene.'))
  $('results').replaceChildren(...rows)
}

function render(takenAt: Date) {
  const today = todayInIstanbul()
  const n = outages.length
  $('headline').textContent = n ? `Şu an ${n} yürüyen merdiven yürümüyor.` : 'Şu an bütün yürüyen merdivenler yürüyor.'
  $('total').textContent = `İstanbul metrosunda ${number.format(total)} yürüyen merdiven var. Kalanı, yani ${percent.format((total - n) / total)}, çalışıyor.`
  $('status').textContent = live
    ? `Canlı veri, saat ${clock.format(takenAt)}`
    : `Canlı veriye ulaşılamadı. Bunlar ${dateAndClock.format(takenAt)} kayıtları.`
  $('status').classList.toggle('stale', !live)
  if (!live && n) $('headline').textContent = `Son kayıtta ${n} yürüyen merdiven yürümüyordu.`
  $('list').replaceChildren(...groupOutages(outages).map((g) => groupRow(g, today)))
  renderEscalator()
  showStep(null)
  renderSearch()
}

let lastTaken = new Date(snapshot.takenAt)

async function refresh() {
  try {
    // The total is a nicety: an old one is better than losing the live list.
    const [freshOutages, freshTotal] = await Promise.all([fetchOutages(), fetchTotal().catch(() => total)])
    outages = freshOutages
    total = freshTotal
    lastTaken = new Date()
    live = true
  } catch {
    if (!live) outages = snapshot.outages
    live = false
  }
  render(lastTaken)
}

const box = $('escalator')
const pick = (event: PointerEvent) => showStep(outages.length ? stepAt(event.clientX - box.getBoundingClientRect().left, box.clientWidth, outages.length) : null)
box.addEventListener('pointermove', pick)
box.addEventListener('pointerdown', pick)
box.addEventListener('pointerleave', (event) => event.pointerType === 'mouse' && showStep(null))
$('search').addEventListener('input', renderSearch)

let drawnWidth = 0
new ResizeObserver(() => {
  if (box.clientWidth === drawnWidth) return
  drawnWidth = box.clientWidth
  renderEscalator()
}).observe(box)

$('share').addEventListener('click', async () => {
  const button = $('share')
  try {
    await navigator.clipboard.writeText(`${$('headline').textContent} ${location.href}`)
    button.textContent = 'Bağlantı kopyalandı'
  } catch {
    button.textContent = 'Kopyalanamadı, adres çubuğunu kullan'
  }
  setTimeout(() => (button.textContent = 'Bağlantıyı kopyala'), 2500)
})

setInterval(() => document.visibilityState === 'visible' && refresh(), REFRESH)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && Date.now() - lastTaken.getTime() > REFRESH) refresh()
})
refresh()
