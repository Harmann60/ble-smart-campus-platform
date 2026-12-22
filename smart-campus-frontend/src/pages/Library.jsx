import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, RefreshCw } from 'lucide-react'
import { useFeed } from '../useFeed'
import { activeLoans } from '../overview'

export default function Library() {
  const { rows, error, refresh } = useFeed('/api/library/transactions')
  const loans = activeLoans(rows)
  const due = loans
    ?.filter((book) => book.due_date)
    .sort((a, b) => new Date(b.issue_date) - new Date(a.issue_date))
  return (
    <div className="space-y-6">
      <header className="row-between" data-enter>
        <h1>Library</h1>
        <Link className="btn primary" to="/library-logs">
          Library logs <ArrowRight size={16} />
        </Link>
      </header>
      {error && (
        <div role="status" className="row-between">
          <p>{rows ? 'Showing the last available loans.' : 'Library records unavailable.'}</p>
          <button className="text-action" onClick={refresh}>
            <RefreshCw size={15} /> Retry
          </button>
        </div>
      )}
      {loans ? (
        <section data-enter className="card">
          <h2>Books on loan ({loans.length})</h2>
          {loans.length === 0 ? (
            <p className="empty">No books on loan.</p>
          ) : (
            <ul className="events">
              {[...due, ...loans.filter((book) => !book.due_date)].map((book) => (
                <li key={book.id}>
                  <span className="tile blue">
                    <BookOpen size={18} />
                  </span>
                  <div>
                    <b>{book.title || book.book_uid}</b>
                    <p>
                      {book.reader || book.user_uid}
                      {book.title && ' · ' + book.book_uid}
                    </p>
                  </div>
                  <span className="ml-auto text-right text-campus-secondary">
                    {book.due_date
                      ? 'Due ' +
                        new Date(book.due_date).toLocaleDateString('en-GB', { dateStyle: 'medium' })
                      : 'No due date'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        !error && <p role="status">Loading loans…</p>
      )}
    </div>
  )
}
