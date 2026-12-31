import type { Outage, Station } from './data.ts'

const DAY = 86_400_000
const longDate = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const longDateYear = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const time = (date: string) => Date.parse(`${date}T00:00:00Z`)

/** Today's date in Istanbul, whatever the visitor's own time zone. */
export const todayInIstanbul = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(now)

/** Many old records say 1 January; that is a year, not a day. */
export const isYearOnly = (date: string) => date.endsWith('-01-01')

export function since(date: string, today: string): string {
  if (!Number.isFinite(time(date))) return 'tarihi yazmıyor'
  const days = Math.round((time(today) - time(date)) / DAY)
  if (days <= 0) return 'bugün'
  if (isYearOnly(date) && days > 7) return `${date.slice(0, 4)} yılından beri`
  if (days === 1) return 'dünden beri'
  if (days < 30) return `${days} gündür`
  const format = date.slice(0, 4) === today.slice(0, 4) ? longDate : longDateYear
  return `${format.format(time(date))} tarihinden beri`
}

/** Newest first, so the staircase climbs towards the longest-standing outage. Undated records go first. */
export const byNewest = (outages: Outage[]) =>
  [...outages].sort(
    (a, b) => (time(b.date) || Infinity) - (time(a.date) || Infinity) || a.station.localeCompare(b.station, 'tr') || a.code.localeCompare(b.code) || 0,
  )

export type Group = { stationId: number; station: string; line: string; type: string; date: string; codes: string[]; count: number }

/** One row per station, reason and date; longest-standing first. */
export function groupOutages(outages: Outage[]): Group[] {
  const groups = new Map<string, Group>()
  for (const o of byNewest(outages).reverse()) {
    const key = [o.stationId, o.type, o.date].join('|')
    const group = groups.get(key) ?? { ...o, codes: [], count: 0 }
    group.count++
    if (o.code) group.codes.unshift(o.code)
    groups.set(key, group)
  }
  return [...groups.values()]
}

const fold = (text: string) =>
  text
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşüâî]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i' })[c]!)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/** Matches with or without Turkish letters; names that start with the query come first. */
export function searchStations(stations: Station[], query: string, limit = 6): Station[] {
  const q = fold(query)
  if (!q) return []
  const rank = (s: Station) => {
    const name = fold(s.name)
    return name.startsWith(q) ? 0 : ` ${name}`.includes(` ${q}`) ? 1 : name.includes(q) ? 2 : 3
  }
  return stations
    .map((s) => [rank(s), s] as const)
    .filter(([r]) => r < 3)
    .sort((a, b) => a[0] - b[0])
    .slice(0, limit)
    .map(([, s]) => s)
}
