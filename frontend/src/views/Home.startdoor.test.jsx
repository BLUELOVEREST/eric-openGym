// @vitest-environment happy-dom
// The Start button in the tab bar (components/TabBar.jsx) and Home's today row both go straight
// into today's planned session the moment there is one, and only fall through to the Start
// screen when nothing is planned. So on any day with a routine, a freestyle session and the
// "Other routines" list are unreachable — the only other way in, "Choose a different workout"
// on the weigh-in sheet, does not exist with the weigh-in switched off. Home carries that door.
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { useStore } from '../store/useStore.js'
import { startFlow, dayOverrideSheet } from '../sheets.jsx'
import { startPickerSheet } from '../components/StartSheets.jsx'
import Home from './Home.jsx'
import { useSparkyGym } from '../lib/sparkygym-client.js'
import { todayISO } from '../lib/format.ts'

const nav = vi.fn()
vi.mock('react-router-dom', () => ({ useNavigate: () => nav }))
vi.mock('../sheets.jsx', () => ({
  starterPlanSheet: vi.fn(), bwSheet: vi.fn(), goalSheet: vi.fn(), dayOverrideSheet: vi.fn(),
  calendarSheet: vi.fn(), startFlow: vi.fn(), bwDeltaColor: () => '', weighInsSheet: vi.fn(),
}))

vi.mock('../components/StartSheets.jsx', () => ({ startPickerSheet: vi.fn(), startOrPreview: vi.fn() }))

const routines = [{ id: 'r1', name: 'Push', emoji: null, ex: [{ id: '0025' }] }]

let host, root
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  nav.mockClear(); startFlow.mockClear(); startPickerSheet.mockClear()
  useSparkyGym.setState({ owner: null, scope: '', trainingHints: null })
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); host.remove() })

// Every weekday points at a routine and the weigh-in is off: today is always planned, and the
// weigh-in sheet's own way through to the Start screen never opens.
const setS = (over = {}) => useStore.setState(s => ({
  S: {
    ...s.S, routines, dayPlan: {}, workouts: [], active: null, weighIn: false,
    week: { 0: ['r1'], 1: ['r1'], 2: ['r1'], 3: ['r1'], 4: ['r1'], 5: ['r1'], 6: ['r1'] }, ...over,
  },
  user: null,
}))
const mount = () => act(() => root.render(<Home />))
const door = () => [...host.querySelectorAll('button')].find(b => b.textContent.includes('Start new workout'))

