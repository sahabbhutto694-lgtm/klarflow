import { useEffect, useRef, useState } from 'react'
import { BarController, BarElement, CategoryScale, Chart, LinearScale, Tooltip } from 'chart.js'
import { Download, FileSpreadsheet, Trash2, Upload } from 'lucide-react'
import { dayKey, emptyWorkspace, lastDays, sanitize } from '../lib/store.js'
import { Modal } from '../components.jsx'

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip)

function WeekChart({ focusLog, dark }) {
  const ref = useRef(null)
  const days = lastDays(7)
  const labels = days.map((d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' }))
  const data = days.map((d) => focusLog[dayKey(d)] || 0)
  const sig = JSON.stringify([labels, data, dark])
  useEffect(() => {
    const color = dark ? '#94a3b8' : '#64748b'
    const chart = new Chart(ref.current, {
      type: 'bar',
      data: { labels, datasets: [{ label: 'Focus minutes', data, backgroundColor: '#2563EB', borderRadius: 6, maxBarThickness: 44 }] },
      options: {
        maintainAspectRatio: false,
        scales: {
          x: { grid: { display: false }, ticks: { color } },
          y: { beginAtZero: true, suggestedMax: 60, grid: { color: dark ? '#1e293b' : '#e2e8f0' }, ticks: { color, precision: 0 } },
        },
      },
    })
    return () => chart.destroy()
  }, [sig]) // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="mt-3 h-64"><canvas ref={ref} role="img" aria-label={`Focus minutes, last 7 days: ${labels.map((l, i) => `${l} ${data[i]}`).join(', ')}`} /></div>
}

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function toCsv(tasks) {
  const cell = (v) => {
    let s = String(v ?? '')
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}` // stop spreadsheet formula injection
    return `"${s.replace(/"/g, '""')}"`
  }
  const rows = [['Title', 'Project', 'Duration (min)', 'Bucket', 'Done', 'Completed on', 'Blocked on', 'Start hour'],
    ...tasks.map((t) => [t.title, t.project, t.duration, t.bucket, t.done ? 'yes' : 'no', t.completedOn, t.blockedOn, t.hour === null ? '' : `${String(t.hour).padStart(2, '0')}:00`])]
  return '\uFEFF' + rows.map((r) => r.map(cell).join(',')).join('\r\n')
}

export default function Review({ ws, setWs, today, update, dark, notify, resetTimer }) {
  const [confirm, setConfirm] = useState(null) // {type:'clear'} | {type:'import', data}
  const fileRef = useRef(null)
  const done = ws.tasks.filter((t) => t.done)
  const week = new Set(lastDays(7).map((d) => dayKey(d)))
  const top = ws.tasks.filter((t) => t.bucket === 'top3' && (!t.done || week.has(t.completedOn)))
  const pct = top.length ? Math.round((top.filter((t) => t.done).length / top.length) * 100) : 0

  const onFile = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try {
      if (file.size > 5e6) throw new Error('too large')
      const data = sanitize(JSON.parse(await file.text()))
      if (!data) throw new Error('not a backup')
      setConfirm({ type: 'import', data })
    } catch { notify('That file is not a valid KlarFlow backup. Nothing was changed.') }
  }
  const apply = () => {
    setWs(confirm.type === 'clear' ? emptyWorkspace() : confirm.data)
    resetTimer()
    if (confirm.type === 'clear') { try { localStorage.removeItem('klarflow.v1.corrupt') } catch { /* ignore */ } }
    notify(confirm.type === 'clear' ? 'All data cleared.' : 'Backup imported.')
    setConfirm(null)
  }

  const Kpi = ({ label, value, sub }) => <div className="card"><p className="muted">{label}</p><p className="mt-1 text-3xl font-semibold tabular-nums">{value}</p><p className="mt-1 text-xs text-slate-500">{sub}</p></div>

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Tasks Completed" value={done.length} sub={`${done.filter((t) => t.completedOn === today).length} today`} />
        <Kpi label="Focus Minutes Today" value={ws.focusLog[today] || 0} sub="from finished sessions" />
        <Kpi label="Top 3 Completion" value={`${pct}%`} sub="open + done in last 7 days" />
        <div className="card">
          <label className="muted" htmlFor="cap">Daily Capacity</label>
          <select id="cap" className="field mt-2 w-full text-lg font-semibold" value={ws.capacity} onChange={(e) => update(() => ({ capacity: Number(e.target.value) }))}>
            {[...new Set([ws.capacity, ...Array.from({ length: 23 }, (_, i) => 60 + i * 30)])].sort((a, b) => a - b).map((m) => <option key={m} value={m}>{m / 60} hours</option>)}
          </select>
        </div>
      </div>
      <section className="card"><h2 className="h2">Focus minutes, last 7 days</h2><WeekChart focusLog={ws.focusLog} dark={dark} /></section>
      {Object.keys(ws.reflections).length > 0 && (
        <section className="card">
          <h2 className="h2">Recent reflections</h2>
          <ul className="mt-2 space-y-1">{Object.entries(ws.reflections).sort().reverse().slice(0, 7).map(([d, r]) => <li key={d} className="text-sm"><span className="mr-2 tabular-nums text-slate-500">{d}</span>{r}</li>)}</ul>
        </section>
      )}
      <section className="card">
        <h2 className="h2">Your data, your device</h2>
        <p className="muted mt-1">Back up regularly: clearing your browser data also removes your workspace.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={() => download(`klarflow-backup-${today}.json`, JSON.stringify(ws, null, 2), 'application/json')}><Download size={16} /> Export JSON backup</button>
          <button className="btn-ghost" onClick={() => fileRef.current.click()}><Upload size={16} /> Import JSON backup</button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onFile} />
          <button className="btn-ghost" onClick={() => download(`klarflow-tasks-${today}.csv`, toCsv(ws.tasks), 'text/csv;charset=utf-8')}><FileSpreadsheet size={16} /> Export Tasks CSV</button>
          <button className="btn-ghost !text-red-600" onClick={() => setConfirm({ type: 'clear' })}><Trash2 size={16} /> Clear All Data</button>
        </div>
      </section>
      {confirm && (
        <Modal title={confirm.type === 'clear' ? 'Clear all data?' : 'Replace workspace?'} onClose={() => setConfirm(null)}>
          <p className="muted">{confirm.type === 'clear'
            ? 'This removes every task, note, reflection and focus record from this browser. It cannot be undone.'
            : `The backup has ${confirm.data.tasks.length} tasks. It will replace everything currently in this browser.`}</p>
          <div className="mt-4 flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setConfirm(null)}>Cancel</button>
            <button className={confirm.type === 'clear' ? 'btn bg-red-600 text-white hover:bg-red-700' : 'btn-primary'} onClick={apply}>{confirm.type === 'clear' ? 'Delete everything' : 'Replace'}</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
