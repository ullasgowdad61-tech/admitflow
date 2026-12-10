import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search, User } from 'lucide-react'
import { listAllApplications, listProfiles } from '../../lib/db'
import { BackendNotConfiguredError } from '../../lib/supabase'
import type { Application, Profile } from '../../lib/types'
import {
  BackendNotice,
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

export default function AdminStudents() {
  const [students, setStudents] = useState<Profile[]>([])
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [studentApps, setStudentApps] = useState<Application[]>([])
  const [loadingApps, setLoadingApps] = useState(false)
  const [loading, setLoading] = useState(true)
  const [backendMissing, setBackendMissing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      try {
        const rows = await listProfiles('student')
        if (!cancelled) setStudents(rows)
      } catch (e) {
        if (e instanceof BackendNotConfiguredError) setBackendMissing(true)
        else setError(e instanceof Error ? e.message : 'Could not load students.')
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
    if (!needle) return students
    return students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(needle) ||
        s.email.toLowerCase().includes(needle) ||
        s.phone.toLowerCase().includes(needle),
    )
  }, [students, query])

  const selected = students.find((s) => s.id === selectedId) ?? null

  async function selectStudent(s: Profile) {
    setSelectedId(s.id)
    setLoadingApps(true)
    setError('')
    try {
      const all = await listAllApplications()
      setStudentApps(all.filter((a) => a.studentId === s.id))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load this student’s applications.')
      setStudentApps([])
    } finally {
      setLoadingApps(false)
    }
  }

  if (backendMissing) return <BackendNotice context="the student directory" />
  if (loading) return <Spinner />

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <PageHeader
        title="Students"
        subtitle="Registered student accounts and their applications — REVA University, Admissions 2026–27."
      />

      {error && (
        <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-error">{error}</p>
      )}

      <div className="mb-5 max-w-md">
        <Field label="Search students">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              className={`${inputCls} pl-9`}
              placeholder="Name, email or phone"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-bold text-navy">
            Students ({filtered.length})
          </h2>
          {filtered.length === 0 ? (
            <div className="mt-4">
              <EmptyState title="No students found" body="Try a different search, or wait for students to register." />
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-orange-50">
              {filtered.map((s) => (
                <li key={s.id}>
                  <button
                    onClick={() => void selectStudent(s)}
                    className={`flex w-full items-center gap-3 rounded-xl px-2 py-3 text-left hover:bg-warm ${selectedId === s.id ? 'bg-brand-light' : ''}`}
                  >
                    <span className="rounded-full bg-brand-light p-2 text-brand-deep">
                      <User className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-navy">{s.fullName || 'Unnamed student'}</span>
                      <span className="block truncate text-xs text-gray-500">{s.email}{s.phone ? ` · ${s.phone}` : ''}</span>
                    </span>
                    <span className="shrink-0 text-xs text-gray-500">Joined {fmtDate(s.createdAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-navy">
            {selected ? `Applications — ${selected.fullName}` : 'Applications'}
          </h2>
          {!selected ? (
            <p className="mt-3 text-sm text-gray-600">
              Select a student on the left to see every application they have submitted.
            </p>
          ) : loadingApps ? (
            <Spinner />
          ) : studentApps.length === 0 ? (
            <p className="mt-3 text-sm text-gray-600">
              {selected.fullName} has not submitted any application yet.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-sm">
                <thead>
                  <tr className="border-b border-orange-100 text-xs uppercase tracking-wide text-gray-500">
                    <th className="py-2 pr-3 font-semibold">Application</th>
                    <th className="py-2 pr-3 font-semibold">Programme</th>
                    <th className="py-2 pr-3 font-semibold">Submitted</th>
                    <th className="py-2 pr-3 font-semibold">Status</th>
                    <th className="py-2 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {studentApps.map((a) => (
                    <tr key={a.id} className="border-b border-orange-50 last:border-0">
                      <td className="py-3 pr-3 font-semibold text-navy">{a.applicationNumber}</td>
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
      </div>
    </motion.div>
  )
}
