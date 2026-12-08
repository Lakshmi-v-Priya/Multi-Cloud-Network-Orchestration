
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Cloud,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ArrowRight,
  LoaderCircle,
  ShieldCheck,
} from 'lucide-react'

import useAuth from '../../context/useAuth'

const GOOGLE_SCRIPT_URL = 'https://accounts.google.com/gsi/client'

function Login() {
  const navigate = useNavigate()
  const location = useLocation()

  const { login, googleLogin, isLoading } = useAuth()

  const googleButtonRef = useRef(null)

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [googleLoading, setGoogleLoading] = useState(false)

  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

  const destination =
    location.state?.from?.pathname || '/dashboard'

  // Normal username/email and password login.
  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!identifier.trim() || !password) {
      setError('Please enter your username/email and password.')
      return
    }

    try {
      await login(identifier.trim(), password)

      navigate(destination, { replace: true })
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to sign in. Please check your credentials.'
      )
    }
  }

  // Google authentication callback.
  const handleGoogleCredential = async (response) => {
    setError('')

    if (!response?.credential) {
      setError('Google authentication did not return a valid credential.')
      return
    }

    setGoogleLoading(true)

    try {
      await googleLogin(response.credential)

      navigate(destination, { replace: true })
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Google sign-in failed. Please try again.'
      )
    } finally {
      setGoogleLoading(false)
    }
  }

  // Load Google Identity Services and render its official button.
  useEffect(() => {
    if (!googleClientId) {
      return
    }

    let cancelled = false
    let script = document.querySelector(
      `script[src="${GOOGLE_SCRIPT_URL}"]`
    )

    const initializeGoogle = () => {
      if (cancelled || !window.google?.accounts?.id) {
        return
      }

      if (!googleButtonRef.current) {
        return
      }

      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: handleGoogleCredential,
      })

      googleButtonRef.current.innerHTML = ''

      window.google.accounts.id.renderButton(
        googleButtonRef.current,
        {
          theme: 'outline',
          size: 'large',
          shape: 'rectangular',
          text: 'continue_with',
          width: 340,
          logo_alignment: 'left',
        }
      )
    }

    const handleScriptError = () => {
      if (!cancelled) {
        setError(
          'Unable to load Google Sign-In. Check your internet connection and try again.'
        )
      }
    }

    if (window.google?.accounts?.id) {
      initializeGoogle()
    } else if (script) {
      script.addEventListener('load', initializeGoogle)
      script.addEventListener('error', handleScriptError)
    } else {
      script = document.createElement('script')
      script.src = GOOGLE_SCRIPT_URL
      script.async = true
      script.defer = true
      script.onload = initializeGoogle
      script.onerror = handleScriptError

      document.head.appendChild(script)
    }

    return () => {
      cancelled = true

      if (script) {
        script.removeEventListener('load', initializeGoogle)
        script.removeEventListener('error', handleScriptError)
      }
    }
  }, [googleClientId])

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080D1D] px-4 py-10 text-white">

      {/* Background effects */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-blue-600/20 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-purple-600/20 blur-[120px]" />

      <section className="relative z-10 w-full max-w-md">

        {/* Brand */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-300/20 bg-gradient-to-br from-blue-500 to-indigo-700 shadow-xl shadow-blue-900/40">
            <Cloud size={34} className="text-white" />
          </div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            MultiCloud Orchestrator
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Intelligent, cost-aware multi-cloud infrastructure
          </p>
        </div>

        {/* Login card */}
        <div className="rounded-2xl border border-indigo-300/15 bg-[#111A33]/90 p-7 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-9">

          <div className="mb-7">
            <h2 className="text-xl font-semibold">
              Welcome back
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Sign in to access your cloud platform.
            </p>
          </div>

          {/* Username and password login */}
          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Username / Email */}
            <div>
              <label
                htmlFor="identifier"
                className="mb-2 block text-sm font-medium text-slate-200"
              >
                Username or Email
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-indigo-300/20 bg-[#0B1227] px-4 transition focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-400/20">
                <Mail size={18} className="shrink-0 text-cyan-300" />

                <input
                  id="identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(event) => setIdentifier(event.target.value)}
                  placeholder="Enter username or email"
                  className="w-full bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-slate-500"
                  disabled={isLoading || googleLoading}
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-slate-200"
              >
                Password
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-indigo-300/20 bg-[#0B1227] px-4 transition focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-400/20">
                <LockKeyhole size={18} className="shrink-0 text-cyan-300" />

                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-slate-500"
                  disabled={isLoading || googleLoading}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                  className="text-slate-400 transition hover:text-cyan-300"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  disabled={isLoading || googleLoading}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-300"
              >
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading || googleLoading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-900/30 transition hover:from-blue-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="my-6 flex items-center gap-4">
            <div className="h-px flex-1 bg-indigo-300/15" />

            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Or continue with
            </span>

            <div className="h-px flex-1 bg-indigo-300/15" />
          </div>

          {/* Google Sign-In */}
          <div className="flex min-h-11 w-full justify-center">
            {googleClientId ? (
              <div
                ref={googleButtonRef}
                className={
                  googleLoading
                    ? 'pointer-events-none opacity-50'
                    : ''
                }
              />
            ) : (
              <p className="text-sm text-red-300">
                Google Sign-In configuration is missing.
              </p>
            )}
          </div>

          {googleLoading && (
            <div className="mt-3 flex items-center justify-center gap-2 text-sm text-cyan-300">
              <LoaderCircle size={16} className="animate-spin" />
              Signing in with Google...
            </div>
          )}

          {/* Security */}
          <div className="mt-7 flex items-center justify-center gap-2 border-t border-indigo-300/10 pt-5 text-xs text-slate-400">
            <ShieldCheck size={16} className="text-emerald-400" />
            Secure authenticated access
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          LLM-Driven Cost-Aware Intent-Based Multi-Cloud Network Orchestration
        </p>
      </section>
    </main>
  )
}

export default Login
