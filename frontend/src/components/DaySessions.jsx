import { t, tn, exerciseNameFor } from '../lib/i18n.js'
import { EXIDX } from '../lib/exercises.ts'
import { fmtDur } from '../lib/format.ts'
import { workSetsDone } from '../lib/history.ts'
import { sessionGroups } from '../lib/session-period.js'
import Icon from './Icon.jsx'

function summary(w) {
  const counts = new Map()
  for (const entry of w.entries || []) {
    const n = workSetsDone({ entries: [entry] })
    if (!n) continue
    const name = EXIDX[entry.id] ? exerciseNameFor(EXIDX[entry.id]) : entry.n || entry.id || t('Unknown exercise')
    const key = entry.id || name
    counts.set(key, { name, count: (counts.get(key)?.count || 0) + n })
  }
  return counts
}

export default function DaySessions({ workouts, onOpen, tour }) {
  return [...sessionGroups(workouts)].map(([period, sessions], i) => <div className="day-sessions" key={period}>
    <div className="small dim">{t(period)}</div>
    {sessions.map(({ w, clock }, j) => <button type="button" key={w.id} className="item session-summary"
      data-tour={tour && !i && !j ? 'history-row' : undefined} onClick={() => onOpen(w)}>
      <span className="row">{clock && <time className="small">{clock}</time>}<span className="tt grow">{w.name || t('Freestyle')}</span>
        <span className="small dim">{[w.start > 0 && w.end > w.start && fmtDur(w.end - w.start),
          tn('{0} set', '{0} sets', workSetsDone(w))].filter(Boolean).join(' · ')}</span>
        <Icon name="chevronRight" className="chev" /></span>
      {[...summary(w)].map(([id, ex]) => <span key={id} className="row between small session-lift">
        <span>{ex.name}</span><span className="dim">{tn('{0} set', '{0} sets', ex.count)}</span>
      </span>)}
    </button>)}
  </div>)
}
