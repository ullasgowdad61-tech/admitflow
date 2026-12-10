import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { AlertTriangle, Check, Download } from 'lucide-react'
import { getApplication, getApplicationHistory, submitApplication, validateForSubmit } from '../../lib/db'
import { downloadAcknowledgement } from '../../lib/pdf'
import { BackendNotConfiguredError } from '../../lib/supabase'
import type { Application, StatusHistoryEntry } from '../../lib/types'
import { DOCUMENT_TYPES, STATUS_LABELS } from '../../lib/types'
import { APPLICATION_FEE, formatINR } from '../../data/content'
import {
  BackendNotice,
  Button,
  Card,
  PageHeader,
  Spinner,
  StatusBadge,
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

export default function ApplicationPreview() {
  const { id } = useParams<{ id: string }>()
  const [app, setApp] = useState<Application | null>(null)
  const [history, setHistory] = useState<StatusHistoryEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [backendError, setBackendError] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [confirmSubmit, setConfirmSubmit] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitErrors, setSubmitErrors] = useState<string[]>([])
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    let cancelled = false
    if (!id) {
      setLoadError('No application selected.')
      setLoading(false)
      return
    }
    getApplication(id)
      .then(async (loaded) => {
        if (cancelled) return
        setApp(loaded)
        if (loaded.status !== 'draft') {
          try {
            const h = await getApplicationHistory(loaded.id)
            if (!cancelled) setHistory(h)
          } catch {
            if (!cancelled) setHistory([])
          }
        }
      })
      .catch((e: unknown) => {
        if (cancelled) return
        if (e instanceof BackendNotConfiguredError) setBackendError(true)
        else setLoadError(e instanceof Error ? e.message : 'Could not load this application.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  const handleSubmitClick = () => {
    if (!app) return
    const v = validateForSubmit(app)
    setSubmitErrors(v.errors)
    if (v.ok) setConfirmSubmit(true)
  }

  const confirmSubmitApplication = async () => {
    if (!app) return
    setSubmitting(true)
    setSubmitErrors([])
    try {
      const result = await submitApplication(app)
      setApp(result)
      setSubmitted(true)
      setConfirmSubmit(false)
      const h = await getApplicationHistory(result.id).catch(() => [])
      setHistory(h)
    } catch (e) {
      if (e instanceof BackendNotConfiguredError) {
        setSubmitErrors(['Backend not connected — connect Supabase to submit your application.'])
      } else {
        setSubmitErrors([e instanceof Error ? e.message : 'Submission failed. Please try again.'])
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <Spinner />

  if (backendError) {
    return (
      <div>
        <PageHeader title="Application Preview" />
        <BackendNotice context="this application" />
      </div>
    )
  }

  if (loadError || !app) {
    return (
      <div>
        <PageHeader title="Application Preview" />
        <Card>
          <p className="text-sm text-error">{loadError ?? 'Application not found.'}</p>
          <div className="mt-4">
            <Button to="/student/track" variant="outline">
              Back to Track
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  const requiredDocs = DOCUMENT_TYPES.filter((d) => d.required)
  const docsPresent = requiredDocs.filter((d) => app.documents.some((doc) => doc.type === d.type)).length
  const isDraft = app.status === 'draft'

  return (
    <div>
      <PageHeader
        title="Application Preview"
        subtitle={`Application ${app.applicationNumber} · Submitted ${app.submittedAt ? fmtDate(app.submittedAt) : 'not yet submitted'}`}
        actions={<StatusBadge status={app.status} />}
      />

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="space-y-5"
      >
        {submitted && (
          <p role="status" className="flex items-center gap-2 rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-success">
            <Check className="h-4 w-4" /> Your application has been submitted successfully.
          </p>
        )}

        <Card>
          <h2 className="text-base font-bold text-navy">Personal Details</h2>
          <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
            <ReviewRow label="Full name" value={app.personal.fullName} />
            <ReviewRow label="Date of birth" value={app.personal.dob} />
            <ReviewRow label="Gender" value={app.personal.gender} />
            <ReviewRow label="Email" value={app.personal.email} />
            <ReviewRow label="Mobile" value={app.personal.mobile} />
            <ReviewRow label="Address" value={app.personal.address} />
            <ReviewRow label="City" value={app.personal.city} />
            <ReviewRow label="State" value={app.personal.state} />
            <ReviewRow label="PIN" value={app.personal.pin} />
          </dl>
        </Card>

        <Card>
          <h2 className="text-base font-bold text-navy">Academic Details</h2>
          <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
            <ReviewRow label="Qualification" value={app.academic.qualification} />
            <ReviewRow label="Institution" value={app.academic.institution} />
            <ReviewRow label="Board / university" value={app.academic.board} />
            <ReviewRow label="Passing year" value={app.academic.passingYear} />
            <ReviewRow
              label="Marks"
              value={app.academic.marksObtained && app.academic.maxMarks ? `${app.academic.marksObtained} / ${app.academic.maxMarks}` : ''}
            />
            <ReviewRow label="Percentage" value={app.academic.percentage ? `${app.academic.percentage}%` : ''} />
          </dl>
        </Card>

        <Card>
          <h2 className="text-base font-bold text-navy">Programme &amp; Fee</h2>
          <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
            <ReviewRow label="Programme" value={app.programName} />
            <ReviewRow label="Application fee" value={`${formatINR(APPLICATION_FEE)} (${app.feePaid ? 'Paid' : 'Pending'})`} />
          </dl>
        </Card>

        <Card>
          <h2 className="text-base font-bold text-navy">
            Documents — {docsPresent} of {requiredDocs.length} required uploaded
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            {DOCUMENT_TYPES.map((dt) => {
              const existing = app.documents
                .filter((d) => d.type === dt.type)
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
              return (
                <li key={dt.type} className="flex flex-wrap items-center gap-2 text-gray-600">
                  {existing ? (
                    <Check className="h-4 w-4 shrink-0 text-success" />
                  ) : (
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-red-50 text-xs font-bold text-error">
                      !
                    </span>
                  )}
                  <span className="font-medium text-navy">{dt.label}</span>
                  {existing ? (
                    <span>
                      — {existing.fileName} · <span className="capitalize">{existing.status}</span>
                      {existing.remarks ? ` · ${existing.remarks}` : ''}
                    </span>
                  ) : (
                    <span className="text-gray-400">— not uploaded</span>
                  )}
                </li>
              )
            })}
          </ul>
          <div className="mt-4">
            <Button to={`/student/apply/${app.id}/documents`} variant="outline">
              Manage Documents
            </Button>
          </div>
        </Card>

        {!isDraft && (
          <Card>
            <h2 className="text-base font-bold text-navy">Status Timeline</h2>
            {history.length === 0 ? (
              <p className="mt-2 text-sm text-gray-500">
                No status history is recorded for this application yet.
              </p>
            ) : (
              <ol className="mt-3 space-y-3">
                {history.map((h) => (
                  <li key={h.id} className="flex gap-3">
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-brand" />
                    <div>
                      <p className="text-sm font-semibold text-navy">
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
            )}
            {app.remarks && (
              <p className="mt-4 rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-gray-700">
                <span className="font-semibold text-navy">Officer remarks: </span>
                {app.remarks}
              </p>
            )}
          </Card>
        )}

        {submitErrors.length > 0 && (
          <div role="alert" className="rounded-xl bg-red-50 px-4 py-3">
            <p className="flex items-center gap-2 text-sm font-bold text-error">
              <AlertTriangle className="h-4 w-4" /> Cannot submit yet:
            </p>
            <ul className="mt-1.5 list-disc space-y-0.5 pl-6 text-sm text-error">
              {submitErrors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {isDraft ? (
            <>
              <Button to={`/student/apply/${app.id}`} variant="outline">
                Continue Editing
              </Button>
              {confirmSubmit ? (
                <>
                  <Button onClick={() => void confirmSubmitApplication()} disabled={submitting}>
                    {submitting ? 'Submitting…' : 'Yes, Submit Application'}
                  </Button>
                  <Button variant="ghost" onClick={() => setConfirmSubmit(false)} disabled={submitting}>
                    Cancel
                  </Button>
                </>
              ) : (
                <Button onClick={handleSubmitClick}>Submit Application</Button>
              )}
            </>
          ) : (
            <>
              <Button onClick={() => downloadAcknowledgement(app)}>
                <Download className="h-4 w-4" /> Download Acknowledgement PDF
              </Button>
              <Button to="/student/track" variant="outline">
                Track Application
              </Button>
            </>
          )}
          <Button to="/student" variant="ghost">
            Back to Dashboard
          </Button>
        </div>
      </motion.div>
    </div>
  )
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-semibold text-navy">{label}</dt>
      <dd className="break-words text-gray-600">{value || '—'}</dd>
    </div>
  )
}
