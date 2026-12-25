import { CheckCircle2, Pause, Play, RotateCcw, Volume2 } from 'lucide-react'
import { PRESETS } from '../lib/timer.js'

export const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
const SOUNDS = [['silence', 'Silence'], ['brown', 'Warm Brown Noise'], ['rain', 'Soft Rain / Pink Noise']]

export default function Focus({ ws, today, actions, timer, sound }) {
  const open = ws.tasks.filter((t) => !t.done)
  const task = open.find((t) => t.id === timer.taskId)
  const R = 130, C = 2 * Math.PI * R
  const progress = (timer.total - timer.left) / timer.total

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <section className="card text-center">
        <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Timer presets">
          {PRESETS.map((p) => <button key={p.id} aria-pressed={timer.preset.id === p.id} className={timer.preset.id === p.id ? 'btn-primary' : 'btn-ghost'} onClick={() => timer.select(p.id)}>{p.label}</button>)}
        </div>
        <select className="field mt-4 w-full" aria-label="Linked task" value={task ? task.id : ''} onChange={(e) => timer.setTask(e.target.value)}>
          <option value="">No linked task</option>
          {open.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
        <div className="relative mx-auto my-6 aspect-square w-full max-w-72">
          <svg viewBox="0 0 280 280" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="140" cy="140" r={R} fill="none" strokeWidth="10" className="stroke-slate-100 dark:stroke-slate-800" />
            <circle cx="140" cy="140" r={R} fill="none" strokeWidth="10" strokeLinecap="round" className={timer.preset.focus ? 'stroke-cobalt' : 'stroke-emerald2'} strokeDasharray={C} strokeDashoffset={C * (1 - progress)} opacity={progress ? 1 : 0} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span role="timer" className="text-6xl font-semibold tabular-nums tracking-tight">{mmss(timer.left)}</span>
            <span className="muted mt-1" role="status">{timer.finished ? 'Session complete' : timer.running ? (timer.preset.focus ? 'Focusing' : 'On a break') : 'Ready'}</span>
          </div>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {timer.running
            ? <button className="btn-primary min-w-28" onClick={timer.pause}><Pause size={16} /> Pause</button>
            : <button className="btn-primary min-w-28" onClick={timer.start}><Play size={16} /> Start</button>}
          <button className="btn-ghost" onClick={timer.reset}><RotateCcw size={16} /> Reset</button>
          <button className="btn-ghost" disabled={!task} onClick={() => { actions.toggle(task.id); timer.finishEarly() }}><CheckCircle2 size={16} /> Mark Done</button>
        </div>
        <p className="muted mt-4">Focused today: <strong className="tabular-nums">{ws.focusLog[today] || 0} min</strong></p>
      </section>
      <section className="card">
        <h2 className="h2 flex items-center gap-2"><Volume2 size={16} /> Ambient sound</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {SOUNDS.map(([id, label]) => <button key={id} aria-pressed={sound.type === id} className={sound.type === id ? 'btn-primary' : 'btn-ghost'} onClick={() => sound.choose(id)}>{label}</button>)}
        </div>
        <label className="muted mt-4 flex items-center gap-3">Volume
          <input type="range" min="0" max="1" step="0.05" className="flex-1 accent-blue-600" value={sound.volume} onChange={(e) => sound.setVolume(Number(e.target.value))} />
        </label>
      </section>
    </div>
  )
}
