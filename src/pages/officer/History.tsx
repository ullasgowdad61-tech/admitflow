import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search } from 'lucide-react'
import { getApplicationHistory, listAllApplications } from '../../lib/db'
import { BackendNotConfiguredError } from '../../lib/supabase'
import type { ApplicationStatus, StatusHistoryEntry } from '../../lib/types'
import { APPLICATION_STATUSES, STATUS_LABELS } from '../../lib/types'
import {
  BackendNotice,
  EmptyState,
  Field,
  PageHeader,
  Spinner,
  StatusBadge,
  inputCls,
} from '../../components/ui'

function fmtDateTime(s: string): string {
  if (!s) return '—'
  const d = new Date(s)
  return Number.isNaN(d.getTime())
    ? s
    : d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}

interface HistoryRow {
  entry: StatusHistoryEntry
  applicationNumber: string
  studentName: string
  programName: string
}

export default function OfficerHistory() {
  const [rows, setRows] = useState<HistoryRow[]>([])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<ApplicationStatus | ''>('')
  const [loading, setLoading] = useState(true)
  const [backendMissing, setBackendMissing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      try {
        // Officers may only see applications assigned to them (RLS on both
        // applications and application_status_history), so this list is
        // exactly the review activity this officer is allowed to see.
        // Note: listAuditLogs is NOT used here — the audit-log table is
        // readable by admins only under RLS.
        const apps = await listAllApplications()
        const histories = await Promise.all(apps.map((a) => getApplicationHistory(a.id)))
        if (cancelled) return
        const merged: HistoryRow[] = apps.flatMap((app, i) =>
          histories[i].map((entry) => ({
            entry,
            applicationNumber: app.applicationNumber,
            studentName: app.studentName,
            programName: app.programName || '—',
          })),
        )
        merged.sort((a, b) => b.entry.createdAt.localeCompare(a.entry.createdAt))
        setRows(merged)
      } catch (e) {
        if (e instanceof BackendNotConfiguredError) setBackendMissing(true)
        else setError(e instanceof Error ? e.message : 'Could not load review history.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return rows.filter((r) => {
      if (needle && !r.applicationNumber.toLowerCase().includes(needle)) return false
      if (status && r.entry.toStatus !== status) return false
      return true
    })
  }, [rows, query, status])

  if (backendMissing) return <BackendNotice context="the review history" />

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <PageHeader
        title="Review history"
        subtitle="Every status change on the applications assigned to you, most recent first. Access is limited by the backend to the applications you are allowed to see."
      />

      <div className="mb-5 grid grid-cols-1 gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-orange-100 sm:grid-cols-2">
        <Field label="Search">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              className={`${inputCls} pl-9`}
              placeholder="Application no. (e.g. ADM2026-1234)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </Field>
        <Field label="Status changed to">
          <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as ApplicationStatus | '')}>
            <option value="">All statuses</option>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>{STATUS_LABELS[s]}</option>
            ))}
          </select>
        </Field>
      </div>

      {error && (
        <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-error">{error}</p>
      )}

      {loading ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No review activity yet"
          body={
            rows.length === 0
              ? 'No status changes have been recorded on your assigned applications yet.'
              : 'Try clearing the search or choosing a different status filter.'
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-orange-100">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-orange-100 text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3 font-semibold">Application</th>
                <th className="px-4 py-3 font-semibold">Applicant</th>
                <th className="px-4 py-3 font-semibold">Programme</th>
                <th className="px-4 py-3 font-semibold">Status change</th>
                <th className="px-4 py-3 font-semibold">Changed by</th>
                <th className="px-4 py-3 font-semibold">When</th>
                <th className="px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.entry.id} className="border-b border-orange-50 last:border-0 hover:bg-warm">
                  <td className="px-4 py-3 font-semibold text-navy">{r.applicationNumber}</td>
                  <td className="px-4 py-3 font-medium text-navy">{r.studentName}</td>
                  <td className="px-4 py-3 text-gray-700">{r.programName}</td>
                  <td className="px-4 py-3">
                    <span className="flex flex-wrap items-center gap-2">
                      {r.entry.fromStatus ? (
                        <span className="text-gray-500">{STATUS_LABELS[r.entry.fromStatus]} →</span>
                      ) : null}
                      <StatusBadge status={r.entry.toStatus} />
                    </span>
                    {r.entry.note && <p className="mt-1 text-xs text-gray-500">{r.entry.note}</p>}
                  </td>
                  <td className="px-4 py-3 text-gray-700">{r.entry.changedByName || '—'}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-gray-700">{fmtDateTime(r.entry.createdAt)}</td>
                  <td className="px-4 py-3">
                    <Link to={`/officer/review/${r.entry.applicationId}`} className="font-semibold text-brand-deep hover:underline">
                      Open →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="px-4 py-3 text-xs text-gray-500">
            Showing {filtered.length} entr{filtered.length === 1 ? 'y' : 'ies'}
            {filtered.length !== rows.length ? ` of ${rows.length}` : ''}.
          </p>
        </div>
      )}
    </motion.div>
  )
}
