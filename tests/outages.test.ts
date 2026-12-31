import { describe, expect, it } from 'vitest'
import { parseOutages, parseTotal } from '../src/data.ts'
import { byNewest, groupOutages, searchStations, since, todayInIstanbul } from '../src/outages.ts'
import snapshot from '../src/snapshot.json'

const today = '2026-12-31'

describe('since', () => {
  it.each([
    ['2026-12-31', 'bugün'],
    ['2026-12-30', 'dünden beri'],
    ['2026-12-22', '9 gündür'],
    ['2026-10-05', '5 Ekim tarihinden beri'],
    ['2024-10-23', '23 Ekim 2024 tarihinden beri'],
    ['2011-01-01', '2011 yılından beri'],
    ['', 'tarihi yazmıyor'],
  ])('%s reads "%s"', (date, text) => expect(since(date, today)).toBe(text))

  it('treats a real 1 January as a day while it is fresh', () => {
    expect(since('2027-01-01', '2027-01-01')).toBe('bugün')
    expect(since('2027-01-01', '2027-01-02')).toBe('dünden beri')
  })
})

it('uses the Istanbul date near midnight', () => {
  expect(todayInIstanbul(new Date('2026-12-31T21:30:00Z'))).toBe('2027-01-01')
})

describe('parsing', () => {
  const row = { Group: 'Yürüyen Merdiven', LineName: 'M4', StationId: 222, StationName: 'Yayalar-Şeyhli', Type: 'Arıza', Date: '2026-12-22T00:00:00.000', Description: null }

  it('keeps escalators and tolerates a missing code', () => {
    const body = { Success: true, Data: [{ Equipments: [row, { ...row, Group: 'Asansör' }] }] }
    expect(parseOutages(body)).toEqual([{ line: 'M4', stationId: 222, station: 'Yayalar-Şeyhli', type: 'Arıza', date: '2026-12-22', code: '' }])
  })

  it('accepts an empty list but not an error', () => {
    expect(parseOutages({ Success: true, Data: [{ Equipments: [] }] })).toEqual([])
    expect(() => parseOutages({ Success: false, Data: null })).toThrow()
    expect(() => parseOutages({ Success: true, Data: [{}] })).toThrow()
    expect(() => parseTotal({ Data: [] })).toThrow()
  })
})

describe('snapshot', () => {
  it('climbs from the newest outage to the oldest', () => {
    const steps = byNewest(snapshot.outages)
    expect(steps[0].date).toBe('2026-12-31')
    expect(steps.at(-1)!.station).toBe('Hacıosman')
  })

  it('groups without losing any escalator', () => {
    const groups = groupOutages(snapshot.outages)
    expect(groups[0]).toMatchObject({ station: 'Hacıosman', count: 5 })
    expect(groups[0].codes).toHaveLength(5)
    expect(groups.reduce((n, g) => n + g.count, 0)).toBe(snapshot.outages.length)
  })

  it('knows every station that has an outage', () => {
    const ids = new Set(snapshot.stations.map((s) => s.id))
    expect(snapshot.outages.filter((o) => !ids.has(o.stationId))).toEqual([])
  })
})

describe('station search', () => {
  const names = (q: string) => searchStations(snapshot.stations, q).map((s) => s.name)
  it('works without Turkish letters', () => expect(names('uskudar')).toEqual(['Üsküdar']))
  it('works with Turkish capitals', () => expect(names('İTÜ')[0]).toBe('İTÜ-Ayazağa'))
  it('puts names that start with the query first', () => expect(names('levent')[0]).toBe('Levent'))
  it('returns nothing for blank or punctuation', () => expect([...names('  '), ...names('-')]).toEqual([]))
})