describe('Home — the way to the Start screen when a plan already owns today', () => {
  it.each([{ workouts: [] }, { workouts: [{ id: 'one', d: todayISO(), name: 'Morning' }] }])('shows the empty arrangement only once with completed workouts %j', ({ workouts }) => {
    setS({ week: {}, workouts }); mount()
    expect(host.textContent.match(/No training arrangement/g)).toHaveLength(1)
  })
  it.each([{ week: {}, dayPlan: { [todayISO()]: 'rest' } }, {}])('does not label native rest or routines as unarranged (%j)', over => {
    setS(over); mount()
    expect(host.textContent).not.toContain('No training arrangement')
  })
  it('opens the existing explicit rest action without automatically writing a rest note', () => {
    setS({ week: {} }); mount()
    const before = useStore.getState().S
    act(() => [...host.querySelectorAll('button')].find(b => b.textContent === 'Rest / skip this day').click())
    expect(dayOverrideSheet).toHaveBeenCalledWith(todayISO())
    expect(useStore.getState().S).toBe(before)
  })
  it('hides rest after freestyle even with a pending plan, and restores it after deletion', () => {
    setS({ workouts: [{ id: 'one', d: todayISO(), name: 'Freestyle', routineIds: [] }] })
    mount()
    expect(host.textContent).not.toContain('Rest / skip this day')
    expect(host.querySelector('.today-row .ttl').textContent).toBe('Push')
    expect(door()).toBeTruthy()
    act(() => setS({ workouts: [] }))
    expect(host.textContent).toContain('Rest / skip this day')
  })
  it('keeps a new independent workout discoverable after two completed sessions', () => {
    setS({ week: {}, workouts: [{ id: 'one', d: todayISO(), name: 'Morning' }, { id: 'two', d: todayISO(), name: 'Evening' }] }); mount()
    expect(host.textContent).not.toContain('Rest / skip this day')
    expect(door()).toBeTruthy()
    act(() => door().click())
    expect(startPickerSheet).toHaveBeenCalled()
    expect(useStore.getState().S.workouts).toHaveLength(2)
  })
  it('distinguishes planned rest from no covering plan after deletion without changing native state', () => {
    setS({ week: {} })
    const before = useStore.getState().S
    useSparkyGym.setState({ trainingHints: { hints: [{ entity_id: 'sf', name: 'Rest week', timezone: 'UTC', effective_from: todayISO(), effective_until: null, days: [] }] } })
    mount()
    expect(host.textContent).toContain('Rest day')
    act(() => useSparkyGym.setState({ trainingHints: { hints: [] } }))
    expect(host.querySelector('.today-row').textContent).toContain('No training arrangement')
    expect(host.textContent.match(/No training arrangement/g)).toHaveLength(1)
    expect(useStore.getState().S).toBe(before)
  })
  it('starts freestyle without a routine when SF has training guidance, not a rest claim', () => {
    setS({ week: {}, routines: [] })
    useSparkyGym.setState({ trainingHints: { revision: 1, date: null, hints: [{ entity_id: 'sf', name: 'Weekly intent', timezone: 'UTC', week_start: 1, effective_from: todayISO(), effective_until: null, days: [{ weekday: new Date().getDay(), slots: [{ time_slot: 'evening', activity: 'Football', is_main: true }] }] }] } })
    mount()
    expect(host.textContent).toContain('Football')
    expect(host.querySelector('.today-row').textContent).not.toContain('Rest day')
    act(() => host.querySelector('.today-row').dispatchEvent(new MouseEvent('click', { bubbles: true })))
    expect(startFlow).toHaveBeenCalledWith([])
    expect(door()).toBeTruthy()
  })
  it('offers the door on a planned day, where the Start button would start the plan', () => {
    setS(); mount()
    expect(door()).toBeTruthy()
  })

  it('opens the start picker (#930) without starting anything', () => {
    setS(); mount()
    act(() => { door().dispatchEvent(new MouseEvent('click', { bubbles: true })) })
    expect(startPickerSheet).toHaveBeenCalled()
    expect(startFlow).not.toHaveBeenCalled()
  })

  it('is still there on a rest day, where freestyle is the only thing left to start', () => {
    setS({ week: {} }); mount()
    expect(door()).toBeTruthy()
  })

  it('goes away once a session is running — that screen resumes it, it does not choose', () => {
    setS({ active: { id: 'a', name: 'Push', start: Date.now(), cur: 0, entries: [] } })
    mount()
    expect(host.textContent).not.toContain('Rest / skip this day')
    expect(door()).toBeFalsy()
  })

  it('reads an open editor on a saved workout as an edit, not as a session in progress', () => {
    setS({ active: { id: 'w', name: 'Push', start: 1000, cur: 0, entries: [], editingWorkoutId: 'w' } })
    mount()
    const row = host.querySelector('.today-row')
    expect(row.querySelector('.ttl').textContent).toBe('Push')
    expect(row.querySelector('.tag').textContent).toBe('Edit')
    act(() => { row.dispatchEvent(new MouseEvent('click', { bubbles: true })) })
    expect(nav).toHaveBeenCalledWith('/workout')
  })

  it('still reads a running session as in progress', () => {
    setS({ active: { id: 'a', name: 'Push', start: Date.now(), cur: 0, entries: [] } })
    mount()
    const row = host.querySelector('.today-row')
    expect(row.querySelector('.ttl').textContent).toBe('Push (in progress)')
    expect(row.querySelector('.tag').textContent).toBe('Resume')
  })
})

// #1974: rotation mode has no week strip and the today row starts the plan, so a day changed for
// today needs its own way back to the day sheet ("Back to weekly plan" lives there).
describe('Home — a today override in rotation mode', () => {
  const change = () => [...host.querySelectorAll('button')].find(b => b.textContent.includes('Change today’s plan'))
  const rot = over => setS({ scheduleMode: 'rotation', week: {}, queue: null, rotation: null, ...over })

  it('offers "Change today’s plan" and opens today’s day sheet', () => {
    dayOverrideSheet.mockClear()
    rot({ dayPlan: { [todayISO()]: 'r1' } }); mount()
    act(() => { change().dispatchEvent(new MouseEvent('click', { bubbles: true })) })
    expect(dayOverrideSheet).toHaveBeenCalledWith(todayISO())
    expect(startFlow).not.toHaveBeenCalled()
  })

  it('stays away without an override, and in weekly mode where the strip does the job', () => {
    rot({}); mount()
    expect(change()).toBeFalsy()
    setS({ scheduleMode: null, dayPlan: { [todayISO()]: 'r1' } }); mount()
    expect(change()).toBeFalsy()
  })
})
