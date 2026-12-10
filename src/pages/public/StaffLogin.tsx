import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Eye, EyeOff, ShieldAlert, ShieldCheck } from 'lucide-react'
import { BackendNotice, Button, Card, Field, PageHeader, inputCls } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'

export default function StaffLogin() {
  const { backendConfigured, signIn, signOut, user, role, loading } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [justSignedIn, setJustSignedIn] = useState(false)
  const [staffOnly, setStaffOnly] = useState(false)

  const roleRef = useRef(role)
  roleRef.current = role

  // Already signed in as staff? Send them to their dashboard.
  useEffect(() => {
    if (!loading && user && !justSignedIn && role === 'officer') {
      navigate('/officer', { replace: true })
    } else if (!loading && user && !justSignedIn && role === 'admin') {
      navigate('/admin', { replace: true })
    }
  }, [loading, user, role, justSignedIn, navigate])

  // After a fresh sign-in, wait briefly for the profile/role to load.
  // Officers go to /officer, admins to /admin. A student account is signed
  // straight back out — this portal is for admission staff only.
  useEffect(() => {
    if (!justSignedIn || !user) return
    if (role === 'officer') {
      navigate('/officer', { replace: true })
      return
    }
    if (role === 'admin') {
      navigate('/admin', { replace: true })
      return
    }
    if (role === 'student') {
      void signOut().then(() => {
        setJustSignedIn(false)
        setStaffOnly(true)
        setError('This portal is for admission staff only. Please sign in with a staff account, or use the student sign-in.')
      })
      return
    }
    const t = setTimeout(() => {
      const r = roleRef.current
      if (r === 'officer') navigate('/officer', { replace: true })
      else if (r === 'admin') navigate('/admin', { replace: true })
      else if (r === 'student') {
        void signOut().then(() => {
          setJustSignedIn(false)
          setStaffOnly(true)
          setError('This portal is for admission staff only. Please sign in with a staff account, or use the student sign-in.')
        })
      } else {
        setJustSignedIn(false)
        setError('We could not load your staff profile. Please try signing in again.')
      }
    // Safety net only: the role normally arrives well before this fires
    // (AuthContext holds loading until the profile is fetched). 8000ms so a
    // slow profile fetch is never pre-empted.
    }, 8000)
    return () => clearTimeout(t)
  }, [justSignedIn, user, role, navigate, signOut])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setStaffOnly(false)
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

  const alreadyStudent = !loading && !!user && role === 'student' && !justSignedIn

  return (
    <div className="mx-auto max-w-md pb-16">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <PageHeader
          title="Staff sign in"
          subtitle="Admission officers and administrators — sign in to review applications and manage admissions."
        />
      </motion.div>

      {!backendConfigured ? (
        <BackendNotice context="staff sign-in" />
      ) : (
        <Card>
          <p className="mb-4 flex items-start gap-2 rounded-xl bg-brand-light px-3.5 py-2.5 text-sm text-gray-700">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" />
            <span>
              Staff accounts are created by an administrator. If you are a student, please use the{' '}
              <Link to="/login" className="font-semibold text-brand-deep underline">
                student sign-in
              </Link>
              .
            </span>
          </p>
          {alreadyStudent && (
            <p className="mb-4 flex items-start gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-error">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              You are signed in as a student. This portal is for admission staff only.
            </p>
          )}
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <Field label="Staff email" required>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="officer@reva.edu.in"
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
                {staffOnly && (
                  <>
                    {' '}
                    <Link to="/login" className="underline">
                      Go to student sign-in
                    </Link>
                  </>
                )}
              </p>
            )}
            <Button type="submit" disabled={submitting} className="w-full">
              <ShieldCheck className="h-4 w-4" />
              {submitting ? 'Signing in…' : 'Sign in as staff'}
            </Button>
          </form>
          {alreadyStudent && (
            <div className="mt-4 flex flex-wrap gap-3">
              <Button to="/student" variant="outline">
                Go to student portal
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  void signOut()
                }}
              >
                Sign out
              </Button>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}
