import { Link } from 'react-router-dom'
import { ArrowRight, Monitor, BookOpen } from 'lucide-react'

const zones = [
  { name: 'Front student area', use: 'Group work and digital resources', seats: 60, used: 42 },
  { name: 'Back student area', use: 'Quiet study and research', seats: 40, used: 38 },
]
const readers = [
  ['Ananya Sharma', '1h 28m'],
  ['Vikram Singh', '46m'],
  ['Rohan Gupta', '32m'],
]

export default function Library() {
  return (
    <div className="space-y-6">
      <header className="row-between" data-enter>
        <div>
          <h1>Library occupancy</h1>
          <p>80 readers across two study areas · Demo data</p>
        </div>
        <Link className="btn primary" to="/library-logs">
          Library logs <ArrowRight size={16} />
        </Link>
      </header>
      <div className="grid gap-5 md:grid-cols-2">
        {zones.map(({ name, use, seats, used }) => {
          const full = used / seats >= 0.9
          return (
            <section data-enter key={name} className="card">
              <div className="row-between mb-5">
                <span className={'tile ' + (full ? 'orange' : 'green')}>
                  {full ? <BookOpen size={18} /> : <Monitor size={18} />}
                </span>
                <span className="text-campus-secondary">
                  {full ? 'Near capacity' : 'Seats available'}
                </span>
              </div>
              <h2>{name}</h2>
              <p>{use}</p>
              <div className="mt-6">
                <b className="text-3xl">{used}</b> / {seats} seats occupied
              </div>
              <div className="rounded-full bg-campus-bg h-2 mt-4 overflow-hidden">
                <div
                  style={{
                    width: (100 * used) / seats + '%',
                    background: full ? 'var(--orange)' : 'var(--teal)',
                  }}
                  className="h-full rounded-full"
                />
              </div>
            </section>
          )
        })}
      </div>
      <section data-enter className="card">
        <h2>Study sessions</h2>
        <ul className="events">
          {readers.map(([name, duration]) => (
            <li key={name}>
              <span className="avatar">{name[0]}</span>
              <b>{name}</b>
              <span className="ml-auto">{duration}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
