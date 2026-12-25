import { useEffect, useRef } from 'react'
import { Check, Play, Trash2, X } from 'lucide-react'
import { fmtMin } from './lib/store.js'

const TAG = {
  'Deep Work': 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  Client: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  Admin: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  Personal: 'bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300',
}
export const Tag = ({ p }) => <span className={`rounded-md px-1.5 py-0.5 text-xs font-medium ${TAG[p]}`}>{p}</span>

export function CheckBox({ task, onToggle }) {
  return (
    <button onClick={() => onToggle(task.id)} aria-pressed={task.done}
      aria-label={`${task.done ? 'Reopen' : 'Complete'} ${task.title}`}
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition ${task.done ? 'border-emerald2 bg-emerald2 text-white' : 'border-slate-300 hover:border-emerald2 dark:border-slate-600'}`}>
      {task.done && <Check size={13} strokeWidth={3.5} />}
    </button>
  )
}

export function TaskRow({ task, actions, children }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
      <CheckBox task={task} onToggle={actions.toggle} />
      <div className="min-w-0 flex-1 basis-40">
        <p className={`break-words text-sm font-medium ${task.done ? 'text-slate-400 line-through' : ''}`}>{task.title}</p>
        <div className="mt-1 flex items-center gap-2"><Tag p={task.project} /><span className="text-xs text-slate-500">{fmtMin(task.duration)}</span></div>
      </div>
      <div className="ml-auto flex items-center gap-1">
        {children}
        {!task.done && <button className="btn-ghost !px-2 !py-1.5" onClick={() => actions.focus(task.id)}><Play size={14} /> <span className="hidden sm:inline">Start Focus</span><span className="sr-only sm:hidden">Start Focus</span></button>}
        <button className="icon-btn" onClick={() => actions.remove(task.id)} aria-label={`Delete ${task.title}`}><Trash2 size={16} /></button>
      </div>
    </li>
  )
}

export function Modal({ title, onClose, children }) {
  const ref = useRef(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const prev = document.activeElement
    ref.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') close.current()
      if (e.key !== 'Tab') return
      const f = ref.current.querySelectorAll('button:not([disabled]), input, a[href], textarea, select')
      if (!f.length) return
      const first = f[0], last = f[f.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); prev?.focus?.() }
  }, [])
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-3 sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="card max-h-[90vh] w-full max-w-md overflow-y-auto shadow-xl outline-none">
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
          <button className="icon-btn -mr-2 -mt-1" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}
