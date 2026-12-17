import { t, dateLocale } from '../lib/i18n.js'
import { dropsOf, isSideSet, modeForSet } from '../lib/workout-model.ts'

// Keep the input and progression in machine units, even for assisted movements.
export default function SetLoad({ read, row, target, unit, inline = false }) {
  if (!read || modeForSet(row, target) !== 'reps') return null
  const lines = isSideSet(row) ? [row.sides.L, row.sides.R] : [row]
  const fmt = new Intl.NumberFormat(dateLocale(), { maximumFractionDigits: 2 })
  let excess = false
  const loads = lines.map((line, i) => {
    const values = [line, ...dropsOf(line)].map(part => {
      const load = read(part, row)
      if (!load) return null
      excess ||= load.excess
      return fmt.format(load.kgOrLb)
    })
    if (values[0] == null) return null
    return (lines.length > 1 ? (i ? t('R') : t('L')) + ' ' : '') + values.join(' → ') + ' ' + unit
  })
  return <span className="small dim" style={{ display: inline ? 'inline' : 'block', marginInlineStart: inline ? 5 : 36 }}>
    {loads[0] == null ? t('No body weight recorded') : t('Effective load') + ' ' + loads.join(' · ')}
    {excess && <b style={{ color: 'var(--gold-ink)' }}> · {t('Assistance exceeds body weight')}</b>}
  </span>
}
