import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Bell, Bot, CalendarDays, FileText, Files, Search } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { listMyApplications } from '../../lib/db'
import { BackendNotConfiguredError } from '../../lib/supabase'
import type { Application } from '../../lib/types'
import { STATUS_LABELS } from '../../lib/types'
import { ROUND_1_DEADLINE } from '../../data/content'
import {
  BackendNotice,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Spinner,
  StatCard,
  StatusBadge,
} from '../../components/ui'

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function StudentDashboard() {
  const { user, profile, backendConfigured } = useAuth()
  const [apps, setApps] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)
  const [backendError, setBackendError] = useState(false)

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
        if (!cancelled && e instanceof BackendNotConfiguredError) setBackendError(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [user])

  const firstName = profile?.fullName?.trim().split(' ')[0] || 'Student'
  const latest = apps[0]
  const documentsPending = apps.filter((a) => a.status === 'documents_required').length
  const drafts = apps.filter((a) => a.status === 'draft').length

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${firstName}`}
        subtitle="Admissions 2026–27 · REVA University — track your applications, upload documents and get help from Admitra AI."
        actions={
          <Button to="/student/apply">
            <FileText className="h-4 w-4" /> New Application
          </Button>
        }
      />

      {backendError && !backendConfigured && (
        <div className="mb-6">
          <BackendNotice context="your student dashboard" />
        </div>
      )}

      {loading ? (
        <Spinner />
      ) : (
        <>
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="grid grid-cols-2 gap-4 lg:grid-cols-4"
          >
            <StatCard
              label="My Applications"
              value={String(apps.length)}
              sub={drafts > 0 ? `${drafts} draft${drafts > 1 ? 's' : ''} in progress` : 'All applications accounted for'}
              icon={<Files className="h-5 w-5" />}
            />
            <StatCard
              label="Latest Status"
              value={latest ? STATUS_LABELS[latest.status] : '—'}
              sub={latest ? `${latest.applicationNumber} · ${latest.programName || 'No programme yet'}` : 'No applications yet'}
              icon={<Bell className="h-5 w-5" />}
            />
            <StatCard
              label="Documents Pending"
              value={String(documentsPending)}
              sub="Applications needing document corrections"
              icon={<FileText className="h-5 w-5" />}
            />
            <StatCard
              label="Next Deadline"
              value={ROUND_1_DEADLINE}
              sub="Round 1 applications close"
              icon={<CalendarDays className="h-5 w-5" />}
            />
          </motion.div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Link
              to="/student/apply"
              className="flex items-center gap-3 rounded-2xl bg-brand-deep p-4 text-white shadow-sm transition hover:bg-brand"
            >
              <FileText className="h-6 w-6 shrink-0" />
              <span>
                <span className="block text-sm font-bold">New Application</span>
                <span className="block text-xs text-orange-100">Start a fresh application</span>
              </span>
            </Link>
            <Link
              to="/student/track"
              className="flex items-center gap-3 rounded-2xl bg-navy p-4 text-white shadow-sm transition hover:bg-sidebar"
            >
              <Search className="h-6 w-6 shrink-0" />
              <span>
                <span className="block text-sm font-bold">Track Application</span>
                <span className="block text-xs text-gray-300">Status, timeline &amp; remarks</span>
              </span>
            </Link>
            <Link
              to="/student/ai"
              className="flex items-center gap-3 rounded-2xl bg-white p-4 text-navy shadow-sm ring-1 ring-orange-100 transition hover:bg-brand-light"
            >
              <Bot className="h-6 w-6 shrink-0 text-brand-deep" />
              <span>
                <span className="block text-sm font-bold">Ask Admitra AI</span>
                <span className="block text-xs text-gray-500">Programmes, fees &amp; dates</span>
              </span>
            </Link>
          </div>

          <h2 className="mt-8 mb-3 text-lg font-bold text-navy">My Applications</h2>
          {apps.length === 0 ? (
            <EmptyState
              title="No applications yet"
              body="Start your first application for Admissions 2026–27. You can save a draft at any step and come back to it later."
              action={<Button to="/student/apply">Start an Application</Button>}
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
                      </div>
                      <p className="mt-1 truncate text-sm text-gray-600">
                        {a.programName || 'Programme not selected yet'}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        Created {fmtDate(a.createdAt)}
                        {a.updatedAt !== a.createdAt ? ` · Updated ${fmtDate(a.updatedAt)}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {a.status === 'draft' ? (
                        <Button to={`/student/apply/${a.id}`} variant="primary">
                          Continue Application
                        </Button>
                      ) : (
                        <Button to={`/student/apply/${a.id}/preview`} variant="secondary">
                          View
                        </Button>
                      )}
                      <Button to="/student/track" variant="outline">
                        Track
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
