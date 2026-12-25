import { useCallback, useEffect, useMemo, useState } from 'react'
import { BarChart3, CalendarClock, FolderOpen, Moon, ShieldCheck, Sparkles, Sun, Target, Timer } from 'lucide-react'
import { activeTop3, dayKey, isToday, uid, useWorkspace } from './lib/store.js'
import { useTimer } from './lib/timer.js'
import * as audio from './lib/audio.js'
import { HOME, PAGES } from './lib/seo.js'
import { Modal } from './components.jsx'
import Today from './views/Today.jsx'
import Timeline from './views/Timeline.jsx'
import Focus, { mmss } from './views/Focus.jsx'
import Projects from './views/Projects.jsx'
import Review from './views/Review.jsx'

const VIEWS = [['today', 'Today', Target], ['timeline', 'Timeline', CalendarClock], ['focus', 'Focus', Timer], ['projects', 'Inbox', FolderOpen], ['review', 'Review', BarChart3]]

function useRoute() {
  const clean = () => window.location.pathname.replace(/^\/klarflow/, '').replace(/(\.html|\/)$/, '') || '/'
  const [path, setPath] = useState(clean)
  useEffect(() => {
    const on = () => setPath(clean())
    window.addEventListener('popstate', on)
    return () => window.removeEventListener('popstate', on)
  }, [])
  const go = (e, to) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return
    e.preventDefault(); history.pushState({}, '', '/klarflow' + (to === '/' ? '/' : to)); setPath(to); window.scrollTo(0, 0)
  }
  return [path, go]
}

