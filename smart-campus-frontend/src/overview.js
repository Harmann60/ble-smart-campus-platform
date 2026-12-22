export const demo = {
  attendance: [
    68, 75, 65, 73, 82, 73, 79, 85, 71, 80, 65, 73, 81, 74, 77, 68, 80, 83, 72, 78, 67, 78, 81, 69, 82,
    74, 79, 72, 81, 77, 85, 76, 84, 87, 80, 83, 90, 79, 86, 87, 72, 81, 77, 83, 90, 81, 68, 72, 61, 78,
    72, 64, 82, 74, 89, 78, 94, 85, 96, 90,
  ],
  activity: [
    ['class', 'Session started', 'DSA · Room 104', 2],
    ['book', 'Book issued', 'Aarav Mehta · BK-204', 8],
    ['payment', 'Canteen payment', 'Diya Shah · ₹85', 14],
    ['ble', 'BLE detection', 'Classroom 203', 21],
    ['book', 'Book returned', 'Rohan Verma · BK-118', 32],
    ['class', 'Session started', 'DBMS · Room 201', 45],
    ['payment', 'Canteen payment', 'Ananya Rao · ₹60', 52],
    ['book', 'Book issued', 'Kabir Patel · BK-320', 80],
  ],
  metrics: [
    ['1,240', [20, 25, 22, 39, 36, 50, 45, 59, 57, 75, 68, 88]],
    ['86.6%', [40, 43, 65, 58, 72, 55, 62, 75, 69, 88, 76, 91]],
    ['348', [25, 40, 38, 55, 44, 65, 60, 71, 59, 75, 69, 88]],
    ['126', [26, 33, 56, 39, 55, 72, 50, 66, 62, 80, 71, 93]],
  ],
}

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

export function summary(sessions, books, radar, now) {
  const week = sessions?.filter((s) => new Date(s.start_time) >= dayOffset(now, -6))
  const unique = (rows) =>
    new Set(rows.flatMap((s) => s.students.map((student) => student.student_id))).size
  const average = week && rate(week)
  const days = Array.from({ length: 7 }, (_, i) => dayOffset(now, i - 6))
  return [
    [
      week && unique(week).toLocaleString(),
      week && days.map((d) => unique(week.filter((s) => new Date(s.start_time) <= dayOffset(d, 1) - 1))),
    ],
    [average != null ? average.toFixed(1) + '%' : null, week && attendanceSeries(week, now, 7)],
    [
      books?.filter((b) => b.status === 'ISSUED').length,
      books &&
        days.map((d) => {
          const cutoff = dayOffset(d, 1)
          return books.filter(
            (b) =>
              new Date(b.issue_date) < cutoff && (!b.return_date || new Date(b.return_date) >= cutoff),
          ).length
        }),
    ],
    [
      radar?.length,
      radar &&
        Array.from(
          { length: 12 },
          (_, i) => radar.filter((r) => Math.floor((now - r.last_seen) / 300000) === 11 - i).length,
        ),
    ],
  ]
}

export function activityFeed(sessions, books, scans, radar) {
  const events = []
  for (const s of sessions || []) events.push(['class', 'Session started', s.className, s.start_time])
  for (const b of books || []) {
    const detail = b.user_uid + ' · ' + b.book_uid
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
