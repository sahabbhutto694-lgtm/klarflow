import { useState } from 'react'
import { AlertTriangle, ArrowUp, Inbox, Moon, Plus } from 'lucide-react'
import { DURATIONS, PROJECTS, activeTop3, fmtMin, isToday } from '../lib/store.js'
import { TaskRow } from '../components.jsx'

function QuickAdd({ onAdd }) {
  const [title, setTitle] = useState('')
  const [duration, setDuration] = useState(30)
  const [project, setProject] = useState('Deep Work')
  const [bucket, setBucket] = useState('today')
  const submit = (e) => {
    e.preventDefault()
    if (!title.trim()) return
    onAdd({ title: title.trim(), duration, project, bucket })
    setTitle('')
  }
  return (
    <form onSubmit={submit} className="card flex flex-wrap gap-2">
      <input className="field min-w-0 flex-1 basis-full" placeholder="What needs doing?" aria-label="Task title" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
      <select className="field" aria-label="Duration" value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
        {DURATIONS.map((d) => <option key={d} value={d}>{d}m</option>)}
      </select>
      <select className="field" aria-label="Project" value={project} onChange={(e) => setProject(e.target.value)}>
        {PROJECTS.map((p) => <option key={p}>{p}</option>)}
      </select>
      <select className="field" aria-label="Bucket" value={bucket} onChange={(e) => setBucket(e.target.value)}>
        <option value="top3">Top 3 Priority</option><option value="today">Today</option><option value="inbox">Inbox</option>
      </select>
      <button className="btn-primary ml-auto" disabled={!title.trim()}><Plus size={16} /> Add task</button>
    </form>
  )
}

export default function Today({ ws, today, actions, update, openShutdown }) {
  const list = ws.tasks.filter((t) => isToday(t, today))
  const top = list.filter((t) => t.bucket === 'top3')
  const rest = list.filter((t) => t.bucket === 'today')
  const doneTop = Math.min(3, top.filter((t) => t.done).length)
  const load = list.reduce((s, t) => s + t.duration, 0)
  const over = load > ws.capacity
  const full = activeTop3(ws.tasks).length >= 3

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <QuickAdd onAdd={actions.add} />
        <section className="card border-t-4 !border-t-cobalt">
          <div className="flex items-center justify-between"><h2 className="h2">Today’s Top 3 Priorities</h2><span className="text-sm font-semibold text-emerald2" data-testid="top3-count">{doneTop} / 3 done</span></div>
          {top.length ? <ul className="mt-1 divide-y divide-slate-100 dark:divide-slate-800">{top.map((t) => <TaskRow key={t.id} task={t} actions={actions} />)}</ul>
            : <p className="muted mt-3">Choose up to three things that would make today a good day.</p>}
        </section>
        <section className="card">
          <h2 className="h2">Also today</h2>
          {rest.length ? (
            <ul className="mt-1 divide-y divide-slate-100 dark:divide-slate-800">
              {rest.map((t) => (
                <TaskRow key={t.id} task={t} actions={actions}>
                  {!t.done && <>
                    <button className="icon-btn" disabled={full} title={full ? 'Top 3 is full' : 'Move to Top 3'} aria-label={`Move ${t.title} to Top 3`} onClick={() => actions.move(t.id, 'top3')}><ArrowUp size={16} /></button>
                    <button className="icon-btn" title="Move to Inbox" aria-label={`Move ${t.title} to Inbox`} onClick={() => actions.move(t.id, 'inbox')}><Inbox size={16} /></button>
                  </>}
                </TaskRow>
              ))}
            </ul>
          ) : <p className="muted mt-3">Nothing else planned.</p>}
        </section>
      </div>
      <div className="space-y-4">
        <section className="card">
          <h2 className="h2">Daily load</h2>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{fmtMin(load)} <span className="muted font-normal">of {fmtMin(ws.capacity)}</span></p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" role="meter" aria-label="Daily load" aria-valuemin={0} aria-valuemax={ws.capacity} aria-valuenow={Math.min(load, ws.capacity)}>
            <div className={`h-full rounded-full transition-all ${over ? 'bg-amber-500' : 'bg-emerald2'}`} style={{ width: `${Math.min(100, (load / ws.capacity) * 100)}%` }} />
          </div>
          {over ? (
            <p role="status" className="mt-3 flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/60 dark:text-amber-200"><AlertTriangle size={16} className="mt-0.5 shrink-0" /> {fmtMin(load - ws.capacity)} over capacity. Consider moving something to Inbox.</p>
          ) : <p className="muted mt-2">{fmtMin(ws.capacity - load)} of room left.</p>}
        </section>
        <section className="card">
          <h2 className="h2">Quick notes</h2>
          <textarea className="field mt-3 min-h-40 w-full resize-y" aria-label="Quick notes" placeholder="Thoughts, numbers, follow-ups…" value={ws.notes} onChange={(e) => update(() => ({ notes: e.target.value }))} />
          <p className="mt-1 text-xs text-slate-500">Auto-saved on this device.</p>
        </section>
        <button className="btn-ghost w-full" onClick={openShutdown}><Moon size={16} /> End-of-Day Shutdown</button>
      </div>
    </div>
  )
}
