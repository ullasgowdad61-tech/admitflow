import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle2, Eye, EyeOff, Mail, UserPlus } from 'lucide-react'
import { BackendNotice, Button, Card, Field, PageHeader, inputCls } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'

export default function Register() {
  const { backendConfigured, signUp, user, role, loading } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [needsConfirmation, setNeedsConfirmation] = useState(false)
  const [justSignedUp, setJustSignedUp] = useState(false)

  const roleRef = useRef(role)
  roleRef.current = role

  // Already signed in? Send the user to their dashboard.
  useEffect(() => {
    if (!loading && user && !justSignedUp) {
      navigate(
        role === 'officer' ? '/officer' : role === 'admin' ? '/admin' : '/student',
        { replace: true },
      )
    }
  }, [loading, user, role, justSignedUp, navigate])

  // Signed up without email confirmation (session created immediately)?
  // Then the profile may still be loading — wait briefly for the role.
  useEffect(() => {
    if (!justSignedUp || !user) return
    if (role) {
      navigate(
        role === 'officer' ? '/officer' : role === 'admin' ? '/admin' : '/student',
        { replace: true },
      )
      return
    }
    const t = setTimeout(() => {
      const r = roleRef.current
      navigate(r === 'officer' ? '/officer' : r === 'admin' ? '/admin' : '/student', {
        replace: true,
      })
    }, 2500)
    return () => clearTimeout(t)
  }, [justSignedUp, user, role, navigate])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    const cleanEmail = email.trim()
    const cleanPhone = phone.replace(/[\s-]/g, '')
    if (!fullName.trim()) return setError('Please enter your full name.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail))
      return setError('Please enter a valid email address.')
    if (!/^[6-9]\d{9}$/.test(cleanPhone))
      return setError('Please enter a valid 10-digit Indian mobile number.')
    if (password.length < 8)
      return setError('Password must be at least 8 characters long.')
    if (password !== confirmPassword) return setError('Passwords do not match.')
    setSubmitting(true)
    try {
      const { error: signUpError, needsConfirmation: needs } = await signUp(
        cleanEmail,
        password,
        fullName.trim(),
        cleanPhone,
      )
      if (signUpError) {
        setError(signUpError)
        return
      }
      if (needs) {
        setNeedsConfirmation(true)
      } else {
        setJustSignedUp(true)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl pb-16">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <PageHeader
          title="Create your student account"
          subtitle="Register to start your application for Admissions 2026–27."
        />
      </motion.div>

      {!backendConfigured ? (
        <BackendNotice context="student registration" />
      ) : needsConfirmation ? (
        <Card className="text-center">
          <Mail className="mx-auto h-12 w-12 text-brand-deep" />
          <h2 className="mt-3 text-lg font-bold text-navy">Check your email to verify</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-gray-600">
            We sent a verification email to <strong className="text-navy">{email.trim()}</strong>.
            Open it and confirm your email address, then sign in to start your application.
          </p>
          <p className="mt-2 text-sm text-gray-600">
            Didn&apos;t get it? Check your spam folder, then try registering again.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Button to="/login">Go to sign in</Button>
            <Button
              variant="outline"
              onClick={() => {
                setNeedsConfirmation(false)
                setPassword('')
                setConfirmPassword('')
              }}
            >
              Back to the form
            </Button>
          </div>
        </Card>
      ) : (
        <Card>
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <Field label="Full name" required>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="As on your marks card"
                autoComplete="name"
                disabled={submitting}
                className={inputCls}
              />
            </Field>
            <Field label="Email" required hint="Your verification email and application updates go here.">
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
            <Field label="Phone (mobile)" required hint="10-digit Indian mobile number.">
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="98XXXXXXXX"
                autoComplete="tel"
                disabled={submitting}
                className={inputCls}
              />
            </Field>
            <Field label="Password" required hint="At least 8 characters.">
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a password"
                  autoComplete="new-password"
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
            <Field label="Confirm password" required>
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat your password"
                autoComplete="new-password"
                disabled={submitting}
                className={inputCls}
              />
            </Field>
            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-error">
                {error}
              </p>
            )}
            <Button type="submit" disabled={submitting} className="w-full">
              <UserPlus className="h-4 w-4" />
              {submitting ? 'Creating your account…' : 'Create account'}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-gray-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-brand-deep underline">
              Sign in
            </Link>
          </p>
          <p className="mt-2 flex items-start gap-1.5 text-xs text-gray-500">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
            Staff accounts (officers and administrators) are created by an administrator — they
            cannot self-register here. Staff sign in at the{' '}
            <Link to="/staff-login" className="font-semibold text-brand-deep underline">
              staff portal
            </Link>
            .
          </p>
        </Card>
      )}
    </div>
  )
}
