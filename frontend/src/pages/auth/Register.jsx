
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Cloud,
  User,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  ShieldCheck,
} from 'lucide-react'

import useAuth from '../../context/useAuth'

function Register() {
  const navigate = useNavigate()
  const { register, isLoading } = useAuth()

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!username.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Please complete all fields.')
      return
    }

    if (username.trim().length < 3) {
      setError('Username must contain at least 3 characters.')
      return
    }

    if (password.length < 12) {
      setError('Password must contain at least 12 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    try {
      setIsSubmitting(true)

      await register(username.trim(), email.trim(), password)

      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to create your account. Please try again.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const isBusy = isLoading || isSubmitting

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

        {/* Registration card */}
        <div className="rounded-2xl border border-indigo-300/15 bg-[#111A33]/90 p-7 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-9">
          <div className="mb-7">
            <h2 className="text-xl font-semibold">
              Create your account
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Register to access your multi-cloud platform.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username */}
            <div>
              <label htmlFor="username" className="mb-2 block text-sm font-medium text-slate-200">
                Username
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-indigo-300/20 bg-[#0B1227] px-4 transition focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-400/20">
                <User size={18} className="shrink-0 text-cyan-300" />

                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="Choose a username"
                  minLength={3}
                  maxLength={50}
                  className="w-full bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-slate-500"
                  disabled={isBusy}
                  required
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-200">
                Email address
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-indigo-300/20 bg-[#0B1227] px-4 transition focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-400/20">
                <Mail size={18} className="shrink-0 text-cyan-300" />

                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter your email"
                  maxLength={255}
                  className="w-full bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-slate-500"
                  disabled={isBusy}
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-200">
                Password
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-indigo-300/20 bg-[#0B1227] px-4 transition focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-400/20">
                <LockKeyhole size={18} className="shrink-0 text-cyan-300" />

                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 12 characters"
                  minLength={12}
                  maxLength={128}
                  className="w-full bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-slate-500"
                  disabled={isBusy}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                  className="text-slate-400 transition hover:text-cyan-300"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  disabled={isBusy}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>

              <p className="mt-2 text-xs text-slate-500">
                Use at least 12 characters.
              </p>
            </div>

            {/* Confirm password */}
            <div>
              <label htmlFor="confirmPassword" className="mb-2 block text-sm font-medium text-slate-200">
                Confirm password
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-indigo-300/20 bg-[#0B1227] px-4 transition focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-400/20">
                <LockKeyhole size={18} className="shrink-0 text-cyan-300" />

                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Re-enter your password"
                  maxLength={128}
                  className="w-full bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-slate-500"
                  disabled={isBusy}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((previous) => !previous)}
                  className="text-slate-400 transition hover:text-cyan-300"
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  disabled={isBusy}
                >
                  {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            {/* Default role information */}
            <div className="rounded-lg border border-cyan-400/15 bg-cyan-400/5 px-4 py-3 text-xs text-slate-300">
              <ShieldCheck size={15} className="mr-2 inline text-cyan-300" />
              New accounts receive the Viewer role by default.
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
              disabled={isBusy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-900/30 transition hover:from-blue-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isBusy ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  Creating account...
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {/* Login link */}
          <div className="mt-6 text-center text-sm text-slate-400">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-cyan-300 transition hover:text-cyan-200"
            >
              Sign in
            </Link>
          </div>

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

export default Register
