import { lineColour } from './lines.ts'

const INK = '#1d2226'

const person = (x: number, y: number, s: number, legs: string, extra = '') =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="0" cy="-61" r="7.5" fill="${INK}" stroke="none"/><path d="M0 -46V-26" stroke-width="13"/><path d="${legs}"/>${extra}</g>`

/** Side view with one step per stopped escalator. `lines` runs from the bottom step to the top one. */
export function drawEscalator(lines: string[], width: number): string {
  const n = lines.length
  const landing = Math.max(70, width * 0.15)
  const w = (width - landing * 2) / Math.max(n, 1)
  const rise = Math.min(width * 0.36, 330)
  const h = n ? rise / n : 0
  const scale = Math.max(0.75, Math.min(1.35, width / 800))
  const rail = 58 * scale
  const top = rail + 34 * scale
  const floor = top + rise
  const depth = 26 * scale
  const height = floor + depth + 34 * scale
  const right = width - landing

  const steps = lines
    .map((line, i) => {
      const x = landing + i * w
      const y = floor - (i + 1) * h
      return `<path data-step="${i}" d="M${x} ${y + h}V${y}h${w}v${depth}L${x} ${y + h + depth}z" fill="${lineColour(line)}"/><path d="M${x} ${y + h}V${y}h${w}" fill="none" stroke="#fff" stroke-width="${Math.min(3, w / 4)}"/>`
    })
    .join('')

  const middle = Math.floor(n * 0.45)
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true">
    <path d="M0 ${floor}H${landing}L${right} ${top}H${width}V${height}H0z" fill="#1d2226"/>
    <path d="M${landing - 22} ${floor - rail}L${landing} ${floor - rail}L${right} ${top - rail}H${right + 22}V${top}H${right}L${landing} ${floor}H${landing - 22}z" fill="#fff" opacity=".45"/>
    ${person(landing * 0.3, floor, scale, 'M0 -26L-4 0M0 -26L5 0M0 -44L9 -30', '<path d="M17 -2V-24H31V-2zM24 -24V-34H12" stroke-width="4" fill="#fff"/>')}
    ${n > 5 ? person(landing + (middle + 0.4) * w, floor - (middle + 1) * h, scale, 'M0 -26L-7 0M0 -26L9 -16L8 -5M0 -44L12 -34') : ''}
    ${steps}
    <path d="M${landing - 22} ${floor - 6}V${floor - rail}H${landing}L${right} ${top - rail}H${right + 22}V${top - 6}" fill="none" stroke="${INK}" stroke-width="${9 * scale}" stroke-linejoin="round" stroke-linecap="round"/>
  </svg>`
}

/** Which step is above a horizontal position in the drawing. */
export function stepAt(x: number, width: number, n: number): number {
  const landing = Math.max(70, width * 0.15)
  return Math.max(0, Math.min(n - 1, Math.floor(((x - landing) / (width - landing * 2)) * n)))
}
