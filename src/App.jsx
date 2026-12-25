import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  BarChart3, Brain, Briefcase, CalendarClock, CalendarPlus, Check, ChevronLeft, ChevronRight,
  Download, FileSpreadsheet, Gem, Inbox, ListChecks, Moon, MoonStar, NotebookPen, PanelLeft,
  Pause, Play, Plus, Power, Printer, RotateCcw, ShieldCheck, Sparkles, Star, Sun, Target,
  Timer, Trash2, Upload, Volume2, Wallet, X,
} from 'lucide-react'
import {
  CURRENCIES, DURATIONS, PROJECTS, PROJECT_COLORS, activeTop3, autoSchedule, clock, dayKey,
  emptyWorkspace, extractActions, fmtMin, isToday, lastDays, money, parseBrainDump, parseLine,
  sanitize, schedulePreview, uid, useWorkspace,
} from './lib/store.js'
import { PRESETS, useTimer } from './lib/timer.js'
import * as audio from './lib/audio.js'
import { HOME, PAGES } from './lib/seo.js'

const VIEWS = [
  ['today', 'Today', Target], ['timeline', 'Timeline', CalendarClock], ['focus', 'Focus', Timer],
  ['notes', 'Meeting Notes', NotebookPen], ['inbox', 'Inbox', Inbox], ['review', 'Review & Timesheets', BarChart3],
]
const ICON = { size: 18, strokeWidth: 1.75 }
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const on = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-sm sm:items-center sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className={`modal-in max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-hairline bg-white p-5 dark:border-white/10 dark:bg-elevated sm:rounded-3xl sm:p-6 ${wide ? 'max-w-2xl' : 'max-w-lg'}`}>
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X {...ICON} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

function TaskRow({ task, onToggle, onFocus, onStar, onDelete, onSchedule, currency }) {
  return (
    <li className="task-row group flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-slate-50 dark:hover:bg-white/5">
      <button onClick={() => onToggle(task.id)} aria-label={task.done ? 'Mark not done' : 'Mark done'}
        className={`task-check flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${task.done ? 'border-emerald2 bg-emerald2 text-white' : 'border-slate-300 text-transparent hover:border-cobalt dark:border-slate-600'}`}>
        <Check size={14} strokeWidth={3} />
      </button>
      <span className="h-8 w-[3px] shrink-0 rounded-full" style={{ background: PROJECT_COLORS[task.project] }} />
      <div className="min-w-0 flex-1">
        <p className={`truncate text-[15px] font-medium ${task.done ? 'text-ink2 line-through dark:text-slate-500' : ''}`}>{task.title}</p>
        <p className="num mt-0.5 flex flex-wrap gap-x-2 text-xs text-ink2 dark:text-slate-400">
          <span>{fmtMin(task.duration)}</span>
          {task.startMin !== null && task.blockedOn === dayKey() && <span>{clock(task.startMin)}–{clock(task.startMin + task.duration)}</span>}
          <span>{task.project}</span>
          {task.client && <span className="font-sans">{task.client}</span>}
          {task.billable && task.rate > 0 && <span className="text-emerald2">{money(task.duration / 60 * task.rate, currency)}</span>}
        </p>
      </div>
      <div className="row-actions flex shrink-0 items-center">
        <button className="icon-btn" title="Focus" aria-label="Focus on task" onClick={() => onFocus(task.id)}><Timer {...ICON} /></button>
        <button className="icon-btn" title="Star to Top 3" aria-label="Star to Top 3" onClick={() => onStar(task.id)}><Star {...ICON} className={task.bucket === 'top3' ? 'fill-amber-400 text-amber-400' : ''} /></button>
        <button className="icon-btn" title="Schedule" aria-label="Schedule task" onClick={() => onSchedule(task)}><CalendarPlus {...ICON} /></button>
        <button className="icon-btn hover:!text-red-600" title="Delete" aria-label="Delete task" onClick={() => onDelete(task.id)}><Trash2 {...ICON} /></button>
      </div>
    </li>
  )
}

