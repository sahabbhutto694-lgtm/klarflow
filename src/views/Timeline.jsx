import { useState } from 'react'
import { Play, X } from 'lucide-react'
import { HOURS, blockHour, clock, fmtMin, hh, isToday } from '../lib/store.js'
import { CheckBox, Tag } from '../components.jsx'

export default function Timeline({ ws, today, actions }) {
  const [picked, setPicked] = useState({})
  const list = ws.tasks.filter((t) => isToday(t, today))
  const open = list.filter((t) => !t.done && blockHour(t, today) === null)
  const blocked = list.filter((t) => blockHour(t, today) !== null)
  const span = (t) => [t.hour * 60, t.hour * 60 + t.duration]
  const covering = (h) => blocked.filter((t) => t.hour < h && span(t)[1] > h * 60)
  const busy = (h) => blocked.some((t) => span(t)[0] < (h + 1) * 60 && span(t)[1] > h * 60)
  const firstFree = HOURS.find((h) => h >= new Date().getHours() && !busy(h)) ?? HOURS.find((h) => !busy(h)) ?? 9
  const overlaps = (t) => blocked.some((o) => o.id !== t.id && span(o)[0] < span(t)[1] && span(o)[1] > span(t)[0])

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <section className="card self-start">
        <h2 className="h2">Unscheduled today</h2>
        {!open.length && <p className="muted mt-3">Everything open is on the timeline.</p>}
        <ul className="mt-2 space-y-2">
          {open.map((t) => {
            const hour = picked[t.id] ?? firstFree
            return (
              <li key={t.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                <p className="break-words text-sm font-medium">{t.title}</p>
                <div className="mt-1 flex items-center gap-2"><Tag p={t.project} /><span className="text-xs text-slate-500">{fmtMin(t.duration)}</span></div>
                <div className="mt-2 flex gap-2">
                  <select className="field flex-1 !py-1.5" aria-label={`Start hour for ${t.title}`} value={hour} onChange={(e) => setPicked({ ...picked, [t.id]: Number(e.target.value) })}>
                    {HOURS.map((h) => <option key={h} value={h}>{hh(h)}</option>)}
                  </select>
                  <button className="btn-primary !py-1.5" onClick={() => actions.block(t.id, hour)}>Block</button>
                </div>
              </li>
            )
          })}
        </ul>
      </section>
      <section className="card">
        <h2 className="h2">Schedule</h2>
        <ol className="mt-3">
          {HOURS.map((h) => (
            <li key={h} data-hour={h} className="flex min-h-14 gap-3 border-t border-slate-100 py-1.5 dark:border-slate-800">
              <span className="w-12 shrink-0 pt-1 text-xs font-medium tabular-nums text-slate-400">{hh(h)}</span>
              <div className="min-w-0 flex-1 space-y-1.5">
                {covering(h).map((t) => <p key={t.id} className="truncate border-l-4 border-blue-200 pl-3 text-xs text-slate-400 dark:border-blue-900">{t.title} continues until {clock(span(t)[1])}</p>)}
                {blocked.filter((t) => t.hour === h).map((t) => (
                  <div key={t.id} className={`flex flex-wrap items-center gap-2 rounded-lg border-l-4 px-3 py-2 ${t.done ? 'border-emerald2 bg-emerald-50/60 dark:bg-emerald-950/30' : 'border-cobalt bg-blue-50/70 dark:bg-blue-950/40'}`}>
                    <CheckBox task={t} onToggle={actions.toggle} />
                    <div className="min-w-0 flex-1 basis-32">
                      <p className={`break-words text-sm font-medium ${t.done ? 'line-through opacity-60' : ''}`}>{t.title}</p>
                      <p className="text-xs tabular-nums text-slate-500 dark:text-slate-400">{clock(span(t)[0])}–{clock(span(t)[1])} · {fmtMin(t.duration)}{overlaps(t) && <span className="font-medium text-amber-600"> · overlaps</span>}</p>
                    </div>
                    <div className="ml-auto flex">
                      {!t.done && <button className="icon-btn" onClick={() => actions.focus(t.id)} aria-label={`Focus on ${t.title}`} title="Start Focus"><Play size={16} /></button>}
                      <button className="icon-btn" onClick={() => actions.block(t.id, null)} aria-label={`Unschedule ${t.title}`} title="Unschedule"><X size={16} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
