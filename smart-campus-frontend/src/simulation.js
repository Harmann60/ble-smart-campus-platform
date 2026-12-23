import { createSeating, moveVisitor } from './libraryOccupancy.js'

// All identities and events here are fictional. This module has no I/O.
const names = [
  'Aarav Joshi',
  'Mira Shah',
  'Kabir Rao',
  'Tara Desai',
  'Rohan Patil',
  'Leela Gupta',
  'Dev Kulkarni',
  'Isha Nair',
  'Vihaan Roy',
  'Aditi Kapoor',
  'Zoya Khan',
  'Neel Singh',
  'Anika Verma',
  'Ved Iyer',
  'Anaya Das',
  'Arjun Mehta',
  'Riya Sen',
  'Karan More',
  'Sara Jain',
  'Anuj Bose',
  'Diya Sharma',
  'Vivaan Kumar',
  'Tanvi Ghosh',
  'Om Kale',
]
const students = names.map((name, i) => ({
  name,
  student_id: i + 1,
  prn: String(240101001 + i),
}))
const books = [
  'Computer Networks',
  'Introduction to Algorithms',
  'Clean Code',
  'Digital Design',
  'The C Programming Language',
  'Modern Operating Systems',
  'Database System Concepts',
  'Embedded Systems',
]
const menu = [
  ['Masala dosa', 65],
  ['Lime soda', 25],
  ['Veg thali', 95],
  ['Poha', 35],
  ['Cold coffee', 55],
  ['Paneer roll', 75],
  ['Idli', 40],
]
const minute = 60000
const day = 1440 * minute
const questions = [
  'Which protocol advertises a nearby beacon?',
  'Which data structure uses FIFO?',
  'Which layer routes IP packets?',
]

function roster(session, detected) {
  const rows = students.map((student) => {
    const saved = session.edits?.[student.student_id]
    const present = detected.includes(student.student_id)
    return {
      ...student,
      status: saved?.manual_override ? saved.status : present ? 'present' : 'absent',
      manual_override: saved?.manual_override || false,
      comment: saved?.comment || '',
    }
  })
  return {
    ...session,
    students: rows,
    totalStudents: rows.length,
    totalPresent: rows.filter((r) => r.status === 'present').length,
  }
}

function makeClass(id, start, subject, room = '104', division = 'CSE A-1', batch = '2024-28') {
  return {
    id,
    start_time: start,
    end_time: null,
    subject,
    room_no: room,
    division,
    batch,
    className: subject + ' · ' + (room ? 'Room ' + room : division),
  }
}

function payment(id, timestamp) {
  const student = students[(id * 7) % students.length]
  const [item, amount] = menu[(id * 3) % menu.length]
  return {
    id,
    timestamp,
    item,
    amount,
    user_name: student.name,
    rfid_uid: 'RF-' + String(student.student_id).padStart(4, '0'),
    scan_type: 'CANTEEN_PAYMENT',
    status: id % 11 === 0 ? 'DENIED' : 'GRANTED',
  }
}

function loan(id, issue_date) {
  const student = students[(id * 5) % students.length]
  return {
    id,
    user_uid: student.prn,
    reader: student.name,
    book_uid: 'BK-' + (1000 + id),
    title: books[id % books.length],
    issue_date,
    due_date: issue_date + 14 * day,
    return_date: null,
    status: 'ISSUED',
    fine_amount: 0,
  }
}

function quiz(tick) {
  const round = Math.floor((tick + 10) / 20)
  const count = 5 + ((tick + 10) % 20)
  const results = students.slice(0, count).map((s, i) => ({
    name: s.name,
    score: 5 + ((i * 7 + round * 3) % 6),
  }))
  const latest = results.at(-1)
  return {
    quizTitle: 'Computer science · Round ' + (round + 1),
    classAverage: Math.round((results.reduce((n, r) => n + r.score, 0) * 10) / count),
    totalParticipants: count,
    latest,
    hardestQuestion: questions[round % questions.length],
    accuracyOnHardest: Math.round((results.filter((r) => r.score >= 9).length * 100) / count),
    topPerformers: results
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((r) => r.name),
  }
}

