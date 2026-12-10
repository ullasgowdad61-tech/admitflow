import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import {
  assignOfficer,
  changeApplicationStatus,
  listAllApplications,
  listProfiles,
  listProgrammes,
} from '../../lib/db'
import { BackendNotConfiguredError } from '../../lib/supabase'
import type { Application, ApplicationStatus, Profile, Programme } from '../../lib/types'
import { APPLICATION_STATUSES, STATUS_LABELS } from '../../lib/types'
import {
  BackendNotice,
  Button,
  Card,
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

export default function AdminApplications() {
  const { user, profile } = useAuth()
  const [apps, setApps] = useState<Application[]>([])
  const [officers, setOfficers] = useState<Profile[]>([])
  const [programmes, setProgrammes] = useState<Programme[]>([])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<ApplicationStatus | ''>('')
  const [programId, setProgramId] = useState('')
  const [date, setDate] = useState('')
  const [manageId, setManageId] = useState<string | null>(null)
  const [newStatus, setNewStatus] = useState<ApplicationStatus>('under_review')
  const [note, setNote] = useState('')
  const [officerId, setOfficerId] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [backendMissing, setBackendMissing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const adminId = user?.id ?? ''
  const adminName = profile?.fullName ?? user?.email ?? 'Administrator'

  async function load() {
    setLoading(true)
    setError('')
    try {
      const [rows, offs, progs] = await Promise.all([
        listAllApplications({
          status: status || undefined,
          programId: programId || undefined,
          query: query.trim() || undefined,
        }),
        listProfiles('officer'),
        listProgrammes(),
      ])
      setApps(rows)
      setOfficers(offs)
      setProgrammes(progs)
    } catch (e) {
      if (e instanceof BackendNotConfiguredError) setBackendMissing(true)
      else setError(e instanceof Error ? e.message : 'Could not load applications.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, status, programId])

  const visible = date
    ? apps.filter((a) => (a.submittedAt ?? a.createdAt).slice(0, 10) === date)
    : apps

  const managed = visible.find((a) => a.id === manageId) ?? null

  async function handleStatusChange() {
    if (!managed) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await changeApplicationStatus(managed, newStatus, note.trim(), adminId, adminName)
      setNotice(`Application ${managed.applicationNumber} changed to ${STATUS_LABELS[newStatus]}.`)
      setManageId(null)
      setNote('')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not change the status.')
    } finally {
      setBusy(false)
    }
  }

  async function handleAssign() {
    if (!managed || !officerId) return
    const officer = officers.find((o) => o.id === officerId)
    if (!officer) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await assignOfficer(officer.id, officer.fullName || officer.email, managed, adminId, adminName)
      setNotice(`${officer.fullName || officer.email} assigned to ${managed.applicationNumber}.`)
      setOfficerId('')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not assign the officer.')
    } finally {
      setBusy(false)
    }
  }

  if (backendMissing) return <BackendNotice context="application management" />

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <PageHeader
        title="Applications"
        subtitle="Every application in the system — search, filter, change status and assign officers."
      />

      <div className="mb-5 grid grid-cols-1 gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-orange-100 sm:grid-cols-2 lg:grid-cols-4">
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
        <Field label="Submitted on (date)">
          <input className={inputCls} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
      </div>

      {error && (
        <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-error">{error}</p>
      )}
      {notice && (
        <p className="mb-4 rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-success">{notice}</p>
      )}

      {managed && (
        <Card className="mb-5">
          <h2 className="text-lg font-bold text-navy">
            Manage {managed.applicationNumber} — {managed.studentName}
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Current status: <StatusBadge status={managed.status} /> · Programme: {managed.programName || '—'}
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Field label="Change status">
                <select className={inputCls} value={newStatus} onChange={(e) => setNewStatus(e.target.value as ApplicationStatus)}>
                  {APPLICATION_STATUSES.filter((s) => s !== 'draft').map((s) => (
                    <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                  ))}
                </select>
              </Field>
              <div className="mt-3">
                <Field label="Note to the student">
                  <input
                    className={inputCls}
                    placeholder="Reason for the status change"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </Field>
              </div>
              <div className="mt-3">
                <Button onClick={() => void handleStatusChange()} disabled={busy}>
                  {busy ? 'Saving…' : 'Update status'}
                </Button>
              </div>
            </div>
            <div>
              <Field label="Assign officer">
                <select className={inputCls} value={officerId} onChange={(e) => setOfficerId(e.target.value)}>
                  <option value="">Select an officer…</option>
                  {officers.map((o) => (
                    <option key={o.id} value={o.id}>{o.fullName || o.email} ({o.email})</option>
                  ))}
                </select>
              </Field>
              <div className="mt-3">
                <Button variant="secondary" onClick={() => void handleAssign()} disabled={busy || !officerId}>
                  Assign officer
                </Button>
              </div>
              <p className="mt-3 text-xs text-gray-500">
                The assigned officer sees this application in their review queue and document
                verification list. Assignment is recorded in the audit log.
              </p>
            </div>
          </div>
          <div className="mt-4">
            <Button variant="ghost" onClick={() => setManageId(null)}>Close</Button>
          </div>
        </Card>
      )}

      {loading ? (
        <Spinner />
      ) : visible.length === 0 ? (
        <EmptyState
          title="No applications found"
          body="Try clearing the search or choosing different filters."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-orange-100">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-orange-100 text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3 font-semibold">Application</th>
                <th className="px-4 py-3 font-semibold">Applicant</th>
                <th className="px-4 py-3 font-semibold">Programme</th>
                <th className="px-4 py-3 font-semibold">Submitted</th>
                <th className="px-4 py-3 font-semibold">Fee</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((a) => (
                <tr key={a.id} className="border-b border-orange-50 last:border-0 hover:bg-warm">
                  <td className="px-4 py-3 font-semibold text-navy">{a.applicationNumber}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-navy">{a.studentName}</p>
                    <p className="text-xs text-gray-500">{a.studentEmail}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{a.programName || '—'}</td>
                  <td className="px-4 py-3 text-gray-700">{fmtDate(a.submittedAt ?? a.createdAt)}</td>
                  <td className="px-4 py-3">
                    {a.feePaid ? <span className="font-semibold text-success">Paid</span> : <span className="font-semibold text-warning">Unpaid</span>}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={a.status} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Link to={`/officer/review/${a.id}`} className="font-semibold text-brand-deep hover:underline">
                        View
                      </Link>
                      <button
                        onClick={() => {
                          setManageId(a.id)
                          setNewStatus(a.status === 'draft' ? 'under_review' : a.status)
                          setNote('')
                        }}
                        className="font-semibold text-navy hover:underline"
                      >
                        Manage
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="px-4 py-3 text-xs text-gray-500">
            Showing {visible.length} application{visible.length === 1 ? '' : 's'}.
          </p>
        </div>
      )}
    </motion.div>
  )
}
