import test from 'node:test'
import assert from 'node:assert/strict'
import { currentFatigue, entryMetrics } from '../integrations/training-engine.js'

test('strength uses native volume, assisted load, records and weighted muscle sets', () => {
  const row = { done: true, w: 20, r: 8 }
  const entry = { id: '0017', sets: [row] }
  const w = { bw: 80, prs: ['0017'], entries: [entry] }
  const metrics = entryMetrics({ volumeBodyweight: true }, w, entry)
  assert.equal(metrics.summary.volume_kg, 480)
  assert.equal(metrics.summary.weight_pr, true)
  assert.equal(metrics.set(row).effective_kg, 60)
  assert.equal(entryMetrics({}, w, entry).set(row).effective_kg, null)
  assert.equal(row.w, 20)
  assert.equal(entryMetrics({}, w, { ...entry, noProg: true }).summary.volume_kg, 0)
  const bench = entryMetrics({ unit: 'lb' }, w, { ...entry, id: '0025' })
  assert.equal(bench.summary.volume_kg, 160 * 0.45359237)
  assert.equal(bench.summary.muscle_sets.chest, 1)
  assert.equal(bench.summary.muscle_sets.triceps, 0.4)
})

test('watch sports affect recovery once, never strength volume', () => {
  const now = Date.UTC(2026, 11, 18, 12)
  const sport = { id: 'a', sport: 'football', d: '2026-12-18', at: now - 7200000, min: 60 }
  const one = currentFatigue({ sparkySports: [sport] }, now)
  assert.ok(one.quadriceps > 0)
  assert.deepEqual(currentFatigue({ sparkySports: [sport, sport] }, now), one)
  assert.equal(currentFatigue({ activityRecovery: false, sparkySports: [sport] }, now).quadriceps, 0)
})
