import { useState, useEffect } from 'react'
import axios from 'axios'

import Dialog from '../components/Dialog'
import { Calendar, Clock, Users, ChevronRight } from 'lucide-react'
import API_BASE from '../api'
import { demoAction, demoFeed, useDemo, demoMode } from '../demo'

const formatDate = (value) => {
  if (!value) {
    return '-'
  }

  return new Date(value).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

const formatTimeRange = (start, end) => {
  if (!start) {
    return '-'
  }

  const startText = new Date(start).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })

  if (!end) {
    return `${startText} - Ongoing`
  }

  const endText = new Date(end).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })

  return `${startText} - ${endText}`
}

const AttendanceLogs = () => {
  const [message, setMessage] = useState('Loading sessions…')
  const [records, setLogs] = useState([])
  const demo = useDemo()
  const logs = demo ? demoFeed(demo, '/api/attendance/logs') : records
  const [selected, setSelectedLog] = useState(null)
  const selectedLog = logs.find((log) => log.id === selected?.id)
  const [selectionMode, setSelectionMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState([])

  useEffect(() => {
    if (demoMode) return
    const fetchLogs = async () => {
      try {
        const res = await axios.get(`${API_BASE}/api/attendance/logs`)
        setMessage('No sessions recorded yet.')
        setLogs(Array.isArray(res.data?.data) ? res.data.data : [])
      } catch (error) {
        console.error('Failed to fetch attendance logs', error.response?.data || error.message)
        setMessage('Unable to load attendance logs.')
        setLogs([])
      }
    }

    fetchLogs()
  }, [])

  const toggleSelectLog = (logId) => {
    setSelectedIds((prev) =>
      prev.includes(logId) ? prev.filter((id) => id !== logId) : [...prev, logId],
    )
  }

  const handleToggleSelectionMode = () => {
    setSelectionMode((prev) => !prev)
    setSelectedIds([])
  }

  const handleSelectAll = () => {
    if (selectedIds.length === logs.length) {
      setSelectedIds([])
      return
    }

    setSelectedIds(logs.map((log) => log.id))
  }

  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) {
      return
    }

    const confirmed = window.confirm(`Delete ${selectedIds.length} selected log(s)?`)
    if (!confirmed) {
      return
    }

    try {
      if (demoMode) demoAction('/api/attendance/delete', { session_ids: selectedIds })
      else
        await axios.delete(`${API_BASE}/api/attendance/logs`, {
          data: {
            session_ids: selectedIds,
          },
        })

      setLogs((prev) => prev.filter((log) => !selectedIds.includes(log.id)))
      if (selectedLog && selectedIds.includes(selectedLog.id)) {
        setSelectedLog(null)
      }
      setSelectedIds([])
      setSelectionMode(false)
    } catch (error) {
      window.alert('Unable to delete the selected logs.')
      console.error('Failed to delete attendance logs', error.response?.data || error.message)
    }
  }

  return (
    <div className="space-y-6">
      <header className="row-between" data-enter>
        <h1>Attendance logs</h1>
        {!!logs.length && (
          <div className="flex gap-2 flex-wrap">
            <button className="btn" onClick={handleToggleSelectionMode}>
              {selectionMode ? 'Cancel' : 'Select'}
            </button>
            {selectionMode && (
              <>
                <button className="btn" onClick={handleSelectAll}>
                  {selectedIds.length === logs.length ? 'Clear selection' : 'Select all'}
                </button>
                <button
                  className="btn primary"
                  onClick={handleDeleteSelected}
                  disabled={!selectedIds.length}
                >
                  Delete selected ({selectedIds.length})
                </button>
              </>
            )}
          </div>
        )}
      </header>
      {!logs.length && (
        <p role="status" className="card">
          {message}
        </p>
      )}
      <section className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {logs.map((log) => (
          <button
            key={log.id}
            onClick={() => (selectionMode ? toggleSelectLog(log.id) : setSelectedLog(log))}
            aria-pressed={selectionMode ? selectedIds.includes(log.id) : undefined}
            className={
              'card text-left space-y-4 hover:!border-campus-primary ' +
              (selectedIds.includes(log.id) ? 'ring-2 ring-campus-primary' : '')
            }
          >
            <h2>{log.className}</h2>
            <div className="space-y-2 text-campus-secondary">
              <div className="flex gap-2 items-center">
                <Calendar size={16} />
                {formatDate(log.start_time)}
              </div>
              <div className="flex gap-2 items-center">
                <Clock size={16} />
                {formatTimeRange(log.start_time, log.end_time)}
              </div>
              <div className="flex gap-2 items-center">
                <Users size={16} />
                {log.totalPresent} present
              </div>
            </div>
            <div className="row-between text-campus-primary font-bold">
              {selectionMode
                ? selectedIds.includes(log.id)
                  ? 'Selected'
                  : 'Select session'
                : 'View roster'}
              <ChevronRight size={17} />
            </div>
          </button>
        ))}
      </section>
      {selectedLog && (
        <Dialog title={selectedLog.className} onDismiss={() => setSelectedLog(null)}>
          <p>
            {formatDate(selectedLog.start_time)} ·{' '}
            {formatTimeRange(selectedLog.start_time, selectedLog.end_time)}
          </p>
          <h3>Roster · {selectedLog.totalPresent} present</h3>
          {!selectedLog.students?.length && <p>No saved records.</p>}
          <ul className="divide-y divide-campus-border">
            {selectedLog.students?.map((student) => (
              <li className="py-3" key={student.student_id}>
                <div className="row-between">
                  <b>{student.name}</b>
                  <span className="capitalize">{student.status}</span>
                </div>
                <p className="break-words">
                  {student.prn} {student.comment && ' · ' + student.comment}
                </p>
              </li>
            ))}
          </ul>
        </Dialog>
      )}
    </div>
  )
}
export default AttendanceLogs
