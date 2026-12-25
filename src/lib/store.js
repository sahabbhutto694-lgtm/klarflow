import { useCallback, useEffect, useState } from 'react'

export const KEY = 'klarflow.v1'
export const PROJECTS = ['Deep Work', 'Client', 'Admin', 'Personal']
export const DURATIONS = [15, 30, 45, 60, 90]
export const HOURS = Array.from({ length: 15 }, (_, i) => i + 7) // 07..21

export const safeGet = (k) => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }
export const safeSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false } }

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const lastDays = (n) => Array.from({ length: n }, (_, i) => {
  const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (n - 1 - i)); return d
})
export const hh = (h) => `${String(h).padStart(2, '0')}:00`
export const clock = (mins) => `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`
export const fmtMin = (m) => (m < 60 ? `${m}m` : `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}`)
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

export const emptyWorkspace = () => ({ version: 1, tasks: [], notes: '', capacity: 360, focusLog: {}, reflections: {} })

function seed() {
  const today = dayKey()
  const t = (title, duration, project, bucket, hour = null) => ({
    id: uid(), title, duration, project, bucket, done: false, completedOn: null,
    hour, blockedOn: hour === null ? null : today, createdAt: Date.now(),
  })
  return { ...emptyWorkspace(), tasks: [
    t('Draft the Q1 project proposal', 90, 'Deep Work', 'top3', 9),
    t('Send revised quote to client', 30, 'Client', 'top3', 11),
    t('Reconcile invoices and expenses', 45, 'Admin', 'today'),
    t('30-minute walk without phone', 30, 'Personal', 'today'),
    t('Collect ideas for next team offsite', 15, 'Admin', 'inbox'),
  ] }
}

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})
const isDay = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)

/** Accepts stored or imported data and returns a well-formed workspace, or null. */
export function sanitize(raw) {
  if (!raw || raw.version !== 1 || !Array.isArray(raw.tasks)) return null
  const seen = new Set()
  const tasks = raw.tasks.filter((t) => t && typeof t.title === 'string' && t.title.trim()).map((t) => {
    const id = typeof t.id === 'string' && !seen.has(t.id) ? t.id : uid()
    seen.add(id)
    return {
      id,
      title: t.title.slice(0, 200),
      duration: DURATIONS.includes(t.duration) ? t.duration : 30,
      project: PROJECTS.includes(t.project) ? t.project : 'Admin',
      bucket: ['top3', 'today', 'inbox'].includes(t.bucket) ? t.bucket : 'inbox',
      done: !!t.done,
      completedOn: isDay(t.completedOn) ? t.completedOn : null,
      hour: HOURS.includes(t.hour) ? t.hour : null,
      blockedOn: isDay(t.blockedOn) ? t.blockedOn : null,
      createdAt: Number(t.createdAt) || Date.now(),
    }
  })
  const focusLog = Object.fromEntries(Object.entries(obj(raw.focusLog)).filter(([k, v]) => isDay(k) && Number.isFinite(v) && v >= 0))
  const reflections = Object.fromEntries(Object.entries(obj(raw.reflections)).filter(([k, v]) => isDay(k) && typeof v === 'string'))
  const capacity = Number.isFinite(raw.capacity) ? Math.min(960, Math.max(60, raw.capacity)) : 360
  return { version: 1, tasks, notes: typeof raw.notes === 'string' ? raw.notes : '', capacity, focusLog, reflections }
}

function load() {
  let text = null
  try { text = localStorage.getItem(KEY) } catch { return seed() }
  if (text === null) return seed()
  try { const ws = sanitize(JSON.parse(text)); if (ws) return ws } catch { /* fall through */ }
  // Never silently destroy unreadable data: keep a copy before starting fresh.
  try { localStorage.setItem(`${KEY}.corrupt`, text) } catch { /* ignore */ }
  return emptyWorkspace()
}

export function useWorkspace() {
  const [ws, setWs] = useState(load)
  const [saveError, setSaveError] = useState(false)
  useEffect(() => {
    const text = JSON.stringify(ws)
    try { if (localStorage.getItem(KEY) !== text) localStorage.setItem(KEY, text); setSaveError(false) }
    catch { setSaveError(true) }
  }, [ws])
  useEffect(() => { // keep several open tabs in sync
    const onStorage = (e) => {
      if (e.key !== KEY || !e.newValue) return
      try { const next = sanitize(JSON.parse(e.newValue)); if (next) setWs(next) } catch { /* ignore */ }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])
  const update = useCallback((fn) => setWs((w) => ({ ...w, ...fn(w) })), [])
  return { ws, setWs, update, saveError }
}

export const isToday = (t, today) => t.bucket !== 'inbox' && (!t.done || t.completedOn === today)
export const blockHour = (t, today) => (t.blockedOn === today ? t.hour : null)
export const activeTop3 = (tasks) => tasks.filter((t) => t.bucket === 'top3' && !t.done)
