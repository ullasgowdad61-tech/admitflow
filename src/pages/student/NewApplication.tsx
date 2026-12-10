import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FileText, Info, Plus } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { createDraftApplication, listMyApplications } from '../../lib/db'
import { BackendNotConfiguredError } from '../../lib/supabase'
import type { Application } from '../../lib/types'
import { APPLICATION_FEE, formatINR } from '../../data/content'
import { Button, Card, EmptyState, PageHeader, Spinner, StatusBadge } from '../../components/ui'

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function NewApplication() {
  const { user, profile, backendConfigured } = useAuth()
  const navigate = useNavigate()
  const [apps, setApps] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    if (!user) {
      setLoading(false)
      return
    }
    listMyApplications(user.id)
      .then((list) => {
        if (!cancelled) setApps(list)
      })
      .catch((e: unknown) => {
        if (!cancelled && !(e instanceof BackendNotConfiguredError)) {
          setError('Could not load your applications. Please try again.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [user])

  const startNew = async () => {
    if (!user) return
    setCreating(true)
    setError(null)
    try {
      const app = await createDraftApplication(
        user.id,
        profile?.fullName || user.email || 'Student',
        user.email || '',
      )
      navigate(`/student/apply/${app.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start a new application. Please try again.')
      setCreating(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Start New Application"
        subtitle={`Admissions 2026–27 · REVA University. The application fee is ${formatINR(APPLICATION_FEE)} for all applicants, paid online at submission and non-refundable.`}
      />

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-navy">Begin a fresh application</h2>
              <p className="mt-1 max-w-xl text-sm text-gray-600">
                A 7-step form: personal details, contact details, academic details, programme
                selection, document upload, then review and submit. You can save a draft at any step and resume it
                later from this page.
              </p>
              {!backendConfigured && (
                <p className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm font-medium text-warning">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  Backend not connected — drafts are saved on this device only and cannot be
                  submitted until Supabase is connected.
                </p>
              )}
            </div>
            <Button onClick={startNew} disabled={creating || !user}>
              <Plus className="h-4 w-4" /> {creating ? 'Starting…' : 'Start New Application'}
            </Button>
          </div>
          {error && (
            <p role="alert" className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-medium text-error">
              {error}
            </p>
          )}
        </Card>
      </motion.div>

      <h2 className="mt-8 mb-3 flex items-center gap-2 text-lg font-bold text-navy">
        <FileText className="h-5 w-5 text-brand-deep" /> My Applications &amp; Drafts
      </h2>

      {loading ? (
        <Spinner />
      ) : apps.length === 0 ? (
        <EmptyState
          title="No applications yet"
          body="You have not started any application. Use the button above to begin your first one."
        />
      ) : (
        <div className="space-y-3">
          {apps.map((a) => (
            <Card key={a.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-navy">{a.applicationNumber}</p>
                    <StatusBadge status={a.status} />
                    {a.id.startsWith('local-') && (
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-warning">
                        Device-only draft
                      </span>
                    )}
                  </div>
                  <p className="mt-1 truncate text-sm text-gray-600">
                    {a.programName || 'Programme not selected yet'}
                  </p>
                  <p className="mt-0.5 text-xs text-gray-500">Last updated {fmtDate(a.updatedAt)}</p>
                </div>
                {a.status === 'draft' ? (
                  <Button to={`/student/apply/${a.id}`} variant="primary">
                    Resume Application
                  </Button>
                ) : (
                  <Button to="/student/track" variant="outline">
                    Track Application
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
