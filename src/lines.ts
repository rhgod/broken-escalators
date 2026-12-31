/** Approximate colours of the lines on the Istanbul network map. */
const colours: Record<string, string> = {
  M1A: '#d9272e', M1B: '#d9272e', M2: '#00934b', M3: '#0098d4', M4: '#dd2c83', M5: '#6b3482', M6: '#a9834f',
  M7: '#ee86b0', M8: '#2f64ae', M9: '#f5b400', T4: '#ec6a1e', F1: '#6d6256', TF2: '#5d7d6a',
}
const darkText = new Set(['M7', 'M9', 'T4', 'M3'])

export const lineColour = (line: string) => colours[line] ?? '#5b656c'
export const lineText = (line: string) => (darkText.has(line) ? '#14181b' : '#fff')
