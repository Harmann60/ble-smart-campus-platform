import { useState } from 'react'
import axios from 'axios'
import { Search } from 'lucide-react'
import API_BASE from '../api'
import { demoMode, demoAction } from '../demo'
import { useFeed } from '../useFeed'

const date = (value) =>
  value ? new Date(value).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '—'

export default function LibraryLogs() {
  const [query, setQuery] = useState('')
  const [clearing, setClearing] = useState(null)
  const [message, setMessage] = useState('')
  const { rows, error, refresh } = useFeed('/api/library/transactions')
  const filtered = rows?.filter((row) =>
    [row.book_uid, row.user_uid, row.title || '', row.reader || ''].some((id) =>
      String(id).toLowerCase().includes(query.trim().toLowerCase()),
    ),
  )
  async function clearFine(id) {
    if (!window.confirm('Mark this fine as paid and clear it?')) return
    setClearing(id)
    setMessage('')
    try {
      if (demoMode) demoAction('/api/library/clear-fine', { id })
      else await axios.post(API_BASE + '/api/library/clear-fine/' + id)
      refresh()
      setMessage('Fine cleared.')
    } catch {
      setMessage('Couldn’t clear this fine. Please try again.')
    } finally {
      setClearing(null)
    }
  }

  return (
    <div className="space-y-6">
      <header data-enter className="row-between">
        <h1>Library logs</h1>
        <label className="relative w-full sm:max-w-xs">
          <Search size={17} className="absolute top-3.5 left-4 text-campus-secondary" />
          <input
            className="field !pl-11"
            type="search"
            placeholder="Search book or student"
            aria-label="Search book or student"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </header>
      {message && <p role="status">{message}</p>}
      {error && (
        <p role="status">
          Can’t refresh library logs. {rows && 'Showing the last available records.'} Retrying…
        </p>
      )}
      <section className="card overflow-x-auto !p-0" data-enter>
        {!filtered?.length ? (
          <p className="empty">
            {!rows
              ? error
                ? 'Logs unavailable.'
                : 'Loading logs…'
              : query
                ? 'No matching records.'
                : 'No transactions yet.'}
          </p>
        ) : (
          <table className="records">
            <thead>
              <tr>
                {['Book', 'Student', 'Issued', 'Returned', 'Fine', 'Status', 'Action'].map((label) => (
                  <th key={label}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.id}>
                  <td>
                    <b>{row.title || row.book_uid}</b>
                    {row.title && <p>{row.book_uid}</p>}
                  </td>
                  <td>
                    {row.reader || row.user_uid}
                    {row.reader && <p>{row.user_uid}</p>}
                  </td>
                  <td>{date(row.issue_date)}</td>
                  <td>{date(row.return_date)}</td>
                  <td>{row.fine_amount > 0 ? '₹' + row.fine_amount : '—'}</td>
                  <td>{row.status === 'ISSUED' ? 'On loan' : 'Returned'}</td>
                  <td>
                    {row.fine_amount > 0 ? (
                      <button
                        className="text-action"
                        disabled={clearing != null}
                        onClick={() => clearFine(row.id)}
                      >
                        Clear fine
                      </button>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}
