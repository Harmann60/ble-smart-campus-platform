import { useDemo, stepDemo, toggleDemo, demoMode } from '../demo'
import { createElement, useEffect, useState } from 'react'
import { NavLink, Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutGrid,
  Coffee,
  BookOpen,
  CalendarCheck,
  LogOut,
  FileText,
  History,
  Trophy,
  PanelLeft,
  Pause,
  Play,
  StepForward,
  Search,
  ChevronDown,
  Sun,
  Moon,
  Flower2,
  CircleHelp,
  ArrowUpRight,
  Menu,
  Check,
} from 'lucide-react'
import { useTheme } from '../context/themeContext'
import Dialog from './Dialog'
import useMotion from './useMotion'

const groups = {
  Workspace: [
    ['/dashboard', 'Dashboard', LayoutGrid],
    ['/attendance', 'Attendance', CalendarCheck],
    ['/quiz', 'Quiz results', Trophy],
  ],
  'Campus services': [
    ['/library', 'Library', BookOpen],
    ['/canteen', 'Canteen', Coffee],
  ],
  Records: [
    ['/attendance-logs', 'Attendance logs', FileText],
    ['/library-logs', 'Library logs', History],
  ],
}
const pages = Object.values(groups).flat()
const themes = [
  ['helsinki', 'Light', Sun],
  ['london', 'Dark', Moon],
  ['tokyo', 'Pastel', Flower2],
]

function PageSearch({ close }) {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const items = pages.filter(([, name]) => name.toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <Dialog title="Find a page" onDismiss={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (items.length) {
            navigate(items[0][0])
            close()
          }
        }}
      >
        <input
          autoFocus
          className="field"
          type="search"
          aria-label="Search pages"
          placeholder="Search pages…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </form>
      <div className="link-list">
        {items.map(([path, name, Icon]) => (
          <Link key={path} to={path} onClick={close}>
            {createElement(Icon, { size: 18 })}
            {name}
            <ArrowUpRight className="ml-auto" size={16} />
          </Link>
        ))}
        {!items.length && <p>No matching pages.</p>}
      </div>
    </Dialog>
  )
}

function DemoControls() {
  const demo = useDemo()
  if (!demo) return null
  return (
    <div className="demo-controls">
      <button
        className="demo-button"
        onClick={toggleDemo}
        aria-label={demo.paused ? 'Resume demo' : 'Pause demo'}
        title={demo.paused ? 'Resume demo' : 'Pause demo'}
      >
        <span className={'status ' + (demo.paused ? '' : 'online')}>
          {demo.paused ? 'Paused' : 'Demo'}
        </span>
        {demo.paused ? <Play size={15} /> : <Pause size={15} />}
      </button>
      {demo.paused && (
        <button aria-label="Next event" title="Next event" className="icon-btn" onClick={stepDemo}>
          <StepForward size={16} />
        </button>
      )}
    </div>
  )
}

