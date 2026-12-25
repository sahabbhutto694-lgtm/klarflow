import { useCallback, useEffect, useState } from 'react'
import { chime, getCtx } from './audio.js'
import { dayKey, safeGet, safeSet } from './store.js'

export const PRESETS = [
  { id: 'f25', label: '25m Focus', min: 25, focus: true },
  { id: 'd50', label: '50m Deep Work', min: 50, focus: true },
  { id: 'b5', label: '5m Break', min: 5, focus: false },
  { id: 'b15', label: '15m Break', min: 15, focus: false },
]
const TKEY = 'klarflow.timer'
const fresh = (preset, taskId = '') => ({ preset, taskId, left: PRESETS.find((p) => p.id === preset).min * 60, endAt: null, finished: false })

function restore() {
  const s = safeGet(TKEY)
  if (!s || !PRESETS.some((p) => p.id === s.preset) || !Number.isFinite(s.left)) return fresh('f25')
  return s
}

export function useTimer(update) {
  const [s, setS] = useState(restore)
  const [now, setNow] = useState(Date.now())
  const preset = PRESETS.find((p) => p.id === s.preset)
  const total = preset.min * 60
  const running = s.endAt !== null
  const left = running ? Math.max(0, Math.ceil((s.endAt - now) / 1000)) : s.left

  useEffect(() => { safeSet(TKEY, s) }, [s])
  useEffect(() => {
    if (!running) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [running])

  const log = useCallback((minutes, when) => {
    if (minutes < 1) return
    const k = dayKey(new Date(when))
    update((w) => ({ focusLog: { ...w.focusLog, [k]: (w.focusLog[k] || 0) + minutes } }))
  }, [update])

  useEffect(() => {
    if (!running || left > 0) return
    // Re-check storage so two open tabs do not log the same session twice.
    const stored = safeGet(TKEY)
    if (preset.focus && !(stored && stored.endAt === null && stored.finished)) log(preset.min, s.endAt)
    const next = { ...s, left: total, endAt: null, finished: true }
    safeSet(TKEY, next)
    setS(next)
    chime()
  }, [running, left, preset, total, s, log])

  return {
    ...s, preset, total, left, running,
    select: (id) => setS(fresh(id, s.taskId)),
    setTask: (taskId) => setS((x) => ({ ...x, taskId })),
    start: () => { getCtx(); const t = Date.now(); setNow(t); setS({ ...s, endAt: t + left * 1000, finished: false }) },
    pause: () => setS({ ...s, left, endAt: null }),
    reset: () => setS(fresh(s.preset, s.taskId)),
    /** Ends the session early (Mark Done) and keeps the whole minutes already worked. */
    finishEarly: () => { if (preset.focus) log(Math.floor((total - left) / 60), Date.now()); setS(fresh(s.preset)) },
  }
}
