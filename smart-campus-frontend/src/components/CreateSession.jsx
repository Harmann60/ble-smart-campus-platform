import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Radio, History } from 'lucide-react'
import axios from 'axios'
import API_BASE from '../api'

const subjects = { '2024-28': ['DSA', 'DBMS', 'OS'], '2023-27': ['CN', 'TOC', 'AI'] }
const divisions = ['CSE A-1', 'CSE A-2', 'CSE A-3', 'CSE B-1', 'CSE B-2', 'CSE B-3']

export default function CreateSession({ onSessionStart }) {
  const [batch, setBatch] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)

  async function start(event) {
    event.preventDefault()
    const form = Object.fromEntries(new FormData(event.currentTarget))
    const start = new Date()
    const [hours, minutes] = form.start_time.split(':')
    start.setHours(Number(hours), Number(minutes), 0, 0)
    setBusy(true)
    setError(false)
    try {
      const { data } = await axios.post(
        API_BASE + '/api/session/start',
        {
          ...form,
          start_time: start,
          end_time: start,
          min_attendance_minutes: Number(form.min_attendance_minutes),
        },
        { timeout: 15000 },
      )
      onSessionStart(data)
    } catch {
      setBusy(false)
      setError(true)
    }
  }
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <header data-enter className="row-between">
        <h1>New class session</h1>
        <Link className="btn" to="/attendance-logs">
          <History size={16} />
          View logs
        </Link>
      </header>
      <form className="card space-y-6" onSubmit={start} data-enter>
        <div>
          <h2>Class details</h2>
          <p>Starting a session replaces any active class on campus.</p>
        </div>
        <div className="form-grid grid sm:grid-cols-2 gap-5">
          <label>
            Batch
            <select
              className="field"
              name="batch"
              required
              value={batch}
              onChange={(e) => setBatch(e.target.value)}
            >
              <option value="">Select batch</option>
              {Object.keys(subjects).map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>
          <label>
            Subject
            <select key={batch} className="field" name="subject" required disabled={!batch}>
              <option value="">Select subject</option>
              {subjects[batch]?.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Division
            <select className="field" name="division" required>
              <option value="">Select division</option>
              {divisions.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          <label>
            Room number (optional)
            <input name="room_no" className="field" placeholder="e.g. 104" />
          </label>
          <label>
            Start time today
            <input
              className="field"
              required
              name="start_time"
              type="time"
              defaultValue={new Date().toTimeString().slice(0, 5)}
            />
          </label>
          <label>
            Minimum attendance (minutes)
            <input
              className="field"
              name="min_attendance_minutes"
              type="number"
              min="1"
              required
              defaultValue="45"
            />
          </label>
        </div>
        {error && (
          <p role="alert">
            Couldn’t start this session. Check the campus server connection and try again.
          </p>
        )}
        <button className="btn primary ml-auto" disabled={busy}>
          <Radio size={18} />
          {busy ? 'Starting…' : 'Start session'}
        </button>
      </form>
    </div>
  )
}
