import test from 'node:test'
import assert from 'node:assert/strict'
import { createSimulation, advance, startClass, saveRoster, stopClass } from '../src/simulation.js'
import { activityFeed, activeLoans, attendanceSeries } from '../src/overview.js'

const now = new Date(2026, 5, 10, 12).getTime()

test('each screen starts populated, with enough local dates to compare 30 days', () => {
  const demo = createSimulation(now)
  const logs = [demo.active, ...demo.history]
  const days = attendanceSeries(logs, new Date(now), 60)
  assert.ok(days.every((value) => value > 0 && value <= 100))
  assert.equal(demo.radar.length, demo.active.totalPresent)
  assert.ok(demo.payments.some((row) => row.status === 'DENIED'))
  assert.ok(demo.loans.some((row) => row.status === 'RETURNED'))
  assert.ok(activeLoans(demo.loans).length > 0)
  assert.ok(demo.quiz.totalParticipants > 0)
})

test('one clock moves the classroom, payment, library and quiz feeds together', () => {
  const initial = createSimulation(now)
  const next = advance(initial, now + 3000)
  assert.notEqual(next.radar[0].student_id, initial.radar[0].student_id)
  assert.notEqual(next.quiz.latest.name, initial.quiz.latest.name)
  assert.equal(next.payments.length, initial.payments.length + 1)
  const issue = advance(next, now + 6000)
  assert.equal(activeLoans(issue.loans).length, activeLoans(initial.loans).length + 1)
  const returned = advance(advance(issue, now + 9000), now + 12000)
  assert.equal(activeLoans(returned.loans).length, activeLoans(initial.loans).length)
  const feed = activityFeed([], returned.loans, returned.payments, returned.radar)
  assert.ok(
    feed.some(
      ([type, name, , time]) => type === 'book' && name === 'Book returned' && time === now + 12000,
    ),
  )
})

test('a saved override survives scans, class changes and the end of a session', () => {
  const initial = createSimulation(now)
  const saved = saveRoster(initial, initial.active.id, [
    { student_id: 1, status: 'late', comment: 'Travel', manual_override: true },
  ])
  const next = advance(saved, now + 3000)
  assert.equal(next.active.students[0].status, 'late')
  const replacement = startClass(
    next,
    { subject: 'OS', division: 'CSE B-1', room_no: '502', start_time: now + 4000 },
    now + 4000,
  )
  assert.equal(replacement.history[0].students[0].comment, 'Travel')
  assert.equal(replacement.active.totalPresent, 0)
  assert.equal(replacement.radar.length, 0)
  const scanned = advance(replacement, now + 6000)
  assert.equal(scanned.active.totalPresent, 1)
  const stopped = advance(stopClass(scanned, now + 7000), now + 9000)
  assert.equal(stopped.history[0].totalPresent, 1)
  assert.equal(stopped.active, null)
  assert.equal(stopped.radar.length, 0)
})

test('extended presentations keep event lists bounded and avoid duplicate detections', () => {
  let state = createSimulation(now)
  for (let i = 1; i <= 600; i++) {
    state = advance(state, now + i * 3000)
    assert.equal(state.radar.length, new Set(state.radar.map((r) => r.student_id)).size)
    assert.equal(state.active.totalPresent, state.radar.length)
  }
  assert.ok(state.loans.length <= 100)
  assert.equal(state.payments.length, 50)
})
