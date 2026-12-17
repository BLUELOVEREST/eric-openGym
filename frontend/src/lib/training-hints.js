import { useEffect, useMemo } from 'react'
import { calendarDay, weekdayForDate } from '../../../api/integrations/training-hints-model.js'
import { useSparkyGym, refreshTrainingHints } from './sparkygym-client.js'

export function hintsForDate(metadata, date) {
  if (!calendarDay(date)) return []
  return (metadata?.hints || []).filter(hint => date >= hint.effective_from &&
    (hint.effective_until === null || date <= hint.effective_until))
}

export function useTrainingHints(date) {
  const metadata = useSparkyGym(state => state.trainingHints)
  const scope = useSparkyGym(state => state.scope)
  useEffect(() => { if (scope) refreshTrainingHints().catch(() => {}) }, [scope])
  return useMemo(() => hintsForDate(metadata, date), [metadata, date])
}

// One subscription per calendar, never a network refresh per visible day.
export function useHintStatus() {
  const metadata = useSparkyGym(state => state.trainingHints)
  return iso => {
    const hints = hintsForDate(metadata, iso)
    if (!hints.length) return null
    const day = weekdayForDate(iso)
    return hints.some(h => h.days.some(d => d.weekday === day && d.slots.length)) ? 'plan' : 'rest'
  }
}
