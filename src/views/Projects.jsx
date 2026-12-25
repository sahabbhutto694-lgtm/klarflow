import { useState } from 'react'
import { PROJECTS, activeTop3, isToday } from '../lib/store.js'
import { TaskRow } from '../components.jsx'

export default function Projects({ ws, today, actions }) {
  const [filter, setFilter] = useState('All')
  const list = ws.tasks.filter((t) => filter === 'All' || t.project === filter)
  const full = activeTop3(ws.tasks).length >= 3
  const groups = [
    ['Inbox', list.filter((t) => !t.done && t.bucket === 'inbox')],
    ['Planned for today', list.filter((t) => !t.done && isToday(t, today))],
    ['Completed', list.filter((t) => t.done).sort((a, b) => (b.completedOn || '').localeCompare(a.completedOn || ''))],
  ]
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by project">
        {['All', ...PROJECTS].map((p) => <button key={p} aria-pressed={filter === p} className={filter === p ? 'btn-primary' : 'btn-ghost'} onClick={() => setFilter(p)}>{p}</button>)}
      </div>
      {groups.map(([name, items]) => (
        <section key={name} className="card">
          <h2 className="h2">{name} <span className="muted font-normal">({items.length})</span></h2>
          {items.length ? (
            <ul className="mt-1 divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((t) => (
                <TaskRow key={t.id} task={t} actions={actions}>
                  {!t.done && t.bucket !== 'top3' && <button className="btn-ghost !px-2 !py-1.5" disabled={full} title={full ? 'Top 3 is full' : undefined} onClick={() => actions.move(t.id, 'top3')}>Top 3</button>}
                  {!t.done && t.bucket !== 'today' && <button className="btn-ghost !px-2 !py-1.5" onClick={() => actions.move(t.id, 'today')}>Today</button>}
                </TaskRow>
              ))}
            </ul>
          ) : <p className="muted mt-3">No tasks here.</p>}
        </section>
      ))}
    </div>
  )
}
