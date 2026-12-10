import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle2, Eye, EyeOff, KeyRound, Mail } from 'lucide-react'
import {
  BackendNotice,
  Button,
  Card,
  Field,
  PageHeader,
  Spinner,
  inputCls,
} from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { requireSupabase } from '../../lib/supabase'

/**
 * Forgot / reset password — one page, two states.
 *
 * - No session: asks for the account email and sends a reset link.
 * - Session present (user arrived via the emailed link — Supabase
 *   auto-detects the recovery session from the URL hash): asks for a
 *   new password and updates it.
 *
 * An expired or invalid link lands here with an error in the URL hash;
 * that shows a clear error and a way to request a fresh link.
 */
export default function ResetPassword() {
  const { backendConfigured, resetPassword, user, loading } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [linkError, setLinkError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const [passwordUpdated, setPasswordUpdated] = useState(false)

  // Supabase redirects an expired/invalid reset link back here with an
  // error in the URL hash (e.g. #error=access_denied&error_description=...).
  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1))
    const hashError = params.get('error_description') || params.get('error')
    if (hashError) {
      setLinkError(
        decodeURIComponent(hashError.replace(/\+/g, ' ')) ||
          'This reset link is invalid or has expired.',
      )
    }
  }, [])

  async function onRequestLink(e: FormEvent) {
    e.preventDefault()
    setError('')
    const cleanEmail = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail))
      return setError('Please enter a valid email address.')
    setSubmitting(true)
    try {
      const { error: resetError } = await resetPassword(cleanEmail)
      if (resetError) {
        setError(resetError)
        return
      }
      setEmailSent(true)
    } finally {
      setSubmitting(false)
    }
  }

  async function onSetPassword(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (password.length < 8)
      return setError('Password must be at least 8 characters long.')
    if (password !== confirmPassword) return setError('Passwords do not match.')
    setSubmitting(true)
    try {
      const client = requireSupabase()
      const { error: updateError } = await client.auth.updateUser({ password })
      if (updateError) {
        setError(updateError.message)
        return
      }
      setPasswordUpdated(true)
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
          title={user ? 'Set a new password' : 'Reset your password'}
          subtitle={
            user
              ? 'Choose a new password for your account.'
              : 'Enter the email you registered with and we will send you a reset link.'
          }
        />
      </motion.div>

      {loading ? (
        <Spinner />
      ) : !backendConfigured ? (
        <BackendNotice context="password reset" />
      ) : linkError && !user ? (
        <Card className="text-center">
          <KeyRound className="mx-auto h-12 w-12 text-error" />
          <h2 className="mt-3 text-lg font-bold text-navy">This reset link didn&apos;t work</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-gray-600">
            {linkError}
          </p>
          <p className="mt-2 text-sm text-gray-600">
            Reset links expire after a while. Request a new one below.
          </p>
          <div className="mt-5">
            <Button
              onClick={() => {
                setLinkError('')
                window.history.replaceState(null, '', window.location.pathname)
              }}
            >
              Request a new reset link
            </Button>
          </div>
        </Card>
      ) : user ? (
        passwordUpdated ? (
          <Card className="text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-success" />
            <h2 className="mt-3 text-lg font-bold text-navy">Password updated</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-gray-600">
              Your password has been changed. You can now sign in with your new password.
            </p>
            <div className="mt-5">
              <Button to="/login">Go to sign in</Button>
            </div>
          </Card>
        ) : (
          <Card>
            <form onSubmit={onSetPassword} className="space-y-4" noValidate>
              <Field label="New password" required hint="At least 8 characters.">
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a new password"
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
              <Field label="Confirm new password" required>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your new password"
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
                <KeyRound className="h-4 w-4" />
                {submitting ? 'Updating password…' : 'Update password'}
              </Button>
            </form>
            <p className="mt-4 text-center text-sm text-gray-600">
              Remembered it?{' '}
              <Link to="/login" className="font-semibold text-brand-deep underline">
                Back to sign in
              </Link>
            </p>
          </Card>
        )
      ) : emailSent ? (
        <Card className="text-center">
          <Mail className="mx-auto h-12 w-12 text-brand-deep" />
          <h2 className="mt-3 text-lg font-bold text-navy">Check your email for the reset link</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-gray-600">
            We sent a password-reset link to{' '}
            <strong className="text-navy">{email.trim()}</strong>. Open it and follow the link
            to set a new password.
          </p>
          <p className="mt-2 text-sm text-gray-600">
            Didn&apos;t get it? Check your spam folder, then try again.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Button to="/login">Go to sign in</Button>
            <Button
              variant="outline"
              onClick={() => {
                setEmailSent(false)
                setEmail('')
              }}
            >
              Send to a different email
            </Button>
          </div>
        </Card>
      ) : (
        <Card>
          <form onSubmit={onRequestLink} className="space-y-4" noValidate>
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
            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-error">
                {error}
              </p>
            )}
            <Button type="submit" disabled={submitting} className="w-full">
              <Mail className="h-4 w-4" />
              {submitting ? 'Sending reset link…' : 'Send reset link'}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-gray-600">
            Remembered it?{' '}
            <Link to="/login" className="font-semibold text-brand-deep underline">
              Back to sign in
            </Link>
          </p>
        </Card>
      )}
    </div>
  )
}
