import { seatCounts } from '../libraryOccupancy'
import { useDemo } from '../demo'
import { createElement, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  History,
  CalendarCheck,
  Radio,
  RefreshCw,
  BookOpen,
  Coffee,
  Plus,
} from 'lucide-react'
import Dialog from '../components/Dialog'
import Trends from '../components/Trends'
import { useFeed } from '../useFeed'
import { activityFeed, activeLoans } from '../overview'

const eventTypes = {
  class: [CalendarCheck, 'violet'],
  book: [BookOpen, 'blue'],
  payment: [Coffee, 'orange'],
  ble: [Radio, 'green'],
}

function Activity({ events, now }) {
  return (
    <ul className="events">
      {events.map(([type, name, detail, time], i) => {
        const [Icon, color] = eventTypes[type]
        const date = new Date(time)
        const mins = Math.max(0, Math.floor((now - date) / 60000))
        const ago =
          mins < 1
            ? now - date < 3000
              ? 'Just now'
              : Math.floor((now - date) / 1000) + 's ago'
            : mins < 60
              ? mins + 'm ago'
              : mins < 1440
                ? Math.floor(mins / 60) + 'h ago'
                : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
        return (
          <li key={[type, detail, time, i].join('-')}>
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
  const demo = useDemo()
  const now = demo ? new Date(demo.now) : new Date()
  const offline = sources.every((feed) => !feed.rows && feed.error)
  const failed = sources.some((feed) => feed.error)
  const connecting = sources.every((feed) => !feed.rows && !feed.error)
  const events = activityFeed(classes.rows, loans.rows, scans.rows, radar.rows)
  const retry = () => sources.forEach((feed) => feed.refresh())
  const seats = demo && seatCounts(demo.seating)
  const services = [
    [
      'book',
      'Library',
      '/library',
      seats
        ? `${seats.inside} inside · ${seats.empty} empty seats`
        : loans.rows && activeLoans(loans.rows).length + ' on loan',
    ],
    [
      'ble',
      'Attendance',
      '/attendance',
      radar.rows && radar.rows.length + (demo ? ' devices detected' : ' BLE detections in 1h'),
    ],
    [
      'payment',
      'Canteen',
      '/canteen',
      demo ? demo.payments.filter((row) => row.status === 'GRANTED').length + ' payments' : 'Payments',
    ],
  ]
  return (
    <div className="dashboard">
      <section className="hero" data-enter>
        <img
          className="campus-art"
          src="/sit-pune.jpg"
          alt="Symbiosis Institute of Technology, Pune entrance"
          fetchPriority="high"
        />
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
          <h1>SIT Pune</h1>
          <p className="campus-name">Symbiosis Institute of Technology</p>
          <div className="flex gap-3">
            <Link className="btn primary" to="/attendance">
              {demo?.active ? (
                <>
                  <Radio size={18} />
                  Classroom radar
                </>
              ) : (
                <>
                  <Plus size={18} />
                  New session
                </>
              )}
            </Link>
            <Link className="btn" to="/attendance-logs">
              <History size={17} />
              View logs
            </Link>
          </div>
        </div>
      </section>

      {failed && (
        <div className="row-between feed-notice" role="status">
          <p>{offline ? 'Campus server unavailable.' : 'Some campus records may be out of date.'}</p>
          <button className="text-action" onClick={retry}>
            <RefreshCw size={15} />
            Retry
          </button>
        </div>
      )}
      {connecting && (
        <p className="empty" role="status">
          Connecting…
        </p>
      )}
      {!connecting && (
        <div className={offline ? 'offline' : 'details-grid'}>
          {!offline && <Trends sessions={classes.rows} now={now} />}
          <div className="service-column">
            <section className="card" data-enter>
              <div className="row-between">
                <h2>Campus services</h2>
                {!demo && sources.every((feed) => feed.rows && !feed.error) && (
                  <span className="status online">Live data</span>
                )}
              </div>
              <div className="service-list">
                {services.map(([type, name, path, detail]) => {
                  const [Icon, color] = eventTypes[type]
                  return (
                    <Link key={type} to={path}>
                      <span className={'tile ' + color}>
                        <Icon size={18} />
                      </span>
                      <b>{name}</b>
                      <small>{detail}</small>
                      <ArrowRight size={15} />
                    </Link>
                  )
                })}
              </div>
            </section>
            {!offline && (
              <section className="card activity" data-enter>
                <div className="row-between">
                  <h2>Recent activity</h2>
                  {events.length > 0 && (
                    <button className="text-action" onClick={() => setShowAll(true)}>
                      View all <ArrowRight size={15} />
                    </button>
                  )}
                </div>
                <Activity events={events.slice(0, 3)} now={now} />
              </section>
            )}
          </div>
        </div>
      )}
      {showAll && (
        <Dialog title="Recent activity" onDismiss={() => setShowAll(false)}>
          <Activity events={events} now={now} />
        </Dialog>
      )}
    </div>
  )
}
