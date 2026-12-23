import { useEffect, useState } from 'react'
import axios from 'axios'

import { Save } from 'lucide-react'
import CreateSession from '../components/CreateSession'
import API_BASE, { post } from '../api'
import { useDemo, demoMode } from '../demo'

const normalizeRoster = (rows) =>
  rows.map((row) => ({
    student_id: row.student_id,
    prn: row.prn,
    name: row.name,
    status: row.status || 'absent',
    comment: row.comment || '',
    manual_override: row.manual_override || false,
  }))

const isDetectedForRow = (row, liveStudent) => {
  const liveIdRaw = String(liveStudent?.student_id ?? '').trim()
  if (!liveIdRaw) {
    return false
  }

  const rowStudentId = String(row.student_id ?? '').trim()
  const rowPrn = String(row.prn ?? '').trim()

  if (liveIdRaw === rowStudentId || liveIdRaw === rowPrn) {
    return true
  }

  const liveIdNum = Number.parseInt(liveIdRaw, 10)
  const rowStudentIdNum = Number.parseInt(rowStudentId, 10)
  if (!Number.isNaN(liveIdNum) && !Number.isNaN(rowStudentIdNum) && liveIdNum === rowStudentIdNum) {
    return true
  }

  return rowPrn.endsWith(liveIdRaw)
}

const buildAttendancePayload = (rows) =>
  rows.map((row) => ({
    student_id: row.student_id,
    status: row.status,
    comment: row.comment,
    ...(demoMode ? { manual_override: row.manual_override } : {}),
  }))

