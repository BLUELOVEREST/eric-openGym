// Pure functions from the app, bundled into the API image at release time.
import { registerCustom } from '../../frontend/src/lib/exercises.ts'
import { sessionVolume } from '../../frontend/src/lib/history/volume.ts'
import { bodyLoadOf, setLoadReader } from '../../frontend/src/lib/bw-load.js'
import { loadOfWorkouts, MUSCLES } from '../../frontend/src/lib/muscles.ts'
import { activityStimuli } from '../../frontend/src/lib/activities.js'
import { fatigueOf, LB_TO_KG } from '../../frontend/src/lib/recovery.ts'
import { countedWorkouts } from '../../frontend/src/lib/counted-log.js'
import { isSideSet, modeForSet } from '../../frontend/src/lib/workout-model.ts'

// Custom exercise registration is global in the app. Only use it within
// synchronous calculations, never across an await or between owners.
export function withCatalogue(state, fn) {
  try {
    registerCustom(Array.isArray(state.customEx) ? state.customEx.filter(e => typeof e?.id === 'string' && !Object.hasOwn(Object.prototype, e.id)) : [])
    return fn()
  } finally { registerCustom([]) }
}

const kgFactor = state => state.unit === 'lb' ? LB_TO_KG : 1
export function entryMetrics(state, workout, entry) {
  const kg = kgFactor(state)
  const read = setLoadReader(state, workout, entry.id)
  const one = { ...workout, entries: [entry] }
  const counted = countedWorkouts([one], state.routines)
  const included = counted.length > 0
  const muscles = loadOfWorkouts(counted)
  return {
    summary: {
      version: 1, volume_kg: included ? sessionVolume(one, state) * kg : 0,
      muscle_sets: Object.fromEntries(MUSCLES.filter(m => muscles[m] > 0).map(m => [m, muscles[m]])),
      weight_pr: included && Array.isArray(workout.prs) && workout.prs.includes(entry.id),
      estimated_pr: included && Array.isArray(workout.e1prs) && workout.e1prs.some(p => p?.id === entry.id),
    },
    set(row) {
      const volume = sessionVolume({ ...workout, entries: [{ ...entry, sets: [row] }] }, state) * kg
      // Mixed loads have no single representative weight. Keep their exact volume.
      const simple = row.done && !isSideSet(row) && !row.drops?.length && modeForSet(row, entry.target) === 'reps'
      const load = !simple ? null : read ? read(row)?.kgOrLb * kg
        : bodyLoadOf(entry.id)?.assisted || !(row.r > 0) ? null : volume / row.r
      return { version: 1, effective_kg: Number.isFinite(load) ? load : null, volume_kg: volume }
    },
  }
}

export function currentFatigue(state, now) {
  const last = [...(state.bodyweight || [])].sort((a, b) => String(a.d).localeCompare(String(b.d))).at(-1)
  return withCatalogue(state, () => fatigueOf(countedWorkouts(state.workouts, state.routines), now, {
    unit: state.unit, bodyweightKg: last?.w > 0 ? last.w * kgFactor(state) : null,
    activities: activityStimuli(state, now),
  }))
}
