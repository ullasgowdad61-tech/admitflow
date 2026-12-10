import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle2, Clock, Files, XCircle } from 'lucide-react'
import { listAllApplications, listAuditLogs } from '../../lib/db'
import { BackendNotConfiguredError } from '../../lib/supabase'
import type { Application, AuditLog } from '../../lib/types'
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
  'documents_required',
  'resubmitted',
]

function fmtDateTime(s: string): string {
  if (!s) return '—'
  const d = new Date(s)
  return Number.isNaN(d.getTime())
    ? s
    : d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
}

function fmtDate(s: string): string {
  if (!s) return '—'
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function AdminDashboard() {
  const [apps, setApps] = useState<Application[]>([])
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [backendMissing, setBackendMissing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      try {
        const [rows, recentLogs] = await Promise.all([listAllApplications(), listAuditLogs(8)])
        if (cancelled) return
        setApps(rows)
        setLogs(recentLogs)
      } catch (e) {
        if (e instanceof BackendNotConfiguredError) setBackendMissing(true)
        else setError(e instanceof Error ? e.message : 'Could not load the admin dashboard.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  if (backendMissing) return <BackendNotice context="the admin dashboard" />
  if (loading) return <Spinner />

  const pending = apps.filter((a) => PENDING.includes(a.status)).length
  const approved = apps.filter((a) => a.status === 'approved').length
  const rejected = apps.filter((a) => a.status === 'rejected').length
  const feePaid = apps.filter((a) => a.feePaid).length

  const byProgramme = new Map<string, number>()
  for (const a of apps) {
    const key = a.programName || 'Programme not selected'
    byProgramme.set(key, (byProgramme.get(key) ?? 0) + 1)
  }
  const programmeRows = [...byProgramme.entries()].sort((a, b) => b[1] - a[1])
  const maxProgramme = programmeRows.length > 0 ? programmeRows[0][1] : 1
  const recent = apps.slice(0, 8)

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <PageHeader
        title="Administration Dashboard"
        subtitle="AdmitFlow · REVA University, Admissions 2026–27 — live overview of applications, programmes and staff activity."
        actions={
          <>
            <Button to="/admin/applications" variant="outline">All applications</Button>
            <Button to="/admin/reports">Reports & analytics</Button>
          </>
        }
      />

      {error && (
        <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-error">{error}</p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total applications" value={String(apps.length)} sub={`${feePaid} with fee paid`} icon={<Files className="h-5 w-5" />} />
        <StatCard label="Pending" value={String(pending)} sub="Submitted, under review, corrections or resubmitted" icon={<Clock className="h-5 w-5" />} />
        <StatCard label="Approved" value={String(approved)} sub="Recommended and approved" icon={<CheckCircle2 className="h-5 w-5" />} />
        <StatCard label="Rejected" value={String(rejected)} sub="Applications rejected" icon={<XCircle className="h-5 w-5" />} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-bold text-navy">Applications by programme</h2>
          {programmeRows.length === 0 ? (
            <p className="mt-3 text-sm text-gray-600">No applications yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {programmeRows.map(([name, count]) => (
                <li key={name}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-navy">{name}</span>
                    <span className="font-bold text-navy">{count}</span>
                  </div>
                  <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-brand-light">
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{ width: `${Math.max(4, (count / maxProgramme) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-navy">Recent audit activity</h2>
          {logs.length === 0 ? (
            <p className="mt-3 text-sm text-gray-600">No audit entries yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {logs.map((l) => (
                <li key={l.id} className="border-b border-orange-50 pb-3 text-sm last:border-0 last:pb-0">
                  <p className="font-medium text-navy">{l.action}</p>
                  <p className="text-xs text-gray-500">
                    {l.actorName || 'System'} · {l.entity} {l.entityId ? `· ${l.entityId.slice(0, 8)}…` : ''} · {fmtDateTime(l.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4">
            <Button to="/admin/audit-logs" variant="outline">View all audit logs</Button>
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-navy">Recent applications</h2>
          <Button to="/admin/applications" variant="ghost">View all →</Button>
        </div>
        {recent.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="No applications yet" body="Applications submitted by students will appear here." />
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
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
                {recent.map((a) => (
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
                        Open →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </motion.div>
  )
}
