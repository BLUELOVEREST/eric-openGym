# openGym v1.4.6 merge notes

- Home lists saved workouts by time, once per record, including repeated
  routines and freestyle sessions. Pending native split assignments remain
  actionable alongside them. A running session can be resumed, while the
  independent Start new workout action remains available when idle.
- SparkyFitness training hints remain read-only and independent of workout
  completion, native assignments, and reminders.
- MCP uses the upstream measurement tool and response shape. It retains the
  fork's scoped access to SparkyFitness measurements and their native units,
  and does not disclose check-in notes without the notes scope.
- Gzip sync and workout-start webhooks use the existing SQLite-backed profile
  commit. They do not replace SparkyGym delivery or persist active sessions.
- Android update checks still resolve to the Eric fork and compare Eric
  release numbers. The original signing and release channels are unchanged.
