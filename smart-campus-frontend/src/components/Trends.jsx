import { useLayoutEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import gsap from 'gsap'
import { dayOffset } from '../overview'

// Horizontal tangents at the observations avoid overshooting the measured rates.
// Missing days break the line instead of implying zero attendance.
function curve(values, fill = false) {
  let path = ''
  let start = 0
  const x = (i) => (i * 600) / (values.length - 1)
  values.forEach((value, i) => {
    if (value == null) return
    if (values[i - 1] == null) start = i
    const y = 100 - value
    const mid = (x(i - 1) + x(i)) / 2
    path +=
      values[i - 1] == null ? `M${x(i)} ${y}` : `C${mid} ${100 - values[i - 1]} ${mid} ${y} ${x(i)} ${y}`
    if (fill && values[i + 1] == null) path += `V100 H${x(start)} Z`
  })
  return path
}

export function Sparkline({ values, id }) {
  if (!values || values.filter((v) => v != null).length < 2) return null
  const valid = values.filter((v) => v != null)
  const min = Math.min(...valid)
  const range = Math.max(...valid) - min
  const data = values.map((v) => (v == null ? null : range ? 15 + ((v - min) * 75) / range : 50))
  return (
    <svg viewBox="0 0 600 100" preserveAspectRatio="none" className="spark" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".25" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={curve(data, true)} fill={'url(#' + id + ')'} />
      <path
        d={curve(data)}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

const percent = (n) => (n == null ? '—' : Number(n.toFixed(1)) + '%')
export default function Trends({ series, now }) {
  const [days, setDays] = useState(7)
  const [selected, select] = useState(null)
  const plot = useRef(null)
  const current = series.slice(-days)
  const previous = series.slice(-2 * days, -days)
  const hasData = [...current, ...previous].some((v) => v != null)
  useLayoutEffect(() => {
    if (!hasData) return
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(
        plot.current,
        { clipPath: 'inset(-10px 100% -10px -10px)' },
        {
          clipPath: 'inset(-10px -10px -10px -10px)',
          duration: 0.85,
          ease: 'power2.out',
          clearProps: 'clipPath',
        },
      )
    })
    return () => mm.revert()
  }, [days, hasData])
  return (
    <section className="card chart" data-enter>
      <div className="row-between">
        <h2>Attendance trends</h2>
        <label className="period">
          <select
            aria-label="Chart period"
            value={days}
            onChange={(e) => {
              select(null)
              setDays(Number(e.target.value))
            }}
          >
            {[7, 14, 30].map((n) => (
              <option key={n} value={n}>
                Last {n} days
              </option>
            ))}
          </select>
          <ChevronDown size={14} />
        </label>
      </div>
      <div className="legend">
        <span>Attendance</span>
        <span>Previous period</span>
      </div>
      {hasData ? (
        <div className="plot" onMouseLeave={() => select(null)}>
          {[100, 75, 50, 25, 0].map((n) => (
            <div className="gridline" key={n} style={{ top: 100 - n + '%' }}>
              <span>{n}%</span>
            </div>
          ))}
          <div ref={plot} className="absolute inset-0">
            <svg
              viewBox="0 0 600 100"
              preserveAspectRatio="none"
              width="100%"
              height="100%"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="area" x2="0" y2="1">
                  <stop stopColor="var(--accent)" stopOpacity=".23" />
                  <stop offset="1" stopColor="var(--accent)" stopOpacity=".01" />
                </linearGradient>
              </defs>
              <path fill="url(#area)" d={curve(current, true)} />
              <path
                d={curve(previous)}
                stroke="var(--teal)"
                strokeDasharray="5 5"
                fill="none"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d={curve(current)}
                stroke="var(--accent)"
                fill="none"
                strokeWidth="2.8"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            {current.map((value, i) => {
              const date = dayOffset(now, i - days + 1)
              const label = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
              const tick = days === 7 ? date.toLocaleDateString('en-US', { weekday: 'short' }) : label
              return (
                <button
                  key={i}
                  className="point"
                  aria-label={
                    label + ', attendance ' + percent(value) + ', previous ' + percent(previous[i])
                  }
                  style={{ left: (100 * i) / (days - 1) + '%', width: 100 / (days - 1) + '%' }}
                  onMouseEnter={() => select(i)}
                  onFocus={() => select(i)}
                  onBlur={() => select(null)}
                  onClick={() => select(i)}
                >
                  {value != null && <i style={{ top: 100 - value + '%' }} />}
                  {previous[i] != null && previous[i - 1] == null && previous[i + 1] == null && (
                    <i className="prior" style={{ top: 100 - previous[i] + '%' }} />
                  )}
                  {(days === 7 || i % Math.ceil(days / 5) === 0) && <span>{tick}</span>}
                </button>
              )
            })}
          </div>
          {selected != null && (
            <div
              className="tip"
              style={{
                left: Math.max(0, Math.min(100, (100 * selected) / (days - 1))) + '%',
                transform: 'translateX(-' + (100 * selected) / (days - 1) + '%)',
              }}
            >
              <b>
                {dayOffset(now, selected - days + 1).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                })}
              </b>
              <div>Attendance {percent(current[selected])}</div>
              <div>Previous {percent(previous[selected])}</div>
            </div>
          )}
        </div>
      ) : (
        <p className="empty">No attendance recorded for these dates.</p>
      )}
    </section>
  )
}
