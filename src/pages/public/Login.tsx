import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Eye, EyeOff, LogIn } from 'lucide-react'
import { BackendNotice, Button, Card, Field, PageHeader, inputCls } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'

export default function Login() {
  const { backendConfigured, signIn, user, role, loading } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [justSignedIn, setJustSignedIn] = useState(false)

  const roleRef = useRef(role)
  roleRef.current = role

  // Already signed in? Send the user to their dashboard.
  useEffect(() => {
    if (!loading && user && !justSignedIn) {
      navigate(
        role === 'officer' ? '/officer' : role === 'admin' ? '/admin' : '/student',
        { replace: true },
      )
    }
  }, [loading, user, role, justSignedIn, navigate])

  // After a fresh sign-in, wait briefly for the profile/role to load, then
  // redirect by role. Students go to /student; staff go to their dashboards.
  useEffect(() => {
    if (!justSignedIn || !user) return
    if (role) {
      navigate(
        role === 'officer' ? '/officer' : role === 'admin' ? '/admin' : '/student',
        { replace: true },
      )
      return
    }
    // Safety net only: the role normally arrives well before this fires
    // (AuthContext holds loading until the profile is fetched). 8000ms so a
    // slow profile fetch is never pre-empted by a default /student redirect.
    const t = setTimeout(() => {
      const r = roleRef.current
      navigate(r === 'officer' ? '/officer' : r === 'admin' ? '/admin' : '/student', {
        replace: true,
      })
    }, 8000)
    return () => clearTimeout(t)
  }, [justSignedIn, user, role, navigate])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    const cleanEmail = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail))
      return setError('Please enter a valid email address.')
    if (!password) return setError('Please enter your password.')
    setSubmitting(true)
    try {
      const { error: signInError } = await signIn(cleanEmail, password)
      if (signInError) {
        setError(signInError)
        return
      }
      setJustSignedIn(true)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-md pb-16">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <PageHeader
          title="Student sign in"
          subtitle="Sign in to continue your application or track its status."
        />
      </motion.div>

      {!backendConfigured ? (
        <BackendNotice context="student sign-in" />
      ) : (
        <Card>
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <Field label="Email" required>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                disabled={submitting}
                className={inputCls}
              />
            </Field>
            <Field label="Password" required>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Your password"
                  autoComplete="current-password"
                  disabled={submitting}
                  className={`${inputCls} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-navy"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-error">
                {error}
              </p>
            )}
            <Button type="submit" disabled={submitting} className="w-full">
              <LogIn className="h-4 w-4" />
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-gray-600">
            <Link to="/reset-password" className="font-semibold text-brand-deep underline">
              Forgot password?
            </Link>
          </p>
          <p className="mt-2 text-center text-sm text-gray-600">
            New here?{' '}
            <Link to="/register" className="font-semibold text-brand-deep underline">
              Create a student account
            </Link>
          </p>
          <p className="mt-2 text-center text-sm text-gray-600">
            Admission staff?{' '}
            <Link to="/staff-login" className="font-semibold text-brand-deep underline">
              Sign in at the staff portal
            </Link>
          </p>
        </Card>
      )}
    </div>
  )
}