export default function Sidebar() {
  const { pathname } = useLocation()
  const { theme, changeTheme } = useTheme()
  const [collapsed, setCollapsed] = useState(false)
  const [panel, setPanel] = useState('')
  const close = () => setPanel('')
  const title = pages.find(([path]) => path === pathname)?.[1]
  const role = demoMode ? 'Admin' : localStorage.getItem('role') || 'Admin'
  useMotion(pathname)

  useEffect(() => {
    document.title = title + ' · Identa'
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (!document.querySelector('dialog[open]')) setPanel('search')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [title])

  const navigation = (
    <>
      <nav aria-label="Campus">
        {Object.entries(groups).map(([group, items]) => (
          <section key={group}>
            <h2>{group}</h2>
            {items.map(([path, name, Icon]) => (
              <NavLink key={path} to={path} onClick={close} title={name} aria-label={name}>
                {createElement(Icon, { size: 19 })}
                <span>{name}</span>
              </NavLink>
            ))}
          </section>
        ))}
      </nav>
      <div className="nav-foot">
        <button className="guide" onClick={() => setPanel('help')} aria-label="Quick guide">
          <CircleHelp size={19} />
          <span>Quick guide</span>
        </button>
        <div className="themes" role="group" aria-label="Appearance">
          {themes.map(([key, label, Icon]) => (
            <button
              key={key}
              title={label}
              aria-label={label}
              aria-pressed={key === theme}
              onClick={() => changeTheme(key)}
            >
              {createElement(Icon, { size: 17 })}
            </button>
          ))}
        </div>
      </div>
    </>
  )
  return (
    <div className={collapsed ? 'shell compact' : 'shell'}>
      <aside className="sidebar" data-lenis-prevent>
        <Link className="brand" to="/dashboard" aria-label="Identa home">
          <img src="/espressif.svg" alt="" />
          <span>Identa</span>
        </Link>
        {navigation}
      </aside>
      <header className="topbar">
        <button
          className="icon-btn desktop-toggle"
          aria-label="Toggle sidebar"
          aria-expanded={!collapsed}
          onClick={() => setCollapsed(!collapsed)}
        >
          <PanelLeft size={20} />
        </button>
        <button
          className="icon-btn mobile-toggle"
          aria-label="Open navigation"
          onClick={() => setPanel('nav')}
        >
          <Menu size={22} />
        </button>
        <span className="bar-divider" />
        <strong>{title}</strong>
        <Link className="mobile-brand" to="/dashboard">
          <img src="/espressif.svg" alt="" />
          Identa
        </Link>
        <DemoControls />
        <button className="search-btn" aria-label="Search pages" onClick={() => setPanel('search')}>
          <Search size={17} />
          <span>Search pages…</span>
          <kbd>Ctrl K</kbd>
        </button>
        <span className="bar-divider" />
        <button
          className="account"
          onClick={() => setPanel('account')}
          aria-label="Account and appearance"
        >
          <span className="avatar">{role.slice(0, 2).toUpperCase()}</span>
          <span className="capitalize">{role}</span>
          <ChevronDown size={15} />
        </button>
      </header>
      <main>
        <Outlet />
      </main>
      {panel === 'nav' && (
        <Dialog className="drawer" title="Identa" onDismiss={close}>
          {navigation}
        </Dialog>
      )}
      {panel === 'search' && <PageSearch close={close} />}
      {panel === 'account' && (
        <Dialog title="Account" onDismiss={close}>
          <div className="flex gap-3 items-center capitalize">
            <span className="avatar">{role.slice(0, 2).toUpperCase()}</span>
            {role}
          </div>
          <h3>Appearance</h3>
          <div className="link-list">
            {themes.map(([key, label, Icon]) => (
              <button key={key} onClick={() => changeTheme(key)} aria-pressed={key === theme}>
                {createElement(Icon, { size: 18 })}
                {label}
                {key === theme && <Check className="ml-auto" size={17} />}
              </button>
            ))}
          </div>
          <button
            className="btn"
            onClick={() => {
              if (!demoMode) {
                localStorage.removeItem('token')
                localStorage.removeItem('role')
              }
              window.location.assign('/login')
            }}
          >
            <LogOut size={17} />
            Sign out
          </button>
        </Dialog>
      )}
      {panel === 'help' && (
        <Dialog title="Quick guide" onDismiss={close}>
          <section>
            {demoMode && (
              <>
                <h3>Campus demo</h3>
                <p>
                  Pause the demo in the top bar, then use Next event to advance one step. Reload the page
                  to restart with fresh data.
                </p>
              </>
            )}
            <h3>Take attendance</h3>
            <p>
              Open Attendance, choose your class and start a session. Review detected students, make any
              corrections and save before stopping.
            </p>
          </section>
          <section>
            <h3>Review records</h3>
            <p>
              Open Attendance logs to check a roster, or Library logs to search for a student or book and
              clear paid fines.
            </p>
          </section>
          <section>
            <h3>Move between pages</h3>
            <p>
              Press Ctrl or ⌘ + K to search, then Enter to open the first match. Escape closes a dialog.
            </p>
          </section>
        </Dialog>
      )}
    </div>
  )
}
