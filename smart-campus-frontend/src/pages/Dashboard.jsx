import { createElement, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  History,
  CalendarCheck,
  Radio,
  Users,
  BookOpen,
  Coffee,
  Plus,
} from 'lucide-react'
import Dialog from '../components/Dialog'
import Trends, { Sparkline } from '../components/Trends'
import { useFeed } from '../useFeed'
import { activityFeed, attendanceSeries, demo, summary } from '../overview'

const metrics = [
  [Users, 'Students tracked', 'Last 7 days', 'violet'],
  [CalendarCheck, 'Avg. attendance', 'Last 7 days', 'green'],
  [BookOpen, 'Library loans', 'On loan now', 'blue'],
  [Radio, 'BLE detections', 'Last hour', 'orange'],
]
const eventTypes = {
  class: [CalendarCheck, 'violet'],
  book: [BookOpen, 'blue'],
  payment: [Coffee, 'orange'],
  ble: [Radio, 'green'],
}

function Activity({ events, now, sample }) {
  return (
    <ul className="events">
      {events.map(([type, name, detail, time], i) => {
        const [Icon, color] = eventTypes[type]
        const date = new Date(time)
        const mins = sample ? time : Math.max(0, Math.floor((now - date) / 60000))
        const ago =
          mins < 1
            ? 'Just now'
            : mins < 60
              ? mins + 'm ago'
              : mins < 1440
                ? Math.floor(mins / 60) + 'h ago'
                : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
        return (
          <li key={i}>
            <span className={'tile ' + color}>{createElement(Icon, { size: 18 })}</span>
            <div>
              <b>{name}</b>
              <p>{detail}</p>
            </div>
            <small>{ago}</small>
          </li>
        )
      })}
      {!events.length && <li className="empty">No recent activity.</li>}
    </ul>
  )
}

export default function Dashboard() {
  const [showAll, setShowAll] = useState(false)
  const classes = useFeed('/api/attendance/logs', 30000, true)
  const loans = useFeed('/api/library/transactions')
  const scans = useFeed('/api/nfc/logs')
  const radar = useFeed('/api/ble/live-radar')
  const sources = [classes, loans, scans, radar]
  const now = new Date()
  const sample = sources.every((feed) => !feed.rows && feed.error)
  const status = sample
    ? 'Demo data'
    : sources.some((feed) => feed.error)
      ? 'Some feeds unavailable'
      : sources.some((feed) => !feed.rows)
        ? 'Connecting'
        : 'Live data'
  const stats = sample ? demo.metrics : summary(classes.rows, loans.rows, radar.rows, now)
  const series = sample ? demo.attendance : attendanceSeries(classes.rows || [], now, 60)
  const events = sample ? demo.activity : activityFeed(classes.rows, loans.rows, scans.rows, radar.rows)
  return (
    <div className="dashboard">
      <section className="hero" data-enter>
        <img className="campus-art" src="/campus.webp" alt="" fetchPriority="high" />
        <div className="hero-copy">
          <div className="date-line">
            <CalendarDays size={16} />
            {now.toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            })}
          </div>
          <h1>Campus overview</h1>
          <div className="flex gap-3">
            <Link className="btn primary" to="/attendance">
              <Plus size={18} />
              New session
            </Link>
            <Link className="btn" to="/attendance-logs">
              <History size={17} />
              View logs
            </Link>
          </div>
        </div>
      </section>
      <div className="row-between snapshot">
        <h2>Campus snapshot</h2>
        <span className={'status ' + (status === 'Live data' ? 'online' : '')}>{status}</span>
      </div>
      <div className="metrics">
        {metrics.map(([Icon, name, scope, color], i) => (
          <article className={'card metric ' + color} data-enter key={name}>
            <div className="metric-title">
              <span className="tile">{createElement(Icon, { size: 19 })}</span>
              {name}
            </div>
            <strong>{stats[i][0] ?? '—'}</strong>
            <small>{scope}</small>
            <Sparkline values={stats[i][1]} id={color} />
          </article>
        ))}
      </div>
      <div className="details-grid">
        <Trends series={series} now={now} />
        <section className="card activity" data-enter>
          <div className="row-between">
            <h2>Recent activity</h2>
            <button className="text-action" onClick={() => setShowAll(true)}>
              View all <ArrowRight size={15} />
            </button>
          </div>
          <Activity events={events.slice(0, 5)} now={now} sample={sample} />
        </section>
      </div>
      {showAll && (
        <Dialog
          title={sample ? 'Activity · Demo data' : 'Recent activity'}
          onDismiss={() => setShowAll(false)}
        >
          <Activity events={events} now={now} sample={sample} />
        </Dialog>
      )}
    </div>
  )
}
