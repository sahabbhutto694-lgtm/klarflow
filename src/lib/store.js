import { useCallback, useEffect, useState } from 'react'

export const KEY = 'klarflow.v1'
export const PROJECTS = ['Deep Work', 'Client', 'Admin', 'Personal']
export const PROJECT_COLORS = { 'Deep Work': '#2563EB', Client: '#059669', Admin: '#D97706', Personal: '#7C3AED' }
export const DURATIONS = [15, 30, 45, 60, 90, 120]
export const CURRENCIES = { EUR: '€', GBP: '£', USD: '$' }
export const safeGet = (k) => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }
export const safeSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false } }
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const lastDays = (n) => Array.from({ length: n }, (_, i) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (n - 1 - i)); return d })
export const clock = (mins) => `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(Math.round(mins) % 60).padStart(2, '0')}`
export const fmtMin = (m) => (m < 60 ? `${Math.round(m)}m` : `${Math.floor(m / 60)}h${m % 60 ? ` ${Math.round(m % 60)}m` : ''}`)
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
export const money = (amount, currency = 'EUR') => {
  try { return new Intl.NumberFormat('de-DE', { style: 'currency', currency }).format(amount) }
  catch { return `${CURRENCIES[currency] || '€'}${amount.toFixed(2)}` }
}
export const emptyWorkspace = () => ({
  version: 1, tasks: [], notes: '', meetingNotes: '', capacity: 420, focusLog: {}, reflections: {},
  settings: { billableMode: true, currency: 'EUR', freelancer: 'Your Name', defaultRate: 85, startTime: '09:00' },
})
const SAMPLE_NOTES = `Client kickoff — Acme GmbH, Tuesday
We agreed the new homepage should feel calm and fast. Anna will share brand assets this week.
TODO: Send revised proposal to Anna by Friday
Action: Prepare homepage wireframe (90m) @Acme
- [ ] Review invoice template and payment terms
Follow up with Jonas about hosting access
Call the accountant about Q1 VAT deadline
Maybe explore a darker footer later`
function seed() {
  const today = dayKey()
  const t = (title, duration, project, bucket, startMin, client = '', rate = 0) => ({
    id: uid(), title, duration, project, bucket, done: false, completedOn: null,
    startMin, blockedOn: startMin === null ? null : today, client, rate, billable: !!client, createdAt: Date.now(),
  })
  return { ...emptyWorkspace(), meetingNotes: SAMPLE_NOTES, tasks: [
    t('Design homepage hero for Acme', 90, 'Client', 'top3', 540, 'Acme GmbH', 85),
    t('Client call with Anna — project kickoff', 30, 'Client', 'top3', 645, 'Acme GmbH', 85),
    t('Write proposal for Studio Nord', 60, 'Deep Work', 'top3', 780, 'Studio Nord', 95),
    t('Reply to invoices and expenses', 20, 'Admin', 'today', 855),
    t('30-minute walk without phone', 30, 'Personal', 'today', 1020),
    t('Collect ideas for next portfolio update', 15, 'Admin', 'inbox', null),
  ] }
}
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})
const isDay = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
const num = (v, min, max, fallback) => (Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback)
export function sanitize(raw) {
  if (!raw || raw.version !== 1 || !Array.isArray(raw.tasks)) return null
  const seen = new Set()
  const tasks = raw.tasks.filter((t) => t && typeof t.title === 'string' && t.title.trim()).map((t) => {
    const id = typeof t.id === 'string' && !seen.has(t.id) ? t.id : uid(); seen.add(id)
    const startMin = Number.isFinite(t.startMin) ? num(t.startMin, 0, 1439, null) : (Number.isFinite(t.hour) ? t.hour * 60 : null)
    return {
      id, title: t.title.slice(0, 200), duration: num(t.duration, 5, 480, 30),
      project: PROJECTS.includes(t.project) ? t.project : 'Admin',
      bucket: ['top3', 'today', 'inbox'].includes(t.bucket) ? t.bucket : 'inbox',
      done: !!t.done, completedOn: isDay(t.completedOn) ? t.completedOn : null,
      startMin, blockedOn: isDay(t.blockedOn) ? t.blockedOn : null,
      client: typeof t.client === 'string' ? t.client.slice(0, 80) : '',
      rate: num(t.rate, 0, 100000, 0), billable: !!t.billable, createdAt: Number(t.createdAt) || Date.now(),
    }
  })
  const s = obj(raw.settings)
  return {
    version: 1, tasks,
    notes: typeof raw.notes === 'string' ? raw.notes : '',
    meetingNotes: typeof raw.meetingNotes === 'string' ? raw.meetingNotes : '',
    capacity: num(raw.capacity, 60, 960, 420),
    focusLog: Object.fromEntries(Object.entries(obj(raw.focusLog)).filter(([k, v]) => isDay(k) && Number.isFinite(v) && v >= 0)),
    reflections: Object.fromEntries(Object.entries(obj(raw.reflections)).filter(([k, v]) => isDay(k) && typeof v === 'string')),
    settings: {
      billableMode: s.billableMode !== false,
      currency: CURRENCIES[s.currency] ? s.currency : 'EUR',
      freelancer: typeof s.freelancer === 'string' && s.freelancer.trim() ? s.freelancer.slice(0, 80) : 'Your Name',
      defaultRate: num(s.defaultRate, 0, 100000, 85),
      startTime: /^\d{2}:\d{2}$/.test(s.startTime || '') ? s.startTime : '09:00',
    },
  }
}
function load() {
  let text = null
  try { text = localStorage.getItem(KEY) } catch { return seed() }
  if (text === null) return seed()
  try { const ws = sanitize(JSON.parse(text)); if (ws) return ws } catch { /* keep copy */ }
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
  useEffect(() => {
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
export const activeTop3 = (tasks) => tasks.filter((t) => t.bucket === 'top3' && !t.done)
export function parseLine(raw) {
  let line = String(raw || '').trim().replace(/^[-*•]\s*(\[[ x]\]\s*)?/i, '')
  if (!line) return null
  let client = '', project = ''
  line = line.replace(/@([\p{L}\p{N}_-]+)/u, (_, c) => { client = c; return '' })
  line = line.replace(/#([\p{L}\p{N}_-]+)/u, (_, p) => { project = p; return '' })
  let duration = 30
  const dur = line.match(/(\d+(?:[.,]\d+)?)\s*(h|hr|hrs|hour|hours|min|mins|m)\b/i)
  if (dur) {
    const v = parseFloat(dur[1].replace(',', '.'))
    duration = /^h/i.test(dur[2]) ? Math.round(v * 60) : Math.round(v)
    line = line.replace(dur[0], '')
  }
  const title = line.replace(/\s{2,}/g, ' ').replace(/[\s\-–—:()]+$/, '').trim()
  if (!title) return null
  const proj = PROJECTS.find((p) => p.toLowerCase() === project.toLowerCase()) || (client ? 'Client' : 'Deep Work')
  return { title: title[0].toUpperCase() + title.slice(1), duration: Math.min(480, Math.max(5, duration)), client, project: proj }
}
export const parseBrainDump = (text) => String(text || '').split('\n').map(parseLine).filter(Boolean)
export function autoSchedule(items, startMin, capacity) {
  const placed = [], breaks = []
  let cursor = startMin, lunchDone = startMin >= 780
  const total = items.reduce((a, i) => a + i.duration, 0)
  items.forEach((item, idx) => {
    if (!lunchDone && cursor + item.duration > 780 && cursor < 825) {
      const lunchStart = cursor >= 750 ? cursor : 780
      if (lunchStart > cursor) breaks.push({ startMin: cursor, duration: lunchStart - cursor, label: 'Buffer' })
      breaks.push({ startMin: lunchStart, duration: 45, label: 'Lunch break' })
      cursor = lunchStart + 45; lunchDone = true
    }
    placed.push({ ...item, startMin: cursor })
    cursor += item.duration
    if (idx < items.length - 1) {
      const buf = item.duration >= 60 ? 15 : 10
      breaks.push({ startMin: cursor, duration: buf, label: 'Buffer' })
      cursor += buf
    }
  })
  return { placed, breaks, total, endMin: cursor, overload: total > capacity }
}
export const schedulePreview = (plan) => [
  ...plan.placed.map((p) => ({ ...p, kind: 'task' })),
  ...plan.breaks.map((b) => ({ ...b, kind: 'break' })),
].sort((a, b) => a.startMin - b.startMin)
const VERB = '(?:send|follow up|review|prepare|call|email|fix|book|write|draft|check|update|schedule|pay|invoice|deliver|finish|create|design|test|ship|ask|confirm|order|upload|share)'
const ACTION_VERBS = new RegExp(`\\b${VERB}\\b`, 'i')
const IMPERATIVE = new RegExp(`^(?:please\\s+)?${VERB}\\b`, 'i')
// Clear assignee: "Anna will share…", "Jonas to review…", "@Anna send…", "Assigned to Anna: …"
const ASSIGNEE = new RegExp(`^(?:@?[A-Z][\\p{L}'-]+(?:\\s+[A-Z][\\p{L}'-]+)?\\s+(?:will|to|needs to|should|must)\\s+(?:\\w+\\s+){0,2}?${VERB}\\b|@[\\p{L}\\p{N}_-]+\\s+(?:please\\s+)?${VERB}\\b|(?:assigned to|owner)\\s*:\\s*\\S+.*\\b${VERB}\\b)`, 'iu')
const DISCUSSION = /^(we|the team|everyone|it was|there was)\b[^.]*\b(agreed|discussed|decided|noted|talked|mentioned|felt|thought)\b/i
const DATE_HINT = /\b(by|before|until|on)\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|next week|\d{1,2}[./-]\d{1,2}([./-]\d{2,4})?)\b/i
export function extractActions(text) {
  const out = []
  for (const raw of String(text || '').split('\n')) {
    const line = raw.trim()
    if (!line) continue
    const explicit = /^(todo|action|next step|aufgabe)\s*:/i.test(line) || /^[-*]\s*\[ \]/.test(line)
    const cleaned = line.replace(/^(todo|action|next step|aufgabe)\s*:\s*/i, '').replace(/^[-*]\s*\[ \]\s*/, '')
    // General discussion/summary sentences are ignored unless they carry an
    // explicit marker, start as a direct instruction, or name a clear
    // assignee together with an action verb / deadline.
    const actionable = explicit
      || (!DISCUSSION.test(line) && (IMPERATIVE.test(line) || ASSIGNEE.test(line)
        || (DATE_HINT.test(line) && ACTION_VERBS.test(line) && ASSIGNEE.test(line))))
    if (actionable) {
      const parsed = parseLine(cleaned)
      if (parsed && parsed.title.length > 3) out.push({ ...parsed, due: (line.match(DATE_HINT) || [])[0] || '' })
    }
  }
  const seen = new Set()
  return out.filter((a) => { const k = a.title.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true })
}
