import { useStore } from './useStore.js'
import { useSparkyGym } from '../lib/sparkygym-client.js'
import { bodyView } from '../lib/sparkygym-body.js'
import { useMemo } from 'react'

export function useBodyState() {
  const state = useStore(s => s.S)
  const owner = useSparkyGym(s => s.owner)
  const body = useSparkyGym(s => s.body)
  const sports = useSparkyGym(s => s.sports)
  return useMemo(() => {
    if (!owner) return state
    const view = bodyView(state, body)
    return sports?.length ? { ...view, sparkySports: sports } : view
  }, [state, owner, body, sports])
}