const Attendance = () => {
  const demo = useDemo()
  const [session, setSession] = useState(() => demo?.active || null)
  const [creating, setCreating] = useState(false)
  const [roster, setRoster] = useState([])
  const [liveRows, setLiveStudents] = useState([])
  const liveStudents = demo ? demo.radar : liveRows
  const [isSaving, setIsSaving] = useState(false)
  const [isSavingSession, setIsSavingSession] = useState(false)
  const [rosterError, setRosterError] = useState(false)
  const [feedError, setFeedError] = useState(false)
  const [ready, setReady] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')

  useEffect(() => {
    if (!session) {
      return undefined
    }

    if (demoMode) return
    let disposed = false
    const fetchRoster = async () => {
      try {
        const res = await axios.get(`${API_BASE}/api/attendance/session/${session.id}/students`)
        if (!disposed) {
          setRoster(normalizeRoster(res.data))
          setReady(true)
        }
      } catch (error) {
        if (!disposed) setRosterError(true)
        console.error('Failed to fetch roster', error)
      }
    }

    fetchRoster()
    return () => {
      disposed = true
    }
  }, [session])

  useEffect(() => {
    if (!session) {
      return undefined
    }

    if (demoMode) return
    let disposed = false

    const fetchLiveStudents = async () => {
      try {
        const [attendanceRes, bleRes] = await Promise.allSettled([
          axios.get(`${API_BASE}/api/attendance/live`),
          axios.get(`${API_BASE}/api/ble/live-radar`),
        ])

        if (disposed) return
        setFeedError(attendanceRes.status === 'rejected' || bleRes.status === 'rejected')
        if (attendanceRes.status === 'rejected' && bleRes.status === 'rejected') return
        const attendanceData =
          attendanceRes.status === 'fulfilled' && Array.isArray(attendanceRes.value?.data?.data)
            ? attendanceRes.value.data.data
            : []

        const bleData =
          bleRes.status === 'fulfilled' && Array.isArray(bleRes.value?.data) ? bleRes.value.data : []

        const mergedById = new Map()
        ;[...attendanceData, ...bleData].forEach((student) => {
          const key = String(student?.student_id ?? '').trim()
          if (key) {
            mergedById.set(key, student)
          }
        })

        const next = Array.from(mergedById.values())
        // RSSI changes alone don't affect the roster.
        setLiveStudents((previous) =>
          previous.length === next.length &&
          previous.every((student, i) => student.student_id === next[i].student_id)
            ? previous
            : next,
        )
      } catch (error) {
        console.error('Failed to fetch live students', error)
      }
    }

    fetchLiveStudents()
    const intervalId = setInterval(fetchLiveStudents, 2000)
    return () => {
      disposed = true
      clearInterval(intervalId)
    }
  }, [session])

  // Keep edits local until Save, even while new beacon readings arrive.
  const attendanceRows = (demo ? demo.active?.students || [] : roster).map((studentRow) => {
    const row = demo
      ? roster.find((edit) => edit.student_id === studentRow.student_id) || studentRow
      : studentRow
    if (row.manual_override) return row
    const detected = liveStudents.some((student) =>
      demo ? row.student_id === student.student_id : isDetectedForRow(row, student),
    )
    return { ...row, status: detected ? 'present' : 'absent' }
  })

  const updateRow = (studentId, updates) => {
    setRoster((prevRows) =>
      (demo ? attendanceRows : prevRows).map((row) =>
        row.student_id === studentId ? { ...row, ...updates } : row,
      ),
    )
  }

  const handleStatusChange = (studentId, status) => {
    updateRow(studentId, {
      status,
      manual_override: true,
    })
  }

  const handleCommentChange = (studentId, comment) => {
    updateRow(studentId, { comment })
  }

  const markAll = (status) => {
    setRoster((prevRows) =>
      (demo ? attendanceRows : prevRows).map((row) => ({
        ...row,
        status,
        manual_override: true,
      })),
    )
  }

  const handleSaveAttendance = async () => {
    if (!session) {
      return
    }

    try {
      setIsSaving(true)
      setSaveMessage('')

      await post('/api/attendance/save', {
        session_id: session.id,
        attendance: buildAttendancePayload(attendanceRows),
      })

      setSaveMessage('Attendance saved successfully.')
    } catch (error) {
      console.error('Failed to save attendance', error)
      setSaveMessage('Failed to save attendance.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSaveSession = async () => {
    if (!session) {
      return
    }

    try {
      setIsSavingSession(true)
      setSaveMessage('')

      await post('/api/attendance/logs', {
        session_id: session.id,
        subject: session.subject,
        batch: session.batch,
        division: session.division,
        attendance: buildAttendancePayload(attendanceRows),
      })

      setSaveMessage('Session saved successfully.')
    } catch (error) {
      console.error('Failed to save session', error)
      setSaveMessage('Failed to save session.')
    } finally {
      setIsSavingSession(false)
    }
  }

  const handleExportCsv = () => {
    if (!session || attendanceRows.length === 0) {
      setSaveMessage('No attendance data to export.')
      return
    }

    const headers = ['PRN', 'Name', 'Status', 'Comment']
    const rows = attendanceRows.map((row) => [
      `"${String(row.prn ?? '').replace(/"/g, '""')}"`,
      `"${String(row.name ?? '').replace(/"/g, '""')}"`,
      `"${String(row.status ?? '').replace(/"/g, '""')}"`,
      `"${String(row.comment ?? '').replace(/"/g, '""')}"`,
    ])

    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    const safeSubject = String(session.subject || 'session').replace(/\s+/g, '_')
    const safeDivision = String(session.division || 'division').replace(/\s+/g, '_')
    link.href = url
    link.download = `attendance_${safeSubject}_${safeDivision}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    setSaveMessage('CSV exported successfully.')
  }

  const presentCount = attendanceRows.filter((row) => row.status === 'present').length
  const lateCount = attendanceRows.filter((row) => row.status === 'late').length
  const absentCount = attendanceRows.filter((row) => row.status === 'absent').length

  async function stopSession() {
    try {
      await post('/api/session/stop')
      setSession(null)
      setLiveStudents([])
      setRoster([])
      setSaveMessage('')
      setReady(false)
      setRosterError(false)
      setFeedError(false)
    } catch {
      setSaveMessage('Unable to stop session. Try again.')
    }
  }
  if (!session || creating)
    return (
      <>
        {creating && (
          <button className="btn mb-4" onClick={() => setCreating(false)}>
            Back to radar
          </button>
        )}
        <CreateSession
          onSessionStart={(data) => {
            setSession(data)
            setCreating(false)
            setRoster([])
            setSaveMessage('')
          }}
        />
      </>
    )

  return (
    <div className="space-y-5">
      <header className="row-between">
        <div>
          <h1>Classroom radar</h1>
          <p>
            {session.subject} · {session.division}
          </p>
        </div>
        <div className="flex gap-2">
          {demo && (
            <button className="btn primary" onClick={() => setCreating(true)}>
              New session
            </button>
          )}
          <button className="btn" disabled={isSaving || isSavingSession} onClick={stopSession}>
            Stop session
          </button>
        </div>
      </header>
      {demo && (
        <div className="signal-strip">
          <b>BLE gateway · {session.room_no ? 'Room ' + session.room_no : session.division}</b>
          <span>
            {liveStudents.length
              ? liveStudents[0].student_name + ' · ' + liveStudents[0].rssi + ' dBm'
              : 'Scanning for devices…'}
          </span>
        </div>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          ['Present', presentCount],
          ['Late', lateCount],
          ['Absent', absentCount],
          ['Detections', liveStudents.length],
        ].map(([title, n]) => (
          <div className="card" key={title}>
            <p>{title}</p>
            <h2 className="text-2xl mt-1">{n}</h2>
          </div>
        ))}
      </div>
      <section className="card space-y-5">
        <div>
          <h2>Student roster</h2>
          <p>BLE and NFC detections mark students present. Manual changes take priority.</p>
        </div>
        {feedError && <p role="alert">Detection data is incomplete. Check attendance before saving.</p>}
        {saveMessage && <p role="status">{saveMessage}</p>}
        {rosterError ? (
          <p role="alert">Couldn’t load the roster.</p>
        ) : !ready && !demo ? (
          <p>Loading roster…</p>
        ) : !attendanceRows.length ? (
          <p>No students found for this class.</p>
        ) : (
          <>
            <div className="flex gap-2 flex-wrap">
              <button className="btn" onClick={() => markAll('present')}>
                Mark all present
              </button>
              <button className="btn" onClick={() => markAll('absent')}>
                Mark all absent
              </button>
              <button className="btn" onClick={handleExportCsv}>
                Export CSV
              </button>
              <button className="btn" onClick={handleSaveSession} disabled={isSavingSession || isSaving}>
                {isSavingSession ? 'Saving…' : 'Save session'}
              </button>
              <button
                className="btn primary"
                onClick={handleSaveAttendance}
                disabled={isSavingSession || isSaving}
              >
                <Save size={16} />
                {isSaving ? 'Saving…' : 'Save attendance'}
              </button>
            </div>
            <ul className="divide-y divide-campus-border">
              {attendanceRows.map((row) => (
                <li
                  key={row.student_id}
                  className="grid md:grid-cols-[1fr_auto_1fr] gap-4 py-4 items-center"
                >
                  <div>
                    <b>{row.name}</b>
                    <p>{row.prn}</p>
                  </div>
                  <fieldset className="flex flex-wrap gap-2">
                    <legend className="sr-only">Status for {row.name}</legend>
                    {['present', 'late', 'absent'].map((status) => (
                      <label
                        className="capitalize cursor-pointer text-sm flex items-center gap-1"
                        key={status}
                      >
                        <input
                          type="radio"
                          name={'attendance-' + row.student_id}
                          className="accent-campus-primary"
                          checked={row.status === status}
                          onChange={() => handleStatusChange(row.student_id, status)}
                        />
                        {status}
                      </label>
                    ))}
                  </fieldset>
                  <input
                    className="field"
                    placeholder="Add comment"
                    aria-label={'Comment for ' + row.name}
                    value={row.comment}
                    onChange={(e) => handleCommentChange(row.student_id, e.target.value)}
                  />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  )
}
export default Attendance
