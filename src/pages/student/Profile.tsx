import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { motion } from 'framer-motion'
import { Check, Mail, Phone, Save, ShieldCheck, User } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { requireSupabase, BackendNotConfiguredError } from '../../lib/supabase'
import { BackendNotice, Button, Card, Field, PageHeader, Spinner, inputCls } from '../../components/ui'

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function StudentProfile() {
  const { user, profile, backendConfigured, refreshProfile, loading: authLoading } = useAuth()
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName)
      setPhone(profile.phone)
    }
  }, [profile])

  if (!backendConfigured) {
    return (
      <div>
        <PageHeader
          title="My Profile"
          subtitle="Your student account details."
        />
        <BackendNotice context="your profile" />
      </div>
    )
  }

  if (authLoading || !user) return <Spinner />

  const onSave = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setMessage(null)
    const name = fullName.trim()
    if (!name) {
      setError('Full name cannot be empty.')
      return
    }
    if (phone && !/^[6-9]\d{9}$/.test(phone.replace(/\s/g, ''))) {
      setError('Phone must be a valid 10-digit mobile number starting with 6–9.')
      return
    }
    setSaving(true)
    try {
      const client = requireSupabase()
      const { error: updateError } = await client
        .from('profiles')
        .update({ full_name: name, phone: phone.trim() })
        .eq('id', user.id)
      if (updateError) throw new Error(updateError.message)
      await refreshProfile()
      setMessage('Profile updated successfully.')
    } catch (err) {
      if (err instanceof BackendNotConfiguredError) {
        setError('Backend not connected — connect Supabase to update your profile.')
      } else {
        setError(err instanceof Error ? err.message : 'Could not save your profile. Please try again.')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="My Profile"
        subtitle="Your student account details. Keep your name and phone up to date — the admission office uses them to contact you."
      />

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="grid gap-6 lg:grid-cols-3"
      >
        <Card className="lg:col-span-1">
          <div className="flex flex-col items-center py-4 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-light text-2xl font-extrabold text-brand-deep">
              {(profile?.fullName || user.email || 'S').charAt(0).toUpperCase()}
            </div>
            <p className="mt-3 text-lg font-bold text-navy">{profile?.fullName || '—'}</p>
            <p className="text-sm text-gray-500">{profile?.email || user.email}</p>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-success">
              <ShieldCheck className="h-3.5 w-3.5" /> {profile?.role ?? 'student'}
            </span>
            <p className="mt-3 text-xs text-gray-500">
              Member since {fmtDate(profile?.createdAt)}
            </p>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <h2 className="text-base font-bold text-navy">Edit details</h2>
          <form onSubmit={onSave} className="mt-4 space-y-4">
            <Field label="Full name" required>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={`${inputCls} pl-9`}
                  placeholder="Your full name"
                />
              </div>
            </Field>

            <Field label="Email address" hint="Email cannot be changed — it is your sign-in identity.">
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input value={profile?.email || user.email || ''} disabled className={`${inputCls} bg-gray-50 pl-9`} />
              </div>
            </Field>

            <Field label="Phone / mobile" hint="10-digit mobile number starting with 6–9.">
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, '').slice(0, 10))}
                  inputMode="numeric"
                  className={`${inputCls} pl-9`}
                  placeholder="9876543210"
                />
              </div>
            </Field>

            <Field label="Role">
              <input value={profile?.role ?? 'student'} disabled className={`${inputCls} bg-gray-50 capitalize`} />
            </Field>

            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-medium text-error">
                {error}
              </p>
            )}
            {message && (
              <p role="status" className="flex items-center gap-2 rounded-xl bg-green-50 px-3.5 py-2.5 text-sm font-medium text-success">
                <Check className="h-4 w-4" /> {message}
              </p>
            )}

            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" /> {saving ? 'Saving…' : 'Save Profile'}
            </Button>
          </form>
        </Card>
      </motion.div>
    </div>
  )
}
