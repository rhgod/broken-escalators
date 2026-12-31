import { writeFile } from 'node:fs/promises'
import { fetchOutages, fetchStations, fetchTotal } from '../src/data.ts'

const [outages, total, stations] = await Promise.all([fetchOutages(), fetchTotal(), fetchStations()])
const rows = (list: object[]) => `[\n${list.map((x) => `    ${JSON.stringify(x)}`).join(',\n')}\n  ]`
await writeFile(
  new URL('../src/snapshot.json', import.meta.url),
  `{\n  "takenAt": "${new Date().toISOString()}",\n  "total": ${total},\n  "outages": ${rows(outages)},\n  "stations": ${rows(stations)}\n}\n`,
)
console.log(`${outages.length} stopped, ${total} in total, ${stations.length} stations`)