export default function App() {
  const { ws, setWs, update, saveError } = useWorkspace()
  const timer = useTimer(update)
  const [path, go] = useRoute()
  const [view, setView] = useState('today')
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState('')
  const [today, setToday] = useState(dayKey())
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const [soundType, setSoundType] = useState('silence')
  const [volume, setVol] = useState(0.4)
  const [reflection, setReflection] = useState('')
  const page = PAGES.find((p) => p.path === path)

  useEffect(() => { const id = setInterval(() => setToday(dayKey()), 20000); return () => clearInterval(id) }, [])
  useEffect(() => { document.title = (page || HOME).title }, [page])
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(''), 4000); return () => clearTimeout(id) }, [toast])

  const toggleTheme = () => {
    const next = !dark
    setDark(next)
    document.documentElement.classList.toggle('dark', next)
    try { localStorage.setItem('klarflow.theme', next ? 'dark' : 'light') } catch { /* ignore */ }
  }

  const patch = useCallback((id, fn) => update((w) => ({ tasks: w.tasks.map((t) => (t.id === id ? { ...t, ...fn(t, w) } : t)) })), [update])
  const actions = useMemo(() => ({
    add: ({ title, duration, project, bucket }) => {
      const full = bucket === 'top3' && activeTop3(ws.tasks).length >= 3
      if (full) setToast('Top 3 is full, so this went to Today.')
      update((w) => ({ tasks: [...w.tasks, { id: uid(), title, duration, project, bucket: full ? 'today' : bucket, done: false, completedOn: null, hour: null, blockedOn: null, createdAt: Date.now() }] }))
    },
    toggle: (id) => patch(id, (t, w) => {
      if (!t.done) return { done: true, completedOn: dayKey() }
      const bucket = t.bucket === 'top3' && activeTop3(w.tasks).length >= 3 ? 'today' : t.bucket
      return { done: false, completedOn: null, bucket }
    }),
    remove: (id) => update((w) => ({ tasks: w.tasks.filter((t) => t.id !== id) })),
    move: (id, bucket) => patch(id, (t, w) => {
      if (bucket === 'top3' && activeTop3(w.tasks).length >= 3) return {}
      return bucket === 'inbox' ? { bucket, hour: null, blockedOn: null } : { bucket }
    }),
    block: (id, hour) => patch(id, () => ({ hour, blockedOn: hour === null ? null : dayKey() })),
    focus: (id) => {
      if (timer.running && timer.taskId !== id) setToast('Timer keeps running; it is now linked to this task.')
      timer.setTask(id); setView('focus'); window.scrollTo(0, 0)
    },
  }), [ws.tasks, update, patch, timer])

  const sound = {
    type: soundType, volume,
    choose: (t) => { setSoundType(t); audio.playSound(t, volume) },
    setVolume: (v) => { setVol(v); audio.setVolume(v) },
  }

  const todays = ws.tasks.filter((t) => isToday(t, today))
  const doneCount = ws.tasks.filter((t) => t.done && t.completedOn === today).length
  const unfinished = todays.filter((t) => !t.done)
  const shutdown = () => {
    const ids = new Set(unfinished.map((t) => t.id))
    update((w) => ({
      tasks: w.tasks.map((t) => (ids.has(t.id) ? { ...t, bucket: 'inbox', hour: null, blockedOn: null } : t)),
      reflections: reflection.trim() ? { ...w.reflections, [today]: reflection.trim() } : w.reflections,
    }))
    setModal(null); setReflection(''); setToast('Day closed. Rest well.')
  }

  const props = { ws, today, actions, update }
  const nav = (mobile) => VIEWS.map(([id, label, Icon]) => (
    <button key={id} onClick={() => setView(id)} aria-current={view === id ? 'page' : undefined}
      className={mobile
        ? `flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${view === id ? 'text-cobalt dark:text-blue-400' : 'text-slate-500'}`
        : `btn ${view === id ? 'bg-slate-200/70 dark:bg-slate-800' : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900'}`}>
      <Icon size={mobile ? 20 : 16} /> {label}
    </button>
  ))

  return (
    <div className="min-h-screen pb-24 md:pb-8">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-slate-50/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 sm:px-4">
          <a href="/klarflow/" onClick={(e) => go(e, '/')} className="mr-1 flex items-center gap-2 font-semibold tracking-tight"><img src="/klarflow/icon.svg" alt="" className="h-7 w-7" /><span className="hidden min-[420px]:inline">KlarFlow</span></a>
          <button onClick={() => setModal('privacy')} className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"><ShieldCheck size={13} /> 100% Local</button>
          <div className="ml-auto flex items-center gap-1.5">
            {timer.running && view !== 'focus' && <button className="btn-ghost tabular-nums" onClick={() => setView('focus')}><Timer size={14} /> {mmss(timer.left)}</button>}
            <button className="icon-btn" onClick={toggleTheme} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
            <button className="btn-primary whitespace-nowrap" onClick={() => setModal('pro')}><Sparkles size={14} /> Pro €24</button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3 py-4 sm:px-4">
        {page && <div className="mb-3"><h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{page.title}</h1><p className="muted mt-1">{page.description}</p></div>}
        {saveError && <p role="alert" className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">Your browser is not allowing storage (private mode or full storage). Changes will be lost when you close this tab.</p>}
        <nav className="mb-4 hidden gap-1 md:flex" aria-label="Views">{nav(false)}</nav>
        {view === 'today' && <Today {...props} openShutdown={() => { setReflection(ws.reflections[today] || ''); setModal('shutdown') }} />}
        {view === 'timeline' && <Timeline {...props} />}
        {view === 'focus' && <Focus {...props} timer={timer} sound={sound} />}
        {view === 'projects' && <Projects {...props} />}
        {view === 'review' && <Review {...props} setWs={setWs} dark={dark} notify={setToast} resetTimer={() => { timer.reset(); timer.setTask('') }} />}

        {page && (
          <section className="mx-auto mt-12 max-w-3xl">
            <h2 className="text-lg font-semibold">Frequently asked questions</h2>
            {page.faq.map(([q, a]) => <div key={q} className="mt-4"><h3 className="text-sm font-semibold">{q}</h3><p className="muted mt-1">{a}</p></div>)}
          </section>
        )}
        <footer className="mt-12 border-t border-slate-200 pt-4 text-xs text-slate-500 dark:border-slate-800">
          <ul className="flex flex-wrap gap-x-4 gap-y-2">
            {PAGES.map((p) => <li key={p.path}><a className="hover:text-cobalt" href={`/klarflow${p.path}`} onClick={(e) => go(e, p.path)}>{p.title.split(' — ')[0]}</a></li>)}
          </ul>
        </footer>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden dark:border-slate-800 dark:bg-slate-900" aria-label="Views">{nav(true)}</nav>
      {toast && <p role="status" className="fixed bottom-20 left-1/2 z-50 w-max max-w-[92vw] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2 text-sm text-white shadow-lg md:bottom-6 dark:bg-white dark:text-slate-900">{toast}</p>}

      {modal === 'shutdown' && (
        <Modal title="End-of-Day Shutdown" onClose={() => setModal(null)}>
          <p className="text-sm">You completed <strong>{doneCount}</strong> {doneCount === 1 ? 'task' : 'tasks'} today.</p>
          <label className="muted mt-3 block">One-line reflection (optional)
            <input className="field mt-1 w-full" maxLength={200} value={reflection} onChange={(e) => setReflection(e.target.value)} />
          </label>
          <button className="btn-primary mt-4 w-full" onClick={shutdown}>{unfinished.length ? `Move ${unfinished.length} unfinished to Inbox & close day` : 'Close day'}</button>
        </Modal>
      )}
      {modal === 'privacy' && (
        <Modal title="GDPR & Privacy Guarantee" onClose={() => setModal(null)}>
          <ul className="list-disc space-y-2 pl-5 text-sm">
            <li>Tasks, notes and focus history are stored only in this browser.</li>
            <li>No account, no analytics, no tracking cookies, no third-party fonts.</li>
            <li>Your workspace is never uploaded. You can export or delete it at any time under Review.</li>
            <li>Loading the site still sends a normal web request to the hosting provider, which may log your IP address.</li>
            <li>Local data is not encrypted by the app. Anyone with access to this browser profile can read it.</li>
          </ul>
        </Modal>
      )}
      {modal === 'pro' && (
        <Modal title="KlarFlow Pro — €24 One-Time, No Subscription" onClose={() => setModal(null)}>
          <p className="muted">Planned features, not available yet:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm"><li>Encrypted Multi-Device Sync</li><li>Unlimited Custom Projects</li><li>PDF Weekly Reports</li></ul>
          {/* PADDLE: load Paddle.js, call Paddle.Checkout.open({ items: [{ priceId, quantity: 1 }] }) here. See README. */}
          <button id="paddle-checkout" className="btn-primary mt-4 w-full" disabled>Checkout coming soon</button>
          <p className="mt-2 text-center text-xs text-slate-500">Nothing is charged today.</p>
        </Modal>
      )}
    </div>
  )
}
