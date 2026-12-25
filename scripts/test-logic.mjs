import assert from 'node:assert'
import { autoSchedule, extractActions, parseBrainDump, schedulePreview } from '../src/lib/store.js'

// Brain-Dump preview: tasks + buffers + lunch strictly chronological
const items = parseBrainDump('Client call 30m @Acme\nDesign homepage hero 90m @Acme\nReply to invoices 20m\nWrite proposal 2h @StudioNord')
const preview = schedulePreview(autoSchedule(items, 540, 420))
const times = preview.map((p) => p.startMin)
assert.deepEqual(times, [...times].sort((a, b) => a - b), 'preview not chronological')
assert.equal(preview[1].label, 'Buffer') // 09:30 buffer right after first task
assert.ok(preview.some((p) => p.label === 'Lunch break'), 'lunch present')
console.log('preview order:', preview.map((p) => `${String(Math.floor(p.startMin / 60)).padStart(2, '0')}:${String(p.startMin % 60).padStart(2, '0')} ${p.title || p.label}`).join(' | '))

// Meeting Notes extractor: discussion ignored, real actions kept
const notes = `Client kickoff — Acme GmbH, Tuesday
We agreed the new homepage should feel calm and fast.
We discussed sending the proposal next week and reviewing the budget.
The team noted the design should be shared with everyone.
Anna will share brand assets this week.
TODO: Send revised proposal to Anna by Friday
Action: Prepare homepage wireframe (90m) @Acme
- [ ] Review invoice template and payment terms
Follow up with Jonas about hosting access
Call the accountant about Q1 VAT deadline
Maybe explore a darker footer later`
const found = extractActions(notes).map((a) => a.title)
console.log('extracted:', found)
assert.equal(found.length, 6, `expected 6 actions, got ${found.length}`)
assert.ok(!found.some((t) => /agreed|discussed|noted|explore/i.test(t)), 'discussion leaked into actions')
console.log('ALL TESTS PASS')
