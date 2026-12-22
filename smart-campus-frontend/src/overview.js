export function dayOffset(now, offset) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset)
}

export function rate(sessions) {
  const total = sessions.reduce((n, s) => n + s.totalStudents, 0)
  return total ? (sessions.reduce((n, s) => n + s.totalPresent, 0) * 100) / total : null
}

export function attendanceSeries(sessions, now, days) {
  const grouped = new Map()
  for (const session of sessions) {
    const key = new Date(session.start_time).toDateString()
    if (!grouped.has(key)) grouped.set(key, [])
    grouped.get(key).push(session)
  }
  return Array.from({ length: days }, (_, i) =>
    rate(grouped.get(dayOffset(now, i - days + 1).toDateString()) || []),
  )
}

export function attendanceSummary(sessions, now, days) {
  const from = dayOffset(now, 1 - days)
  const until = dayOffset(now, 1)
  const selected = sessions.filter(({ start_time }) => {
    const start = new Date(start_time)
    return start >= from && start < until
  })
  const students = new Set(selected.flatMap((s) => s.students.map((student) => student.student_id)))
  return { students: students.size, average: rate(selected) }
}

export function activeLoans(books) {
  return books?.filter((book) => book.status === 'ISSUED')
}

export function activityFeed(sessions, books, scans, radar) {
  const events = []
  for (const s of sessions || []) events.push(['class', 'Session started', s.className, s.start_time])
  for (const b of books || []) {
    const detail = [b.reader || b.user_uid, b.title || b.book_uid].filter(Boolean).join(' · ')
    events.push(['book', 'Book issued', detail, b.issue_date])
    if (b.return_date) events.push(['book', 'Book returned', detail, b.return_date])
  }
  for (const scan of scans || []) {
    if (scan.scan_type === 'CANTEEN_PAYMENT')
      events.push([
        'payment',
        scan.status === 'GRANTED' ? 'Canteen payment' : 'Payment declined',
        (scan.user_name || scan.rfid_uid) + ' · ₹' + scan.amount,
        scan.timestamp,
      ])
  }
  for (const r of radar || [])
    events.push(['ble', 'BLE detection', r.student_name || r.student_id, r.last_seen])
  return events.sort((a, b) => new Date(b[3]) - new Date(a[3])).slice(0, 50)
}
