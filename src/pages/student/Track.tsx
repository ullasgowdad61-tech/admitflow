import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, Check, FileUp, Info, Search, Trophy } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import {
  getApplication,
  getApplicationHistory,
  listMyApplications,
  lookupApplicationByNumber,
} from '../../lib/db'
import { BackendNotConfiguredError } from '../../lib/supabase'
import type {
  Application,
  ApplicationStatus,
  StatusHistoryEntry,
} from '../../lib/types'
import { APPLICATION_STATUSES, STATUS_LABELS } from '../../lib/types'
import { CUTOFFS, MERIT_SAMPLE, MERIT_SAMPLE_NOTE, programmeById } from '../../data/content'
import {
  BackendNotice,
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Spinner,
  StatusBadge,
  inputCls,
} from '../../components/ui'

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}

interface LookupResult {
  applicationNumber: string
  programme: string
  status: ApplicationStatus
  updatedAt: string
}

export default function TrackPage() {
  const { user, backendConfigured } = useAuth()
  const [apps, setApps] = useState<Application[]>([])
  const [histories, setHistories] = useState<Record<string, StatusHistoryEntry[]>>({})
  const [loading, setLoading] = useState(true)
  const [backendError, setBackendError] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [lookupNumber, setLookupNumber] = useState('')
  const [lookupResult, setLookupResult] = useState<LookupResult | null>(null)
  const [lookupError, setLookupError] = useState<string | null>(null)
  const [lookingUp, setLookingUp] = useState(false)

  useEffect(() => {
    let cancelled = false

    setLoading(true)
    setLoadError(null)
    setBackendError(false)

    if (!user) {
      setLoading(false)
      return
    }

    const loadApplications = async () => {
      try {
        const list = await listMyApplications(user.id)
        if (cancelled) return

        // Fetch full records so rejected documents are visible in tracking.
        const withDocs = await Promise.all(
          list.map(async (application) => {
            if (application.status === 'draft') return application

            try {
              const full = await getApplication(application.id)
              return { ...application, documents: full.documents }
            } catch {
              return application
            }
          }),
        )

        if (cancelled) return
        setApps(withDocs)

        // History is stored in Supabase; local-only drafts have none.
        const entries = await Promise.all(
          withDocs.map(async (application) => {
            try {
              const history = await getApplicationHistory(application.id)
              return [application.id, history] as const
            } catch {
              return [application.id, []] as const
            }
          }),
        )

        if (!cancelled) setHistories(Object.fromEntries(entries))
      } catch (error: unknown) {
        if (cancelled) return

        if (error instanceof BackendNotConfiguredError) {
          setBackendError(true)
          setLoadError('The backend is not configured. Please try again later.')
        } else {
          setLoadError(
            error instanceof Error
              ? error.message
              : 'Unable to load your applications. Please try again.',
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadApplications()

    return () => {
      cancelled = true
    }
  }, [user, reloadKey])

  const onLookup = async (e: FormEvent) => {
    e.preventDefault()
    const num = lookupNumber.trim()
    if (!num) {
      setLookupError('Enter an application number, e.g. ADM2026-1042.')
      setLookupResult(null)
      return
    }
    setLookingUp(true)
    setLookupError(null)
    setLookupResult(null)
    try {
      const result = await lookupApplicationByNumber(num)
      if (!result) setLookupError('No application found with that number. Check the number and try again.')
      else setLookupResult(result)
    } catch (err) {
      if (err instanceof BackendNotConfiguredError) {
        setLookupError('Backend not connected — public status lookup needs Supabase.')
      } else {
        setLookupError(err instanceof Error ? err.message : 'Lookup failed. Please try again.')
      }
    } finally {
      setLookingUp(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Track Application"
        subtitle="Follow every application from draft to decision. Statuses move: Draft → Submitted → Under Review → Documents Required (if corrections are needed) → Resubmitted → Verified → Approved / Rejected."
      />

      {backendError && !backendConfigured && (
        <div className="mb-6">
          <BackendNotice context="application tracking" />
        </div>
      )}

      {/* Public lookup */}
      <Card className="mb-8">
        <h2 className="flex items-center gap-2 text-base font-bold text-navy">
          <Search className="h-5 w-5 text-brand-deep" /> Look up any application by number
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          Public lookup — it shows only the status, programme and last update date. No personal
          details are ever shown here.
        </p>
        <form onSubmit={(e) => void onLookup(e)} className="mt-3 flex flex-wrap gap-2">
          <input
            value={lookupNumber}
            onChange={(e) => setLookupNumber(e.target.value.toUpperCase())}
            placeholder="e.g. ADM2026-1042"
            className={`${inputCls} max-w-xs flex-1 uppercase`}
            aria-label="Application number"
          />
          <Button type="submit" disabled={lookingUp}>
            {lookingUp ? 'Looking up…' : 'Check Status'}
          </Button>
        </form>
        {lookupError && (
          <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-medium text-error">
            {lookupError}
          </p>
        )}
        {lookupResult && (
          <div className="mt-3 rounded-2xl bg-warm p-4 ring-1 ring-orange-100">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-bold text-navy">{lookupResult.applicationNumber}</p>
              <StatusBadge status={lookupResult.status} />
            </div>
            <p className="mt-1 text-sm text-gray-600">
              Programme: {lookupResult.programme || '—'} · Last updated:{' '}
              {fmtDate(lookupResult.updatedAt)}
            </p>
          </div>
        )}
      </Card>

      {/* My applications */}
      <h2 className="mb-3 text-lg font-bold text-navy">My Applications</h2>
      {loading ? (
        <Spinner />
      ) : loadError ? (
        <Card className="border border-red-200 bg-red-50">
          <p role="alert" className="text-sm font-medium text-error">
            {loadError}
          </p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-3 rounded-lg bg-brand-deep px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Try again
          </button>
        </Card>
      ) : apps.length === 0 ? (
        <EmptyState
          title="No applications to track yet"
          body="Start a new application and it will appear here with its full status timeline."
          action={<Button to="/student/apply">Start an Application</Button>}
        />
      ) : (
        <div className="space-y-5">
          {apps.map((a) => {
            const history = histories[a.id] ?? []
            const currentIdx = APPLICATION_STATUSES.indexOf(a.status)
            const rejectedDocs = a.documents.filter((d) => d.status === 'rejected')
            return (
              <motion.div
                key={a.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
              >
                <Card>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-navy">{a.applicationNumber}</p>
                        <StatusBadge status={a.status} />
                      </div>
                      <p className="mt-1 text-sm text-gray-600">
                        {a.programName || 'Programme not selected yet'}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        Last updated {fmtDate(a.updatedAt)}
                        {a.submittedAt ? ` · Submitted ${fmtDate(a.submittedAt)}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button to={`/student/apply/${a.id}/preview`} variant="secondary">
                        Preview
                      </Button>
                      {a.status === 'draft' ? (
                        <Button to={`/student/apply/${a.id}`}>Continue</Button>
                      ) : (
                        <Button to={`/student/apply/${a.id}/documents`} variant="outline">
                          Documents
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* 8-status visual timeline */}
                  <ol className="mt-5 flex flex-wrap items-center gap-y-3">
                    {APPLICATION_STATUSES.map((s, i) => {
                      const done = i < currentIdx
                      const current = i === currentIdx
                      return (
                        <li key={s} className="flex items-center">
                          <div className="flex flex-col items-center">
                            <span
                              className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold ${
                                current
                                  ? 'bg-brand-deep text-white ring-4 ring-brand-light'
                                  : done
                                    ? 'bg-green-50 text-success ring-1 ring-green-200'
                                    : 'bg-white text-gray-400 ring-1 ring-orange-200'
                              }`}
                              title={STATUS_LABELS[s]}
                            >
                              {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
                            </span>
                            <span
                              className={`mt-1 max-w-[72px] text-center text-[10px] leading-tight font-semibold ${
                                current ? 'text-brand-deep' : 'text-gray-500'
                              }`}
                            >
                              {STATUS_LABELS[s]}
                            </span>
                          </div>
                          {i < APPLICATION_STATUSES.length - 1 && (
                            <span
                              className={`mx-1 mb-5 h-0.5 w-4 sm:w-8 ${
                                i < currentIdx ? 'bg-green-300' : 'bg-orange-200'
                              }`}
                            />
                          )}
                        </li>
                      )
                    })}
                  </ol>

                  {a.remarks && (
                    <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-gray-700">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                      <span>
                        <span className="font-semibold text-navy">Officer remarks: </span>
                        {a.remarks}
                      </span>
                    </p>
                  )}

                  {rejectedDocs.length > 0 && (
                    <div className="mt-4 rounded-xl bg-red-50 px-3.5 py-3">
                      <p className="flex items-center gap-2 text-sm font-bold text-error">
                        <AlertTriangle className="h-4 w-4" /> Documents needing correction:
                      </p>
                      <ul className="mt-2 space-y-2">
                        {rejectedDocs.map((d) => (
                          <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                            <span className="text-gray-700">
                              {d.fileName}
                              {d.remarks ? ` — ${d.remarks}` : ''}
                            </span>
                            <Button to={`/student/apply/${a.id}/documents`} variant="outline" className="px-3 py-1 text-xs">
                              <FileUp className="h-3.5 w-3.5" /> Re-upload
                            </Button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {history.length > 0 && (
                    <div className="mt-4 border-t border-orange-100 pt-3">
                      <h3 className="text-sm font-bold text-navy">Status history</h3>
                      <ol className="mt-2 space-y-2">
                        {history.map((h) => (
                          <li key={h.id} className="flex gap-3 text-sm">
                            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" />
                            <div>
                              <p className="font-medium text-navy">
                                {h.fromStatus ? `${STATUS_LABELS[h.fromStatus]} → ` : ''}
                                {STATUS_LABELS[h.toStatus]}
                              </p>
                              <p className="text-xs text-gray-500">
                                {fmtDateTime(h.createdAt)} · {h.changedByName || 'Admission Office'}
                                {h.note ? ` · ${h.note}` : ''}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </Card>
              </motion.div>
            )
          })}
        </div>
      )}

      {/* Sample merit list */}
      <div className="mt-10">
        <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
          <Trophy className="h-5 w-5 text-brand-deep" /> Merit List — Round 1 (sample data for demonstration)
        </h2>
        <p className="mt-1 text-sm text-gray-600">{MERIT_SAMPLE_NOTE}</p>

        <Card className="mt-4 overflow-x-auto p-0">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-orange-100 bg-warm text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Applicant</th>
                <th className="px-4 py-3">Application No.</th>
                <th className="px-4 py-3">Programme</th>
                <th className="px-4 py-3">Percentage</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {MERIT_SAMPLE.map((m) => (
                <tr key={m.applicationNumber} className="border-b border-orange-50 last:border-0">
                  <td className="px-4 py-2.5 font-bold text-navy">{m.rank}</td>
                  <td className="px-4 py-2.5">{m.name}</td>
                  <td className="px-4 py-2.5 font-mono text-xs">{m.applicationNumber}</td>
                  <td className="px-4 py-2.5">{programmeById(m.programmeId)?.name ?? m.programmeId}</td>
                  <td className="px-4 py-2.5">{m.percentage}%</td>
                  <td className="px-4 py-2.5">
                    <Badge tone={m.status === 'Seat Confirmed' ? 'green' : m.status === 'Correction Needed' ? 'red' : m.status === 'Waitlisted' ? 'amber' : 'orange'}>
                      {m.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card className="mt-4">
          <h3 className="text-sm font-bold text-navy">Round 1 cutoffs</h3>
          <ul className="mt-2 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {CUTOFFS.map((c) => (
              <li key={c.programmeId} className="flex items-center justify-between rounded-xl bg-warm px-3.5 py-2 ring-1 ring-orange-100">
                <span className="text-gray-600">{programmeById(c.programmeId)?.name ?? c.programmeId}</span>
                <span className="font-bold text-navy">{c.cutoff}%</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}
