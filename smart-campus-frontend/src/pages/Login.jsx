import { demoMode } from '../demo'
import { useState } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import API_BASE from '../api'

export default function Login() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  async function signIn(e) {
    e.preventDefault()
    if (demoMode) return
    setBusy(true)
    setError('')
    try {
      const { data } = await axios.post(
        API_BASE + '/api/auth/login',
        Object.fromEntries(new FormData(e.currentTarget)),
        { timeout: 15000 },
      )
      if (!data.token) throw new Error()
      localStorage.setItem('token', data.token)
      localStorage.setItem('role', data.user?.role || data.role || 'admin')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.response?.data?.msg || 'Sign-in failed. Check your connection and try again.')
      setBusy(false)
    }
  }
  return (
    <div className="min-h-screen grid place-items-center p-4">
      <div className="card max-w-md w-full !p-0 overflow-hidden">
        <img src="/sit-pune.jpg" alt="Symbiosis Institute of Technology, Pune" />
        <form className="p-6 sm:p-8 space-y-5 form-grid" onSubmit={signIn}>
          <h1 className="flex gap-2 items-center text-2xl">
            <img src="/espressif.svg" width="32" alt="" />
            Identa
          </h1>
          {demoMode ? (
            <>
              <p>Symbiosis Institute of Technology, Pune</p>
              <button
                className="btn primary w-full"
                type="button"
                onClick={() => navigate('/dashboard', { replace: true })}
              >
                Open campus demo
              </button>
            </>
          ) : (
            <>
              <p>Demo environment. Use test credentials only.</p>
              <label>
                Email
                <input className="field" type="email" name="email" autoComplete="username" required />
              </label>
              <label>
                Password
                <input
                  className="field"
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  required
                />
              </label>
              {error && <p role="alert">{error}</p>}
              <button className="btn primary w-full" disabled={busy}>
                {busy ? 'Signing in…' : 'Sign in'}
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  )
}
