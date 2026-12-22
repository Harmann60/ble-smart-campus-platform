import test from 'node:test'
import assert from 'node:assert/strict'
import { attendanceSeries, activityFeed, summary } from '../src/overview.js'

const now = new Date(2026, 5, 10, 12)
const session = (day, totalStudents, totalPresent) => ({
  start_time: new Date(2026, 5, day, 10),
  totalStudents,
  totalPresent,
  students: Array.from({ length: totalStudents }, (_, student_id) => ({ student_id })),
})

test('attendance weights by roster size, preserving zeroes and gaps', () => {
  const logs = [session(7, 3, 0), session(9, 0, 0), session(10, 1, 1), session(10, 3, 1)]
  assert.deepEqual(attendanceSeries(logs, now, 4), [0, null, null, 50])
})

test('weekly totals deduplicate students and exclude older sessions', () => {
  const logs = [session(3, 20, 5), session(4, 4, 4), session(10, 4, 2)]
  const stats = summary(logs, [], null, now)
  assert.equal(stats[0][0], '4')
  assert.equal(stats[1][0], '75.0%')
  assert.equal(stats[2][0], 0)
  assert.equal(stats[3][0], undefined)
})

test('activity orders returns, payments and class starts by time', () => {
  const loans = [{ issue_date: new Date(2026, 5, 8), return_date: now }]
  const scans = [{ scan_type: 'CANTEEN_PAYMENT', status: 'DENIED', timestamp: new Date(2026, 5, 9) }]
  assert.deepEqual(
    activityFeed([session(10, 1, 1)], loans, scans, null).map((row) => row[1]),
    ['Book returned', 'Session started', 'Payment declined', 'Book issued'],
  )
})
