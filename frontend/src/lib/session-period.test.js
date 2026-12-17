import { expect, it } from 'vitest'
import { periodFor, sessionClock, sessionGroups } from './session-period.js'

it('uses the recorded timezone and leaves missing times out of the midnight group', () => {
  const w = { start: Date.parse('2026-12-16T23:30:00Z'), tz: 'Asia/Shanghai' }
  expect(sessionClock(w)).toBe('07:30')
  expect([...sessionGroups([{}, w]).keys()]).toEqual(['Morning', 'Time not recorded'])
  expect(['05:59', '06:00', '11:00', '14:00', '18:00'].map(periodFor))
    .toEqual(['Before dawn', 'Morning', 'Noon', 'Afternoon', 'Evening'])
})