function detect(student, time, tick) {
  return {
    student_id: student.student_id,
    student_name: student.name,
    last_seen: time,
    rssi: -45 - ((tick * 7 + student.student_id * 3) % 31),
  }
}

export function createSimulation(now = Date.now()) {
  const history = Array.from({ length: 59 }, (_, i) => {
    const date = new Date(now)
    date.setDate(date.getDate() - i - 1)
    date.setHours(10 + (i % 5), 0, 0, 0)
    const session = makeClass(
      59 - i,
      date.getTime(),
      ['DSA', 'DBMS', 'OS', 'CN'][i % 4],
      String(101 + (i % 5)),
    )
    session.end_time = date.getTime() + 50 * minute
    const count = [19, 17, 22, 20, 23, 18, 21, 16, 20, 18, 21, 19, 17, 22, 16, 19][i % 16]
    return roster(
      session,
      students.slice(0, count).map((s) => s.student_id),
    )
  })
  const loans = Array.from({ length: 16 }, (_, i) => {
    const item = loan(16 - i, now - (i === 0 ? 22000 : i * day + minute))
    return i % 3 === 2
      ? { ...item, status: 'RETURNED', return_date: now - i * minute, fine_amount: i === 14 ? 20 : 0 }
      : item
  })
  const radar = students.slice(0, 17).map((student, i) => detect(student, now - (17 - i) * 30000, i))
  const active = roster(
    makeClass(60, now - 12 * minute, 'DSA'),
    radar.map((r) => r.student_id),
  )
  return {
    now,
    tick: 0,
    paused: false,
    nextClass: 61,
    seating: createSeating(),
    active,
    history,
    radar,
    loans,
    quiz: quiz(0),
    payments: Array.from({ length: 18 }, (_, i) => payment(18 - i, now - 9000 - i * minute)),
  }
}

// One clock supplies every screen. Each tick represents one more scan and one quiz response.
export function advance(state, now = Date.now()) {
  const tick = state.tick + 1
  const next = { ...state, now, tick, quiz: quiz(tick), seating: moveVisitor(state.seating, tick) }
  if (state.active) {
    const student =
      students.find((s) => !state.radar.some((r) => r.student_id === s.student_id)) ||
      students[tick % students.length]
    const remaining = state.radar.filter((r) => r.student_id !== student.student_id)
    if (state.radar.length >= 21 || (state.radar.length > 14 && tick % 4 === 0)) remaining.splice(-2)
    next.radar = [detect(student, now, tick), ...remaining]
    next.active = roster(
      state.active,
      next.radar.map((r) => r.student_id),
    )
  }
  if (tick % 2 === 1) {
    next.payments = [payment(state.payments[0].id + 1, now), ...state.payments].slice(0, 50)
  } else if (tick % 4 === 2) {
    next.loans = [loan(state.loans[0].id + 1, now), ...state.loans]
  } else {
    const oldest = state.loans.findLast((b) => b.status === 'ISSUED')
    next.loans = state.loans.map((b) =>
      b === oldest
        ? { ...b, status: 'RETURNED', return_date: now, fine_amount: now > b.due_date ? 20 : 0 }
        : b,
    )
  }
  if (next.loans.length > 100) next.loans = next.loans.filter((b, i) => i < 100 || b.status === 'ISSUED')
  return next
}

export function stopClass(state, now) {
  if (!state.active) return state
  const ended = { ...state.active, end_time: now }
  return { ...state, history: [ended, ...state.history], active: null, radar: [] }
}

export function startClass(state, form, now) {
  const session = makeClass(
    state.nextClass,
    new Date(form.start_time).getTime(),
    form.subject,
    form.room_no,
    form.division,
    form.batch,
  )
  return { ...stopClass(state, now), active: roster(session, []), nextClass: state.nextClass + 1 }
}

export function saveRoster(state, id, attendance) {
  if (state.active?.id !== id) throw new Error('Class is no longer active')
  const edits = Object.fromEntries(attendance.map((r) => [r.student_id, r]))
  return {
    ...state,
    active: roster(
      { ...state.active, edits },
      state.radar.map((r) => r.student_id),
    ),
  }
}