export default function App() {
  const { ws, setWs, update, saveError } = useWorkspace()
  const timer = useTimer(update)
  const [view, setView] = useState(() => {
    const h = window.location.hash.replace('#/', '')
    return VIEWS.some(([id]) => id === h) ? h : 'today'
  })
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState('')
  const [today, setToday] = useState(dayKey())
  const [now, setNow] = useState(new Date())
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const [collapsed, setCollapsed] = useState(false)
  const [filter, setFilter] = useState('')
  const [soundType, setSoundType] = useState('silence')
  const [volume, setVol] = useState(0.4)
  const captureRef = useRef(null)
  const settings = ws.settings
  const currency = settings.currency

  const go = useCallback((v) => {
    setView(v)
    try { history.replaceState({}, '', `#/${v}`) } catch { /* ignore */ }
    window.scrollTo(0, 0)
  }, [])
  useEffect(() => {
    const onHash = () => { const h = window.location.hash.replace('#/', ''); if (VIEWS.some(([id]) => id === h)) setView(h) }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => { const id = setInterval(() => { setToday(dayKey()); setNow(new Date()) }, 30000); return () => clearInterval(id) }, [])
  useEffect(() => { document.title = HOME.title }, [])
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(''), 4200); return () => clearTimeout(id) }, [toast])
  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target.tagName || '').toLowerCase()
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); go('today'); setTimeout(() => captureRef.current?.focus(), 50) }
      else if (e.key === '/' && tag !== 'input' && tag !== 'textarea' && tag !== 'select') { e.preventDefault(); go('today'); setTimeout(() => captureRef.current?.focus(), 50) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go])

  const toggleTheme = () => {
    const next = !dark; setDark(next)
    document.documentElement.classList.toggle('dark', next)
    try { localStorage.setItem('klarflow.theme', next ? 'dark' : 'light') } catch { /* ignore */ }
  }
  const patch = useCallback((id, fn) => update((w) => ({ tasks: w.tasks.map((t) => (t.id === id ? { ...t, ...fn(t, w) } : t)) })), [update])
  const makeTask = useCallback((item, bucket = 'today', startMin = null) => ({
    id: uid(), title: item.title, duration: item.duration || 30, project: item.project || 'Deep Work',
    bucket, done: false, completedOn: null, startMin, blockedOn: startMin === null ? null : dayKey(),
    client: item.client || '', rate: item.rate || (item.client ? settings.defaultRate : 0),
    billable: !!(item.client || item.billable), createdAt: Date.now(),
  }), [settings.defaultRate])

  const actions = useMemo(() => ({
    add: (item, bucket = 'today', startMin = null) => {
      const full = bucket === 'top3' && activeTop3(ws.tasks).length >= 3
      if (full) setToast('Top 3 is full, so this went to Today.')
      update((w) => ({ tasks: [...w.tasks, makeTask(item, full ? 'today' : bucket, startMin)] }))
    },
    toggle: (id) => patch(id, (t, w) => {
      if (!t.done) return { done: true, completedOn: dayKey() }
      return { done: false, completedOn: null, bucket: t.bucket === 'top3' && activeTop3(w.tasks).length >= 3 ? 'today' : t.bucket }
    }),
    remove: (id) => { update((w) => ({ tasks: w.tasks.filter((t) => t.id !== id) })); setToast('Task deleted.') },
    star: (id) => patch(id, (t, w) => {
      if (t.bucket === 'top3') return { bucket: 'today' }
      if (activeTop3(w.tasks).length >= 3) { setToast('Top 3 is full — unstar something first.'); return {} }
      return { bucket: 'top3' }
    }),
    schedule: (task) => setModal({ type: 'schedule', task }),
    focus: (id) => { timer.setTask(id); go('focus') },
  }), [ws.tasks, update, patch, timer, go, makeTask])

  const todayTasks = ws.tasks.filter((t) => isToday(t, today) && (!filter || t.project === filter || t.client === filter))
  const top3 = todayTasks.filter((t) => t.bucket === 'top3')
  const rest = todayTasks.filter((t) => t.bucket !== 'top3')
  const inbox = ws.tasks.filter((t) => t.bucket === 'inbox' && !t.done)
  const planned = ws.tasks.filter((t) => isToday(t, today) && !t.done).reduce((a, t) => a + t.duration, 0)
  const clients = [...new Set(ws.tasks.map((t) => t.client).filter(Boolean))]
  const earned = useMemo(() => {
    let sum = ws.tasks.filter((t) => t.done && t.completedOn === today && t.billable && t.rate > 0)
      .reduce((a, t) => a + t.duration / 60 * t.rate, 0)
    const focusTask = ws.tasks.find((t) => t.id === timer.taskId)
    if (timer.running && timer.preset.focus && focusTask?.billable && focusTask.rate > 0) {
      sum += Math.max(0, timer.total - timer.left) / 3600 * focusTask.rate
    }
    return sum
  }, [ws.tasks, today, timer.running, timer.preset, timer.taskId, timer.total, timer.left])

  const rowProps = { onToggle: actions.toggle, onFocus: actions.focus, onStar: actions.star, onDelete: actions.remove, onSchedule: actions.schedule, currency }
  const viewTitle = VIEWS.find(([id]) => id === view)?.[1] || 'Today'

  return (
    <div className="min-h-dvh">
      {/* Sidebar (desktop) */}
      <aside className={`fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-hairline bg-white transition-all dark:border-white/10 dark:bg-surface lg:flex ${collapsed ? 'w-[72px]' : 'w-60'}`}>
        <div className="flex h-14 items-center gap-2.5 px-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cobalt text-white"><Sparkles size={18} strokeWidth={1.75} /></span>
          {!collapsed && <span className="text-[17px] font-bold tracking-tight">KlarFlow</span>}
          <button className="icon-btn ml-auto" onClick={() => setCollapsed(!collapsed)} aria-label="Collapse sidebar"><PanelLeft {...ICON} /></button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3" aria-label="Main">
          {VIEWS.map(([id, label, Icon]) => (
            <button key={id} onClick={() => go(id)} className={`nav-item ${view === id ? 'active' : ''} ${collapsed ? 'justify-center px-0' : ''}`} title={label}>
              <Icon {...ICON} />{!collapsed && <span>{label}</span>}
              {!collapsed && id === 'inbox' && inbox.length > 0 && <span className="num ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-xs dark:bg-white/10">{inbox.length}</span>}
            </button>
          ))}
          {!collapsed && <>
            <p className="label px-3 pb-1.5 pt-6">Projects</p>
            {PROJECTS.map((p) => (
              <button key={p} onClick={() => { setFilter(filter === p ? '' : p); go('today') }} className={`nav-item ${filter === p ? 'active' : ''}`}>
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: PROJECT_COLORS[p] }} />{p}
              </button>
            ))}
            {clients.length > 0 && <p className="label px-3 pb-1.5 pt-6">Clients</p>}
            {clients.map((c) => (
              <button key={c} onClick={() => { setFilter(filter === c ? '' : c); go('today') }} className={`nav-item ${filter === c ? 'active' : ''}`}>
                <Briefcase {...ICON} />{c}
              </button>
            ))}
          </>}
        </nav>
        <div className="p-3">
          <div className={`flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-800 dark:bg-emerald2/10 dark:text-emerald-300 ${collapsed ? 'justify-center px-0' : ''}`}>
            <ShieldCheck size={16} strokeWidth={1.75} />{!collapsed && '100% Local • GDPR-Safe'}
          </div>
        </div>
      </aside>

      <div className={collapsed ? 'lg:pl-[72px]' : 'lg:pl-60'}>
        {/* Header */}
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-hairline bg-canvas/85 px-4 backdrop-blur dark:border-white/10 dark:bg-obsidian/85 sm:px-6">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cobalt text-white lg:hidden"><Sparkles size={16} strokeWidth={1.75} /></span>
          <h1 className="truncate text-[17px] font-semibold">{viewTitle}</h1>
          <div className="ml-auto flex items-center gap-2">
            {settings.billableMode && (
              <button className="pill num !border-emerald-200 !bg-emerald-50 font-semibold text-emerald-800 dark:!border-emerald2/30 dark:!bg-emerald2/10 dark:text-emerald-300" onClick={() => go('review')} title="Earned today from completed billable work">
                <Wallet size={15} strokeWidth={1.75} /><span className="hidden sm:inline">Earned today</span>{money(earned, currency)}
              </button>
            )}
            <button className="btn-primary !min-h-[40px] px-3" onClick={() => setModal({ type: 'braindump' })}>
              <Brain size={16} strokeWidth={1.75} /><span className="hidden sm:inline">Brain-Dump</span>
            </button>
            <button className="icon-btn" onClick={() => setModal({ type: 'shutdown' })} title="Shutdown ritual" aria-label="Shutdown ritual"><Power {...ICON} /></button>
            <button className="pill num hidden font-semibold text-cobalt md:inline-flex" onClick={() => setModal({ type: 'pro' })}>
              <Gem size={15} strokeWidth={1.75} />Pro €24
            </button>
            <button className="icon-btn" onClick={toggleTheme} aria-label="Toggle theme">{dark ? <Sun {...ICON} /> : <Moon {...ICON} />}</button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12">
          {saveError && <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber2/30 dark:bg-amber2/10 dark:text-amber-200">Browser storage is full or blocked, so changes may not be saved. Export a backup from Review.</p>}
          {filter && (
            <p className="mb-4 flex items-center gap-2 text-sm">Showing <strong>{filter}</strong>
              <button className="btn-ghost !min-h-[32px] px-2 py-1 text-xs" onClick={() => setFilter('')}><X size={13} />Clear</button></p>
          )}
          {view === 'today' && <TodayView {...{ ws, update, actions, rowProps, top3, rest, planned, captureRef, setModal, go, earned, currency, settings }} />}
          {view === 'timeline' && <TimelineView {...{ ws, actions, setModal, now, today }} />}
          {view === 'focus' && <FocusView {...{ ws, timer, actions, soundType, setSoundType, volume, setVol, earned, currency, settings, update }} />}
          {view === 'notes' && <NotesView {...{ ws, update, actions, setToast, go, settings }} />}
          {view === 'inbox' && (
            <section className="card">
              <h2 className="h2">Inbox</h2>
              <p className="muted mt-1">Capture now, decide later. Star to move into your Top 3.</p>
              {inbox.length === 0
                ? <EmptyState text="Inbox zero. Capture a thought with the quick bar on Today." actionLabel="Go to Today" onAction={() => go('today')} />
                : <ul className="mt-3 divide-y divide-hairline dark:divide-white/5">{inbox.map((t) => <TaskRow key={t.id} task={t} {...rowProps} />)}</ul>}
            </section>
          )}
          {view === 'review' && <ReviewView {...{ ws, setWs, update, today, setToast, currency, settings }} />}
          <footer className="mt-10 border-t border-hairline pt-5 dark:border-white/10">
            <p className="label mb-2">Guides</p>
            <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-ink2 dark:text-slate-400">
              {PAGES.map((p) => <li key={p.path}><a className="hover:text-cobalt hover:underline" href={`#/${view}`} onClick={(e) => { e.preventDefault(); setModal({ type: 'guide', page: p }) }}>{p.title}</a></li>)}
            </ul>
            <p className="muted mt-3">No account, no uploads, no analytics. Your tasks, notes and timesheets never leave this device.</p>
          </footer>
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-hairline bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-white/10 dark:bg-surface/95 lg:hidden" aria-label="Main">
        {VIEWS.slice(0, 5).map(([id, label, Icon]) => (
          <button key={id} onClick={() => go(id)} className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${view === id ? 'text-cobalt' : 'text-ink2 dark:text-slate-400'}`}>
            <Icon size={20} strokeWidth={1.75} />{label.replace('Meeting Notes', 'Notes')}
          </button>
        ))}
      </nav>

      {toast && <div className="toast-in fixed bottom-20 right-4 z-50 max-w-sm rounded-xl bg-ink px-4 py-3 text-sm font-medium text-white dark:bg-elevated dark:ring-1 dark:ring-white/15 lg:bottom-6">{toast}</div>}
      {modal?.type === 'braindump' && <BrainDumpModal onClose={() => setModal(null)} {...{ ws, update, makeTask, setToast, go }} />}
      {modal?.type === 'schedule' && <ScheduleModal task={modal.task} onClose={() => setModal(null)} patch={patch} setToast={setToast} />}
      {modal?.type === 'shutdown' && <ShutdownModal onClose={() => setModal(null)} {...{ ws, update, today, setToast }} />}
      {modal?.type === 'pro' && (
        <Modal title="KlarFlow Pro — €24 one-time" onClose={() => setModal(null)}>
          <p className="muted">Pro is planned as a single €24 payment, no subscription: encrypted sync, calendar export and advanced timesheets.</p>
          <p className="muted mt-3">It cannot be bought yet. Everything you see here is free, and your data stays on your device either way.</p>
          <button className="btn-primary mt-5 w-full" onClick={() => setModal(null)}>Keep using free KlarFlow</button>
        </Modal>
      )}
      {modal?.type === 'guide' && (
        <Modal title={modal.page.title} onClose={() => setModal(null)} wide>
          <p className="muted">{modal.page.description}</p>
          {(modal.page.faq || []).map(([q, a]) => (
            <div key={q} className="mt-4"><h3 className="font-semibold">{q}</h3><p className="muted mt-1">{a}</p></div>
          ))}
        </Modal>
      )}
    </div>
  )
}

function EmptyState({ text, actionLabel, onAction }) {
  return (
    <div className="py-10 text-center">
      <p className="muted">{text}</p>
      {actionLabel && <button className="btn-primary mt-4" onClick={onAction}>{actionLabel}</button>}
    </div>
  )
}

function QuickCapture({ actions, captureRef, settings }) {
  const [title, setTitle] = useState('')
  const [duration, setDuration] = useState(30)
  const [client, setClient] = useState('')
  const [rate, setRate] = useState(settings.defaultRate)
  const submit = (bucket) => {
    const parsed = parseLine(title)
    if (!parsed) return
    actions.add({ ...parsed, duration: title.match(/\d+\s*(h|min|m)\b/i) ? parsed.duration : duration, client: client || parsed.client, rate: client || parsed.client ? Number(rate) || 0 : 0 }, bucket)
    setTitle('')
  }
  return (
    <form className="card !p-3" onSubmit={(e) => { e.preventDefault(); submit('today') }}>
      <div className="flex flex-wrap items-center gap-2">
        <Plus className="ml-1 shrink-0 text-ink2" size={18} strokeWidth={1.75} />
        <input ref={captureRef} value={title} onChange={(e) => setTitle(e.target.value)}
          placeholder="Quick capture…  e.g. Send proposal 45m @Acme   ( / or ⌘K )"
          className="min-h-[44px] min-w-[180px] flex-1 bg-transparent text-[15px] outline-none placeholder:text-slate-400" aria-label="Quick capture task" />
        <select className="field num !min-h-[40px]" value={duration} onChange={(e) => setDuration(Number(e.target.value))} aria-label="Duration">
          {DURATIONS.map((d) => <option key={d} value={d}>{fmtMin(d)}</option>)}
        </select>
        <input className="field w-28" value={client} onChange={(e) => setClient(e.target.value)} placeholder="Client" aria-label="Client name" />
        <span className="num flex items-center gap-1 text-sm text-ink2">{CURRENCIES[settings.currency]}
          <input className="field num w-20" type="number" min="0" value={rate} onChange={(e) => setRate(e.target.value)} aria-label="Hourly rate" />/h</span>
        <button type="submit" className="btn-primary">Add</button>
        <button type="button" className="btn-ghost" onClick={() => submit('inbox')}>Inbox</button>
      </div>
    </form>
  )
}

function TodayView({ ws, update, actions, rowProps, top3, rest, planned, captureRef, setModal, go, earned, currency, settings }) {
  const pct = Math.min(100, planned / ws.capacity * 100)
  const over = planned > ws.capacity
  const dateLabel = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label">{dateLabel}</p>
          <h2 className="mt-1 text-2xl font-bold">Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}.</h2>
          <p className="muted mt-1">Three priorities, one calm day. Everything stays on this device.</p>
        </div>
        <label className="pill cursor-pointer">
          <input type="checkbox" className="h-4 w-4 accent-emerald-600" checked={settings.billableMode}
            onChange={(e) => update((w) => ({ settings: { ...w.settings, billableMode: e.target.checked } }))} />
          Billable Mode
          {settings.billableMode && <span className="num font-semibold text-emerald2">{money(earned, currency)}</span>}
        </label>
      </div>
      <QuickCapture actions={actions} captureRef={captureRef} settings={settings} />
      <section className="card">
        <div className="flex items-center justify-between gap-3">
          <h2 className="h2 flex items-center gap-2"><Star size={17} strokeWidth={1.75} className="text-amber-500" />Top 3 priorities</h2>
          <span className="num text-sm text-ink2 dark:text-slate-400">{top3.filter((t) => !t.done).length} open</span>
        </div>
        {top3.length === 0
          ? <EmptyState text="No priorities yet. Star a task below, or brain-dump your day." actionLabel="Brain-Dump My Day" onAction={() => setModal({ type: 'braindump' })} />
          : <ul className="mt-2 divide-y divide-hairline dark:divide-white/5">{top3.map((t) => <TaskRow key={t.id} task={t} {...rowProps} />)}</ul>}
      </section>
      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="h2">Today</h2>
          <div className="flex items-center gap-3">
            <span className={`num text-sm ${over ? 'font-semibold text-amber2' : 'text-ink2 dark:text-slate-400'}`}>{fmtMin(planned)} planned / {fmtMin(ws.capacity)} capacity</span>
            <button className="btn-ghost !min-h-[36px] px-3 py-1.5 text-[13px]" onClick={() => go('timeline')}><CalendarClock size={15} strokeWidth={1.75} />Timeline</button>
          </div>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin="0" aria-valuemax="100">
          <div className={`h-full rounded-full transition-all ${over ? 'bg-amber2' : 'bg-cobalt'}`} style={{ width: `${pct}%` }} />
        </div>
        {over && <p className="mt-2 text-sm font-medium text-amber2">Over capacity by {fmtMin(planned - ws.capacity)} — move something to tomorrow or the inbox.</p>}
        {rest.length === 0
          ? <EmptyState text="Nothing else planned. Enjoy the calm, or capture the next thing above." />
          : <ul className="mt-2 divide-y divide-hairline dark:divide-white/5">{rest.map((t) => <TaskRow key={t.id} task={t} {...rowProps} />)}</ul>}
      </section>
    </div>
  )
}

function TimelineView({ ws, actions, setModal, now, today }) {
  const START = 7 * 60, END = 21 * 60, PX = 1.1
  const scheduled = ws.tasks.filter((t) => t.blockedOn === today && t.startMin !== null && !t.done)
    .sort((a, b) => a.startMin - b.startMin)
  const unscheduled = ws.tasks.filter((t) => isToday(t, today) && !t.done && !(t.blockedOn === today && t.startMin !== null))
  const breaks = []
  for (let i = 0; i < scheduled.length - 1; i++) {
    const end = scheduled[i].startMin + scheduled[i].duration
    const gap = scheduled[i + 1].startMin - end
    if (gap >= 10) breaks.push({ startMin: end, duration: gap, label: gap >= 40 ? 'Lunch / break' : 'Buffer' })
  }
  const nowMin = now.getHours() * 60 + now.getMinutes()
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-2xl font-bold">Your day, blocked.</h2>
          <p className="muted mt-1">07:00–21:00, sized by duration. Buffers and lunch are hatched.</p></div>
        <button className="btn-primary" onClick={() => setModal({ type: 'braindump' })}><Brain size={16} strokeWidth={1.75} />Brain-Dump My Day</button>
      </div>
      <section className="card overflow-hidden !p-0">
        <div className="relative" style={{ height: (END - START) * PX }}>
          {Array.from({ length: 15 }, (_, i) => START + i * 60).map((m) => (
            <div key={m} className="absolute inset-x-0 border-t border-hairline dark:border-white/5" style={{ top: (m - START) * PX }}>
              <span className="num absolute left-3 top-1 text-[11px] text-ink2 dark:text-slate-500">{clock(m)}</span>
            </div>
          ))}
          {nowMin >= START && nowMin <= END && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 z-[1] border-t-2 border-red-500/60" style={{ top: (nowMin - START) * PX }}>
              <span className="num absolute -top-2.5 right-3 rounded bg-red-500/80 px-1.5 py-0.5 text-[10px] font-bold text-white">{clock(nowMin)}</span>
            </div>
          )}
          {breaks.map((b, i) => (
            <div key={i} className="hatch absolute left-16 right-3 z-[2] flex items-center rounded-lg px-3 text-xs font-medium text-ink2 dark:text-slate-400"
              style={{ top: (b.startMin - START) * PX + 2, height: Math.max(18, b.duration * PX - 4) }}>
              {b.label} · <span className="num ml-1">{fmtMin(b.duration)}</span>
            </div>
          ))}
          {scheduled.map((t) => {
            const compact = t.duration <= 30
            return (
            <button key={t.id} onClick={() => actions.focus(t.id)}
              className={`absolute left-16 right-3 z-[2] overflow-hidden rounded-xl border border-hairline bg-white px-3 text-left transition hover:border-cobalt dark:border-white/10 dark:bg-elevated ${compact ? 'flex items-center gap-2 py-1' : 'py-2'}`}
              style={{ top: (t.startMin - START) * PX + 2, height: Math.max(34, t.duration * PX - 4), borderLeft: `3px solid ${PROJECT_COLORS[t.project]}` }}>
              {compact ? <>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{t.title}</span>
                <span className="num shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-ink2 dark:bg-white/10 dark:text-slate-300">{clock(t.startMin)} · {fmtMin(t.duration)}</span>
              </> : <>
                <span className="block truncate text-sm font-semibold">{t.title}</span>
                <span className="num block text-xs text-ink2 dark:text-slate-400">{clock(t.startMin)}–{clock(t.startMin + t.duration)} · {fmtMin(t.duration)}{t.client ? ` · ${t.client}` : ''}</span>
              </>}
            </button>
            )
          })}
          {scheduled.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
              <p className="muted">Nothing blocked yet today.</p>
              <button className="btn-primary" onClick={() => setModal({ type: 'braindump' })}>Auto-schedule my day</button>
            </div>
          )}
        </div>
      </section>
      {unscheduled.length > 0 && (
        <section className="card">
          <h2 className="h2">Not scheduled yet</h2>
          <ul className="mt-2 divide-y divide-hairline dark:divide-white/5">
            {unscheduled.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-2.5">
                <span className="h-8 w-[3px] rounded-full" style={{ background: PROJECT_COLORS[t.project] }} />
                <span className="min-w-0 flex-1 truncate font-medium">{t.title}</span>
                <span className="num text-sm text-ink2 dark:text-slate-400">{fmtMin(t.duration)}</span>
                <button className="btn-ghost !min-h-[36px] px-3 py-1.5 text-[13px]" onClick={() => actions.schedule(t)}><CalendarPlus size={15} strokeWidth={1.75} />Schedule</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function FocusView({ ws, timer, actions, soundType, setSoundType, volume, setVol, earned, currency, settings, update }) {
  const open = ws.tasks.filter((t) => !t.done && t.bucket !== 'inbox')
  const task = ws.tasks.find((t) => t.id === timer.taskId)
  const R = 104, CIRC = 2 * Math.PI * R
  const frac = timer.total ? timer.left / timer.total : 0
  const setSound = (type) => { setSoundType(type); audio.playSound(type, volume) }
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-2xl font-bold">Focus studio</h2><p className="muted mt-1">One task, one timer, nothing else.</p></div>
        <label className="pill cursor-pointer">
          <input type="checkbox" className="h-4 w-4 accent-emerald-600" checked={settings.billableMode}
            onChange={(e) => update((w) => ({ settings: { ...w.settings, billableMode: e.target.checked } }))} />
          Billable Mode
          {settings.billableMode && <span className="num font-semibold text-emerald2">{money(earned, currency)} earned</span>}
        </label>
      </div>
      <section className="card flex flex-col items-center px-5 py-8">
        <div className="flex flex-wrap justify-center gap-2" role="tablist" aria-label="Timer presets">
          {PRESETS.map((p) => (
            <button key={p.id} onClick={() => timer.select(p.id)}
              className={`btn !min-h-[40px] rounded-full px-4 ${timer.preset.id === p.id ? 'bg-cobalt text-white' : 'border border-hairline bg-white text-ink2 hover:text-ink dark:border-white/10 dark:bg-surface dark:text-slate-300'}`}>{p.label}</button>
          ))}
        </div>
        <div className="relative mt-8">
          {timer.running && <div className="glow-pulse absolute inset-6 rounded-full bg-cobalt/20 blur-2xl" aria-hidden="true" />}
          <svg width="248" height="248" viewBox="0 0 248 248" className="relative -rotate-90" role="img" aria-label={`${mmss(timer.left)} remaining`}>
            <circle cx="124" cy="124" r={R} fill="none" strokeWidth="6" className="stroke-slate-100 dark:stroke-white/10" />
            <circle cx="124" cy="124" r={R} fill="none" stroke="#2563EB" strokeWidth="6" strokeLinecap="round"
              strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - frac)} style={{ transition: 'stroke-dashoffset 300ms linear' }} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="num text-5xl font-semibold tracking-tight">{mmss(timer.left)}</span>
            <span className="label mt-2">{timer.finished ? 'Done — nice work' : timer.running ? 'Focusing' : 'Ready'}</span>
            {settings.billableMode && task?.billable && task.rate > 0 && (
              <span className="num mt-2 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-800 dark:bg-emerald2/10 dark:text-emerald-300">
                {money(Math.max(0, timer.total - timer.left) / 3600 * task.rate, currency)} this session
              </span>
            )}
          </div>
        </div>
        <select className="field mt-6 w-full max-w-md" value={timer.taskId} onChange={(e) => timer.setTask(e.target.value)} aria-label="Focus task">
          <option value="">No linked task</option>
          {open.map((t) => <option key={t.id} value={t.id}>{t.title}{t.client ? ` — ${t.client}` : ''}</option>)}
        </select>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {timer.running
            ? <button className="btn-primary px-6" onClick={timer.pause}><Pause size={16} strokeWidth={1.75} />Pause</button>
            : <button className="btn-primary px-6" onClick={timer.start}><Play size={16} strokeWidth={1.75} />Start</button>}
          <button className="btn-ghost" onClick={timer.reset}><RotateCcw size={16} strokeWidth={1.75} />Reset</button>
          {task && <button className="btn-ghost" onClick={() => { timer.finishEarly(); actions.toggle(task.id) }}><Check size={16} strokeWidth={1.75} />Mark task done</button>}
        </div>
        <div className="mt-8 w-full max-w-md border-t border-hairline pt-5 dark:border-white/10">
          <p className="label flex items-center gap-2"><Volume2 size={14} strokeWidth={1.75} />Ambient sound</p>
          <div className="mt-3 flex items-center gap-2">
            <div className="flex flex-1 rounded-lg border border-hairline p-1 dark:border-white/10" role="group" aria-label="Ambient sound">
              {[['silence', 'Off'], ['brown', 'Brown Noise'], ['rain', 'Soft Rain']].map(([id, label]) => (
                <button key={id} onClick={() => setSound(id)} className={`min-h-[40px] flex-1 rounded-md px-2 text-[13px] font-medium ${soundType === id ? 'bg-cobalt text-white' : 'text-ink2 dark:text-slate-300'}`}>{label}</button>
              ))}
            </div>
            <input type="range" min="0" max="1" step="0.05" value={volume} aria-label="Volume" className="w-24 accent-blue-600"
              onChange={(e) => { const v = Number(e.target.value); setVol(v); audio.setVolume(v) }} />
          </div>
          <p className="muted mt-3 text-center">Sound is generated in your browser. Focus minutes are logged locally.</p>
        </div>
      </section>
    </div>
  )
}

function NotesView({ ws, update, actions, setToast, go, settings }) {
  const [selected, setSelected] = useState({})
  const found = useMemo(() => extractActions(ws.meetingNotes), [ws.meetingNotes])
  const chosen = found.filter((a, i) => selected[i] !== false)
  const addSelected = (bucket) => {
    chosen.forEach((a) => actions.add({ ...a, rate: a.client ? settings.defaultRate : 0 }, bucket))
    setToast(`${chosen.length} action${chosen.length === 1 ? '' : 's'} added to ${bucket === 'inbox' ? 'Inbox' : 'Today'}.`)
    go(bucket === 'inbox' ? 'inbox' : 'today')
  }
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Meeting notes → actions</h2>
        <p className="muted mt-1 flex items-center gap-1.5"><ShieldCheck size={15} strokeWidth={1.75} className="text-emerald2" />
          No cloud AI — your confidential client notes never leave your device. Extraction runs locally with rules, not a server.</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="h2">Raw notes</h2>
          <textarea className="field mt-3 min-h-[340px] w-full resize-y leading-relaxed" value={ws.meetingNotes}
            onChange={(e) => update(() => ({ meetingNotes: e.target.value }))}
            placeholder={'Paste meeting notes here…\nTODO: Send proposal by Friday\n- [ ] Review contract 30m @Acme'} aria-label="Meeting notes" />
          <p className="muted mt-2">Lines with TODO:, Action:, - [ ], a direct instruction, or a named owner with a task are picked up. General discussion is ignored.</p>
        </section>
        <section className="card">
          <h2 className="h2 flex items-center gap-2"><ListChecks size={17} strokeWidth={1.75} className="text-cobalt" />Extracted actions
            <span className="num ml-auto rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-cobalt dark:bg-cobalt/15">{found.length} found</span></h2>
          {found.length === 0
            ? <EmptyState text="No actions found yet. Try a line starting with TODO: or containing a verb like send, review or call." />
            : <>
              <ul className="mt-3 space-y-2">
                {found.map((a, i) => (
                  <li key={i} className="flex items-start gap-3 rounded-xl border border-hairline px-3 py-2.5 dark:border-white/10">
                    <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-blue-600" checked={selected[i] !== false}
                      onChange={(e) => setSelected({ ...selected, [i]: e.target.checked })} aria-label={`Select ${a.title}`} />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium leading-snug">{a.title}</p>
                      <p className="num mt-0.5 text-xs text-ink2 dark:text-slate-400">{fmtMin(a.duration)} · {a.project}{a.client ? ` · @${a.client}` : ''}{a.due ? ` · ${a.due}` : ''}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap gap-2">
                <button className="btn-primary flex-1" disabled={chosen.length === 0} onClick={() => addSelected('today')}>Add Selected to Today ({chosen.length})</button>
                <button className="btn-ghost" disabled={chosen.length === 0} onClick={() => addSelected('inbox')}>To Inbox</button>
              </div>
            </>}
        </section>
      </div>
    </div>
  )
}

function BrainDumpModal({ onClose, ws, update, makeTask, setToast, go }) {
  const [text, setText] = useState('Client call 30m @Acme\nDesign homepage hero 90m @Acme\nReply to invoices 20m\nWrite proposal 1h @StudioNord')
  const [start, setStart] = useState(ws.settings.startTime || '09:00')
  const items = useMemo(() => parseBrainDump(text), [text])
  const startMin = Number(start.slice(0, 2)) * 60 + Number(start.slice(3, 5))
  const plan = useMemo(() => autoSchedule(items, startMin, ws.capacity), [items, startMin, ws.capacity])
  const apply = () => {
    update((w) => ({ tasks: [...w.tasks, ...plan.placed.map((p) => makeTask(p, 'today', p.startMin))],
      settings: { ...w.settings, startTime: start } }))
    setToast(`${plan.placed.length} tasks scheduled until ${clock(plan.endMin)}.`)
    onClose(); go('timeline')
  }
  return (
    <Modal title="Brain-Dump My Day" onClose={onClose} wide>
      <p className="muted">Paste messy lines, one per task. Durations like <span className="num">30m</span>, <span className="num">90min</span>, <span className="num">1.5h</span> and tags like <span className="num">@Acme</span> or <span className="num">#Client</span> are understood. No duration means 30m.</p>
      <textarea className="field mt-4 min-h-[150px] w-full resize-y leading-relaxed" value={text} onChange={(e) => setText(e.target.value)} aria-label="Brain dump" autoFocus />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm font-medium">Start
          <input type="time" className="field num" value={start} onChange={(e) => setStart(e.target.value)} /></label>
        <span className="num text-sm text-ink2 dark:text-slate-400">{items.length} tasks · {fmtMin(plan.total)} work · ends {clock(plan.endMin)}</span>
      </div>
      {plan.overload && <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 dark:border-amber2/30 dark:bg-amber2/10 dark:text-amber-200">
        Overload warning: {fmtMin(plan.total)} exceeds your {fmtMin(ws.capacity)} daily capacity. Consider moving something out.</p>}
      {items.length > 0 && (
        <ul className="mt-4 max-h-56 space-y-1.5 overflow-y-auto pr-1">
          {schedulePreview(plan).map((p, i) => p.kind === 'task' ? (
            <li key={i} className="flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-white/5">
              <span className="num font-semibold text-cobalt">{clock(p.startMin)}</span>
              <span className="min-w-0 flex-1 truncate font-medium">{p.title}</span>
              <span className="num text-ink2 dark:text-slate-400">{fmtMin(p.duration)}{p.client ? ` · @${p.client}` : ''}</span>
            </li>
          ) : (
            <li key={i} className="hatch flex items-center gap-3 rounded-lg px-3 py-1.5 text-xs text-ink2 dark:text-slate-400">
              <span className="num">{clock(p.startMin)}</span>{p.label} · <span className="num">{fmtMin(p.duration)}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5 flex gap-2">
        <button className="btn-ghost flex-1" onClick={onClose}>Cancel</button>
        <button className="btn-primary flex-[2]" disabled={items.length === 0} onClick={apply}><Sparkles size={16} strokeWidth={1.75} />Auto-Schedule My Day</button>
      </div>
    </Modal>
  )
}

function ScheduleModal({ task, onClose, patch, setToast }) {
  const [time, setTime] = useState(task.startMin !== null ? clock(task.startMin) : '09:00')
  const save = () => {
    const mins = Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
    patch(task.id, () => ({ startMin: mins, blockedOn: dayKey(), bucket: task.bucket === 'inbox' ? 'today' : task.bucket }))
    setToast(`Scheduled at ${time}.`); onClose()
  }
  return (
    <Modal title="Schedule task" onClose={onClose}>
      <p className="font-medium">{task.title}</p>
      <p className="muted num mt-1">{fmtMin(task.duration)} · {task.project}{task.client ? ` · ${task.client}` : ''}</p>
      <label className="mt-4 flex items-center gap-3 text-sm font-medium">Start time
        <input type="time" className="field num" value={time} onChange={(e) => setTime(e.target.value)} autoFocus /></label>
      <div className="mt-5 flex gap-2">
        <button className="btn-ghost flex-1" onClick={() => { patch(task.id, () => ({ startMin: null, blockedOn: null })); onClose() }}>Unschedule</button>
        <button className="btn-primary flex-1" onClick={save}>Save</button>
      </div>
    </Modal>
  )
}

function ShutdownModal({ onClose, ws, update, today, setToast }) {
  const [text, setText] = useState(ws.reflections[today] || '')
  const done = ws.tasks.filter((t) => t.done && t.completedOn === today)
  return (
    <Modal title="Shutdown ritual" onClose={onClose}>
      <p className="muted flex items-center gap-2"><MoonStar size={16} strokeWidth={1.75} className="text-cobalt" />
        <span><span className="num font-semibold text-ink dark:text-white">{done.length}</span> tasks completed today. Close the day in one line.</span></p>
      <textarea className="field mt-4 min-h-[110px] w-full resize-y leading-relaxed" value={text} onChange={(e) => setText(e.target.value)}
        placeholder="What went well? What moves to tomorrow?" aria-label="Daily reflection" autoFocus />
      <button className="btn-primary mt-4 w-full" onClick={() => {
        update((w) => ({ reflections: { ...w.reflections, [today]: text } }))
        setToast('Day closed. See you tomorrow.'); onClose()
      }}>Save &amp; shut down</button>
    </Modal>
  )
}

const download = (name, content, type) => {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a'); a.href = url; a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`

function ReviewView({ ws, setWs, update, today, setToast, currency, settings }) {
  const fileRef = useRef(null)
  const [confirm, setConfirm] = useState(null)
  const [clientFilter, setClientFilter] = useState('')
  const days = lastDays(7)
  const maxFocus = Math.max(60, ...days.map((d) => ws.focusLog[dayKey(d)] || 0))
  const billable = ws.tasks.filter((t) => t.billable && t.rate > 0 && (!clientFilter || t.client === clientFilter))
  const clients = [...new Set(ws.tasks.map((t) => t.client).filter(Boolean))]
  const totalHours = billable.reduce((a, t) => a + t.duration, 0) / 60
  const totalAmount = billable.reduce((a, t) => a + t.duration / 60 * t.rate, 0)
  const doneToday = ws.tasks.filter((t) => t.done && t.completedOn === today).length
  const onFile = async (e) => {
    const file = e.target.files[0]; e.target.value = ''
    if (!file) return
    try {
      const data = sanitize(JSON.parse(await file.text()))
      if (!data) { setToast('That file is not a KlarFlow backup.'); return }
      setConfirm({ type: 'import', data })
    } catch { setToast('Could not read that file.') }
  }
  const setSetting = (patchObj) => update((w) => ({ settings: { ...w.settings, ...patchObj } }))
  return (
    <div className="space-y-6">
      <div><h2 className="text-2xl font-bold">Review &amp; timesheets</h2>
        <p className="muted mt-1"><span className="num font-semibold text-ink dark:text-white">{doneToday}</span> done today · <span className="num font-semibold text-ink dark:text-white">{ws.focusLog[today] || 0}m</span> focused today. All figures stay on this device.</p></div>

      <section className="card">
        <h2 className="h2">Focus, last 7 days</h2>
        <div className="mt-5 flex h-36 items-end gap-2 sm:gap-3" role="img" aria-label="Bar chart of focus minutes per day">
          {days.map((d) => {
            const mins = ws.focusLog[dayKey(d)] || 0
            return (
              <div key={dayKey(d)} className="flex flex-1 flex-col items-center gap-2">
                <span className="num text-xs text-ink2 dark:text-slate-400">{mins ? fmtMin(mins) : ''}</span>
                <div className="w-full max-w-12 rounded-t-lg bg-cobalt/85" style={{ height: `${Math.max(4, mins / maxFocus * 96)}px` }} />
                <span className="text-xs font-medium text-ink2 dark:text-slate-400">{d.toLocaleDateString('en-GB', { weekday: 'short' })}</span>
              </div>
            )
          })}
        </div>
      </section>

      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="h2 flex items-center gap-2"><Wallet size={17} strokeWidth={1.75} className="text-emerald2" />Client timesheet</h2>
          <button className="btn-primary" onClick={() => window.print()}><Printer size={16} strokeWidth={1.75} />Export Client Timesheet PDF</button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm font-medium">Your name
            <input className="field mt-1 w-full" value={settings.freelancer} onChange={(e) => setSetting({ freelancer: e.target.value })} /></label>
          <label className="text-sm font-medium">Client
            <select className="field mt-1 w-full" value={clientFilter} onChange={(e) => setClientFilter(e.target.value)}>
              <option value="">All clients</option>{clients.map((c) => <option key={c} value={c}>{c}</option>)}
            </select></label>
          <label className="text-sm font-medium">Currency
            <select className="field mt-1 w-full" value={currency} onChange={(e) => setSetting({ currency: e.target.value })}>
              {Object.entries(CURRENCIES).map(([code, sym]) => <option key={code} value={code}>{sym} {code}</option>)}
            </select></label>
          <label className="text-sm font-medium">Default rate / hour
            <input className="field num mt-1 w-full" type="number" min="0" value={settings.defaultRate}
              onChange={(e) => setSetting({ defaultRate: Number(e.target.value) || 0 })} /></label>
        </div>
        {billable.length === 0
          ? <EmptyState text="No billable tasks yet. Add a client and hourly rate when capturing a task." />
          : <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead><tr className="border-b border-hairline text-ink2 dark:border-white/10 dark:text-slate-400">
                  <th className="py-2 pr-3 font-medium">Task</th><th className="py-2 pr-3 font-medium">Client</th>
                  <th className="num py-2 pr-3 text-right font-medium">Hours</th><th className="num py-2 pr-3 text-right font-medium">Rate</th>
                  <th className="num py-2 text-right font-medium">Amount</th></tr></thead>
                <tbody>
                  {billable.map((t) => (
                    <tr key={t.id} className="border-b border-hairline/60 dark:border-white/5">
                      <td className="py-2.5 pr-3 font-medium">{t.title}{t.done && <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald2/10 dark:text-emerald-300">Done</span>}</td>
                      <td className="py-2.5 pr-3">{t.client || '—'}</td>
                      <td className="num py-2.5 pr-3 text-right">{(t.duration / 60).toFixed(2)}</td>
                      <td className="num py-2.5 pr-3 text-right">{money(t.rate, currency)}</td>
                      <td className="num py-2.5 text-right font-semibold">{money(t.duration / 60 * t.rate, currency)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot><tr className="font-semibold">
                  <td className="py-3 pr-3" colSpan="2">Total</td>
                  <td className="num py-3 pr-3 text-right">{totalHours.toFixed(2)}</td><td />
                  <td className="num py-3 text-right text-emerald2">{money(totalAmount, currency)}</td></tr></tfoot>
              </table>
            </div>}
        <p className="muted mt-3">Print opens a clean timesheet — choose “Save as PDF” in the print dialog. Nothing is uploaded.</p>
      </section>

      <section className="card">
        <h2 className="h2">Your data, your device</h2>
        <p className="muted mt-1">Back up regularly: clearing your browser data also removes your workspace.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={() => download(`klarflow-backup-${today}.json`, JSON.stringify(ws, null, 2), 'application/json')}><Download size={16} strokeWidth={1.75} />Export JSON backup</button>
          <button className="btn-ghost" onClick={() => fileRef.current.click()}><Upload size={16} strokeWidth={1.75} />Import JSON backup</button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onFile} />
          <button className="btn-ghost" onClick={() => download(`klarflow-tasks-${today}.csv`,
            ['title,duration_min,project,client,rate,billable,done,completed_on',
              ...ws.tasks.map((t) => [t.title, t.duration, t.project, t.client, t.rate, t.billable, t.done, t.completedOn || ''].map(csvCell).join(','))].join('\n'),
            'text/csv;charset=utf-8')}><FileSpreadsheet size={16} strokeWidth={1.75} />Export Tasks CSV</button>
          <button className="btn-ghost !text-red-600" onClick={() => setConfirm({ type: 'clear' })}><Trash2 size={16} strokeWidth={1.75} />Clear All Data</button>
        </div>
        <label className="mt-5 flex flex-wrap items-center gap-3 text-sm font-medium">Daily capacity
          <input type="range" min="120" max="720" step="30" value={ws.capacity} className="w-44 accent-blue-600"
            onChange={(e) => update(() => ({ capacity: Number(e.target.value) }))} aria-label="Daily capacity" />
          <span className="num">{fmtMin(ws.capacity)}</span></label>
      </section>

      <div id="print-sheet" aria-hidden="true">
        <h1 style={{ fontSize: 26, marginBottom: 4 }}>Timesheet</h1>
        <p>{settings.freelancer}{clientFilter ? ` — for ${clientFilter}` : ''}</p>
        <p>Date: {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 24, fontSize: 14 }}>
          <thead><tr>{['Task', 'Client', 'Hours', 'Rate', 'Amount'].map((h) => <th key={h} style={{ textAlign: 'left', borderBottom: '2px solid #111318', padding: '8px 6px' }}>{h}</th>)}</tr></thead>
          <tbody>
            {billable.map((t) => (
              <tr key={t.id}>
                <td style={{ borderBottom: '1px solid #E6E8EC', padding: '8px 6px' }}>{t.title}</td>
                <td style={{ borderBottom: '1px solid #E6E8EC', padding: '8px 6px' }}>{t.client || '—'}</td>
                <td style={{ borderBottom: '1px solid #E6E8EC', padding: '8px 6px' }}>{(t.duration / 60).toFixed(2)}</td>
                <td style={{ borderBottom: '1px solid #E6E8EC', padding: '8px 6px' }}>{money(t.rate, currency)}</td>
                <td style={{ borderBottom: '1px solid #E6E8EC', padding: '8px 6px' }}>{money(t.duration / 60 * t.rate, currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p style={{ marginTop: 20, fontSize: 16 }}><strong>Total: {totalHours.toFixed(2)} hours — {money(totalAmount, currency)}</strong></p>
        <p style={{ marginTop: 32, color: '#5F6672', fontSize: 12 }}>Generated locally with KlarFlow. No data was uploaded.</p>
      </div>

      {confirm && (
        <Modal title={confirm.type === 'clear' ? 'Clear all data?' : 'Replace workspace?'} onClose={() => setConfirm(null)}>
          <p className="muted">{confirm.type === 'clear'
            ? 'This removes every task, note, reflection and focus record from this browser. It cannot be undone.'
            : `The backup has ${confirm.data.tasks.length} tasks. It will replace everything currently in this browser.`}</p>
          <div className="mt-5 flex gap-2">
            <button className="btn-ghost flex-1" onClick={() => setConfirm(null)}>Cancel</button>
            <button className={`flex-1 ${confirm.type === 'clear' ? 'btn bg-red-600 text-white hover:bg-red-700' : 'btn-primary'}`}
              onClick={() => { setWs(confirm.type === 'clear' ? emptyWorkspace() : confirm.data); setConfirm(null); setToast(confirm.type === 'clear' ? 'All data cleared.' : 'Backup imported.') }}>
              {confirm.type === 'clear' ? 'Delete everything' : 'Replace'}</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
