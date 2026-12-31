export type Outage = { line: string; stationId: number; station: string; type: string; date: string; code: string }
export type Station = { id: number; line: string; name: string; escalators: number }

const API = 'https://api.ibb.gov.tr/MetroIstanbul/api/MetroMobile/V2'
const GROUP = 'Yürüyen Merdiven'

type ApiOutage = {
  Group?: string
  LineName?: string
  StationId?: number
  StationName?: string
  Type?: string
  Date?: string
  Description?: string | null
}

/** Throws when the service answers with something other than an outage list, so an error never looks like "all running". */
export function parseOutages(body: any): Outage[] {
  if (!body?.Success || !Array.isArray(body.Data) || !body.Data.every((d: any) => Array.isArray(d?.Equipments))) {
    throw new Error('Unexpected outage response')
  }
  return body.Data.flatMap((d: { Equipments: ApiOutage[] }) => d.Equipments)
    .filter((e: ApiOutage) => e.Group === GROUP)
    .map((e: ApiOutage) => ({
      line: e.LineName ?? '',
      stationId: e.StationId ?? 0,
      station: e.StationName ?? 'Bilinmeyen durak',
      type: e.Type ?? '',
      date: (e.Date ?? '').slice(0, 10),
      code: e.Description ?? '',
    }))
}

/** The service calls the full count "Active"; it does not go down when an escalator breaks. */
export function parseTotal(body: any): number {
  const row = body?.Data?.[0]?.EquipmentServiceStatus?.find((s: any) => s.GroupName === GROUP)
  if (!(row?.Active > 0)) throw new Error('Unexpected summary response')
  return row.Active
}

async function getJson(path: string, init?: RequestInit) {
  const response = await fetch(`${API}/${path}`, { ...init, signal: AbortSignal.timeout(15_000) })
  if (!response.ok) throw new Error(`${path}: ${response.status}`)
  return response.json()
}

export const fetchOutages = async () =>
  parseOutages(
    await getJson('GetFaultyEquipmentDetails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ EquipmentGroupName: GROUP }),
    }),
  )

export const fetchTotal = async () => parseTotal(await getJson('GetFaultyEquipments'))

export async function fetchStations(): Promise<Station[]> {
  const body = await getJson('GetStations')
  return body.Data.filter((s: any) => s.DetailInfo?.Escolator > 0).map((s: any) => ({
    id: s.Id,
    line: s.LineName,
    name: s.Description,
    escalators: s.DetailInfo.Escolator,
  }))
}
