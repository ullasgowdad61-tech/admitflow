import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search } from 'lucide-react'
import { listAllApplications, listAssignments, listProgrammes } from '../../lib/db'
import { BackendNotConfiguredError } from '../../lib/supabase'
import type { Application, ApplicationStatus, OfficerAssignment, Programme } from '../../lib/types'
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

function fmtDate(s: string): string {
  if (!s) return '—'
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function OfficerReview() {
  const [apps, setApps] = useState<Application[]>([])
  const [assignments, setAssignments] = useState<OfficerAssignment[]>([])
  const [programmes, setProgrammes] = useState<Programme[]>([])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<ApplicationStatus | ''>('')
  const [programId, setProgramId] = useState('')
  const [loading, setLoading] = useState(true)
  const [backendMissing, setBackendMissing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      try {
        const [rows, assigned, progs] = await Promise.all([
          listAllApplications({
            status: status || undefined,
            programId: programId || undefined,
            query: query.trim() || undefined,
          }),
          listAssignments(),
          listProgrammes(),
        ])
        if (cancelled) return
        setApps(rows)
        setAssignments(assigned)
        setProgrammes(progs)
      } catch (e) {
        if (e instanceof BackendNotConfiguredError) setBackendMissing(true)
        else setError(e instanceof Error ? e.message : 'Could not load applications.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [query, status, programId])

  const officerByApp = useMemo(() => {
    const map = new Map<string, string>()
    for (const a of assignments) map.set(a.applicationId, a.officerName)
    return map
  }, [assignments])

  if (backendMissing) return <BackendNotice context="the application review queue" />

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <PageHeader
        title="Application Review"
        subtitle="Review applications assigned to officers. Access is limited by the backend to the applications you are allowed to see."
      />

      <div className="mb-5 grid grid-cols-1 gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-orange-100 sm:grid-cols-3">
        <Field label="Search">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              className={`${inputCls} pl-9`}
              placeholder="Application no., name or email"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </Field>
        <Field label="Status">
          <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as ApplicationStatus | '')}>
            <option value="">All statuses</option>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>{STATUS_LABELS[s]}</option>
            ))}
          </select>
        </Field>
        <Field label="Programme">
          <select className={inputCls} value={programId} onChange={(e) => setProgramId(e.target.value)}>
            <option value="">All programmes</option>
            {programmes.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </Field>
      </div>

      {error && (
        <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-error">{error}</p>
      )}

      {loading ? (
        <Spinner />
      ) : apps.length === 0 ? (
        <EmptyState
          title="No applications found"
          body="Try clearing the search or choosing a different status or programme filter."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-orange-100">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-orange-100 text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3 font-semibold">Application</th>
                <th className="px-4 py-3 font-semibold">Applicant</th>
                <th className="px-4 py-3 font-semibold">Programme</th>
                <th className="px-4 py-3 font-semibold">Assigned officer</th>
                <th className="px-4 py-3 font-semibold">Submitted</th>
                <th className="px-4 py-3 font-semibold">Fee</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {apps.map((a) => (
                <tr key={a.id} className="border-b border-orange-50 last:border-0 hover:bg-warm">
                  <td className="px-4 py-3 font-semibold text-navy">{a.applicationNumber}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-navy">{a.studentName}</p>
                    <p className="text-xs text-gray-500">{a.studentEmail}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{a.programName || '—'}</td>
                  <td className="px-4 py-3 text-gray-700">{officerByApp.get(a.id) ?? 'Unassigned'}</td>
                  <td className="px-4 py-3 text-gray-700">{fmtDate(a.submittedAt ?? a.createdAt)}</td>
                  <td className="px-4 py-3">
                    {a.feePaid ? (
                      <span className="font-semibold text-success">Paid</span>
                    ) : (
                      <span className="font-semibold text-warning">Unpaid</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={a.status} />
                  </td>
                  <td className="px-4 py-3">
                    <Link to={`/officer/review/${a.id}`} className="font-semibold text-brand-deep hover:underline">
                      Open →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="px-4 py-3 text-xs text-gray-500">
            Showing {apps.length} application{apps.length === 1 ? '' : 's'}.
          </p>
        </div>
      )}
    </motion.div>
  )
}
