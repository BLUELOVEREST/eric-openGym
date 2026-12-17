// Use the workout's original wall clock, not the timezone of the device reading it.
const clocks = new Map()
export function sessionClock(w) {
  if (!(w.start > 0) || !Number.isFinite(new Date(w.start).getTime())) return ''
  const zone = w.tz || undefined
  try {
    if (!clocks.has(zone)) clocks.set(zone, new Intl.DateTimeFormat('en-GB', {
      timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }))
    return clocks.get(zone).format(w.start)
  } catch { return '' }
}

export function periodFor(clock) {
  if (!clock) return 'Time not recorded'
  const hour = Number(clock.slice(0, 2))
  return hour < 6 ? 'Before dawn' : hour < 11 ? 'Morning' : hour < 14 ? 'Noon' : hour < 18 ? 'Afternoon' : 'Evening'
}

export function sessionGroups(workouts) {
  const rows = workouts.map(w => ({ w, clock: sessionClock(w) }))
  rows.sort((a, b) => (a.clock || '99').localeCompare(b.clock || '99') || a.w.start - b.w.start)
  const groups = new Map()
  for (const row of rows) {
    const period = periodFor(row.clock)
    if (!groups.has(period)) groups.set(period, [])
    groups.get(period).push(row)
  }
  return groups
}
