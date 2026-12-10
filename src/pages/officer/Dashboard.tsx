import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  FileCheck,
  Inbox,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import {
  listAllApplications,
  listAssignments,
} from '../../lib/db'
import { requireSupabase, BackendNotConfiguredError } from '../../lib/supabase'
import type { Application, OfficerAssignment } from '../../lib/types'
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

const PENDING: Application['status'][] = [
  'submitted',
  'under_review',
  'resubmitted',
  'documents_required',
]

function fmtDate(s: string): string {
  if (!s) return '—'
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function OfficerDashboard() {
  const { user, profile } = useAuth()
  const [apps, setApps] = useState<Application[]>([])
  const [assignments, setAssignments] = useState<OfficerAssignment[]>([])
  const [docsPending, setDocsPending] = useState(0)
  const [loading, setLoading] = useState(true)
  const [backendMissing, setBackendMissing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!user) return
      setLoading(true)
      setError('')
      try {
        const assigned = await listAssignments(user.id)
        if (cancelled) return
        setAssignments(assigned)
        const ids = assigned.map((a) => a.applicationId)
        const all = await listAllApplications()
        if (cancelled) return
        setApps(all.filter((a) => ids.includes(a.id)))
        if (ids.length > 0) {
          const client = requireSupabase()
          const { data } = await client
            .from('application_documents')
            .select('status')
            .in('application_id', ids)
          const rows = (data ?? []) as { status?: string }[]
          setDocsPending(rows.filter((r) => r.status === 'pending').length)
        } else {
          setDocsPending(0)
        }
      } catch (e) {
        if (e instanceof BackendNotConfiguredError) setBackendMissing(true)
        else setError(e instanceof Error ? e.message : 'Could not load your dashboard.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [user])

  if (backendMissing) return <BackendNotice context="the officer dashboard" />
  if (loading) return <Spinner />

  const today = new Date().toISOString().slice(0, 10)
  const pendingReview = apps.filter((a) => PENDING.includes(a.status)).length
  const verifiedToday = apps.filter(
    (a) => a.status === 'verified' && a.updatedAt.slice(0, 10) === today,
  ).length

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <PageHeader
        title={`Welcome, ${profile?.fullName ?? 'Officer'}`}
        subtitle="Applications assigned to you for review and document verification — REVA University, Admissions 2026–27."
        actions={
          <>
            <Button to="/officer/review" variant="outline">
              <ClipboardList className="h-4 w-4" /> Review queue
            </Button>
            <Button to="/officer/documents">
              <FileCheck className="h-4 w-4" /> Verify documents
            </Button>
          </>
        }
      />

      {error && (
        <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-error">{error}</p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Assigned to me" value={String(assignments.length)} sub="Applications in your queue" icon={<Inbox className="h-5 w-5" />} />
        <StatCard label="Pending review" value={String(pendingReview)} sub="Awaiting your decision" icon={<Clock className="h-5 w-5" />} />
        <StatCard label="Documents awaiting verification" value={String(docsPending)} sub="Across assigned applications" icon={<FileCheck className="h-5 w-5" />} />
        <StatCard label="Verified today" value={String(verifiedToday)} sub="Applications marked verified today" icon={<CheckCircle2 className="h-5 w-5" />} />
      </div>

      <Card className="mt-6">
        <h2 className="text-lg font-bold text-navy">My assigned applications</h2>
        {apps.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No applications assigned yet"
              body="When an administrator assigns applications to you, they will appear here for review."
              action={<Button to="/officer/review" variant="outline">Open review queue</Button>}
            />
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-orange-100 text-xs uppercase tracking-wide text-gray-500">
                  <th className="py-2 pr-3 font-semibold">Application</th>
                  <th className="py-2 pr-3 font-semibold">Applicant</th>
                  <th className="py-2 pr-3 font-semibold">Programme</th>
                  <th className="py-2 pr-3 font-semibold">Submitted</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {apps.map((a) => (
                  <tr key={a.id} className="border-b border-orange-50 last:border-0">
                    <td className="py-3 pr-3 font-semibold text-navy">{a.applicationNumber}</td>
                    <td className="py-3 pr-3">
                      <p className="font-medium text-navy">{a.studentName}</p>
                      <p className="text-xs text-gray-500">{a.studentEmail}</p>
                    </td>
                    <td className="py-3 pr-3 text-gray-700">{a.programName || '—'}</td>
                    <td className="py-3 pr-3 text-gray-700">{fmtDate(a.submittedAt ?? a.createdAt)}</td>
                    <td className="py-3 pr-3">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="py-3">
                      <Link to={`/officer/review/${a.id}`} className="font-semibold text-brand-deep hover:underline">
                        Review →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <h3 className="font-bold text-navy">Quick links</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button to="/officer/review" variant="secondary">Application Review</Button>
            <Button to="/officer/documents" variant="secondary">Document Verification</Button>
          </div>
          <p className="mt-3 text-xs text-gray-500">
            Tip: verify every required document before marking an application verified, and
            record a short remark for every decision so the student can see why.
          </p>
        </Card>
        <Card>
          <h3 className="font-bold text-navy">Your workload at a glance</h3>
          <p className="mt-2 text-sm text-gray-600">
            {pendingReview} of {apps.length} assigned application{apps.length === 1 ? '' : 's'} still
            need{pendingReview === 1 ? 's' : ''} a review decision, and {docsPending} document
            {docsPending === 1 ? '' : 's'} {docsPending === 1 ? 'is' : 'are'} waiting for verification.
          </p>
        </Card>
      </div>
    </motion.div>
  )
}
