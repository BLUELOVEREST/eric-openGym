// @vitest-environment happy-dom
// Discord "Home: tapping the finished workout should show its details": once today's routine is
// logged, the today row opens that workout instead of starting the routine again. A second
// session is still one tap away, from the sheet's Start another session.
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { useStore } from '../store/useStore.js'
import { workoutDetailSheet } from '../sheets.jsx'
import { startOrPreview, startPickerSheet } from '../components/StartSheets.jsx'
import { useSparkyGym } from '../lib/sparkygym-client.js'
import { todayISO } from '../lib/format.js'
import Home from './Home.jsx'

vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }))
vi.mock('../sheets.jsx', () => ({
  starterPlanSheet: vi.fn(), bwSheet: vi.fn(), goalSheet: vi.fn(), dayOverrideSheet: vi.fn(),
  calendarSheet: vi.fn(), startFlow: vi.fn(), bwDeltaColor: () => '', weighInsSheet: vi.fn(), workoutDetailSheet: vi.fn(),
}))
vi.mock('../components/StartSheets.jsx', () => ({ startPickerSheet: vi.fn(), startOrPreview: vi.fn() }))

const routines = [{ id: 'r1', name: 'Push', emoji: null, ex: [{ id: '0025' }] }]
const week = { 0: ['r1'], 1: ['r1'], 2: ['r1'], 3: ['r1'], 4: ['r1'], 5: ['r1'], 6: ['r1'] }

let host, root
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  workoutDetailSheet.mockClear(); startOrPreview.mockClear(); startPickerSheet.mockClear()
  useSparkyGym.setState({ trainingHints: null })
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); host.remove() })

const setS = (over = {}) => useStore.setState(s => ({
  S: { ...s.S, routines, dayPlan: {}, workouts: [], active: null, weighIn: false, week, ...over },
  user: null,
}))
const tapToday = () => act(() => { host.querySelector('.today-row').dispatchEvent(new MouseEvent('click', { bubbles: true })) })

describe('Home: the today row once today is done', () => {
  it('keeps distinct completed sessions and a pending split routine, with one new workout action', () => {
    const d = todayISO(), day = new Date(d + 'T12:00:00').getDay()
    const [push] = routines
    const legs = { ...push, id: 'legs', name: 'Leg day' }
    const workout = (id, name, h, routineIds) => ({ id, name, d, start: h, end: h + 1, routineIds, entries: [] })
    setS({ routines: [push, legs], week: { [day]: ['r1', 'legs'] }, weekApart: { [day]: true },
      workouts: [workout('w2', 'Second push', 2, ['r1']), workout('w1', 'First push', 1, ['r1'])] })
    useSparkyGym.setState({ trainingHints: { hints: [{ entity_id: 'sf', name: 'Weekly intent', timezone: 'UTC',
      effective_from: d, effective_until: null, days: [{ weekday: day, slots: [{ time_slot: 'evening', activity: 'Core focus', is_main: true }] }] }] } })
    act(() => root.render(<Home />))
    const rows = [...host.querySelectorAll('.today-row')]
    expect(rows).toHaveLength(3)
    expect(rows.map(row => row.querySelector('.ttl').textContent)).toEqual(['First push (done)', 'Second push (done)', 'Leg day'])
    expect(host.textContent).toContain('Core focus')
    act(() => rows[1].click())
    expect(workoutDetailSheet.mock.calls[0][0].id).toBe('w2')
    act(() => rows[2].click())
    expect(startOrPreview).toHaveBeenCalledWith(['legs'])
    const start = [...host.querySelectorAll('button')].filter(b => b.textContent === 'Start new workout')
    expect(start).toHaveLength(1)
    act(() => start[0].click())
    expect(startPickerSheet).toHaveBeenCalledOnce()
  })

  it('opens the finished workout, with Start another session for a second one', () => {
    const w = { id: 'w1', name: 'Push', d: todayISO(), start: Date.now() - 3600e3, end: Date.now(), routineIds: ['r1'], entries: [] }
    setS({ workouts: [w] })
    act(() => root.render(<Home />))
    tapToday()
    expect(startOrPreview).not.toHaveBeenCalled()
    expect(workoutDetailSheet).toHaveBeenCalledTimes(1)
    const [shown, opts] = workoutDetailSheet.mock.calls[0]
    expect(shown.id).toBe('w1')
    opts.again()
    expect(startOrPreview).toHaveBeenCalledWith(['r1'])
  })

  it('still starts today’s routine while it is not done', () => {
    setS()
    act(() => root.render(<Home />))
    tapToday()
    expect(workoutDetailSheet).not.toHaveBeenCalled()
    expect(startOrPreview).toHaveBeenCalledWith(['r1'])
  })

  it('lists every workout done today, in order, each opening its own (#1538)', () => {
    const now = Date.now()
    const a = { id: 'w1', name: 'Push', d: todayISO(), start: now - 7200e3, end: now - 5400e3, routineIds: ['r1'], entries: [] }
    const b = { id: 'w2', name: 'Evening run', d: todayISO(), start: now - 3600e3, end: now, routineIds: [], entries: [] }
    setS({ workouts: [b, a] })
    act(() => root.render(<Home />))
    const rows = [...host.querySelectorAll('.today-row')]
    expect(rows).toHaveLength(2)
    expect(rows[0].textContent).toContain('Push')
    expect(rows[0].textContent).toContain('1 of 2')
    expect(rows[1].textContent).toContain('Evening run')
    act(() => { rows[0].dispatchEvent(new MouseEvent('click', { bubbles: true })) })
    expect(workoutDetailSheet.mock.calls[0][0].id).toBe('w1')
    act(() => { rows[1].dispatchEvent(new MouseEvent('click', { bubbles: true })) })
    expect(workoutDetailSheet.mock.calls[1][0].id).toBe('w2')
    expect(startOrPreview).not.toHaveBeenCalled()
  })
})
