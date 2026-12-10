import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, CheckCircle2, FileText, XCircle } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import {
  changeApplicationStatus,
  getApplication,
  getApplicationHistory,
  verifyDocument,
} from '../../lib/db'
import { BackendNotConfiguredError } from '../../lib/supabase'
import type {
  Application,
  ApplicationDocument,
  ApplicationStatus,
  DocumentStatus,
  StatusHistoryEntry,
} from '../../lib/types'
import { DOCUMENT_TYPES, STATUS_LABELS } from '../../lib/types'
import {
  BackendNotice,
  Badge,
  Button,
  Card,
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

function fmtDate(s: string): string {
  if (!s) return '—'
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function docLabel(type: string): string {
  return DOCUMENT_TYPES.find((d) => d.type === type)?.label ?? type.replace(/_/g, ' ')
}

function docTone(status: DocumentStatus): 'green' | 'amber' | 'red' {
  if (status === 'verified') return 'green'
  if (status === 'rejected') return 'red'
  return 'amber'
}

export default function OfficerApplicationDetails() {
  const { id } = useParams<{ id: string }>()
  const { user, profile } = useAuth()
  const [app, setApp] = useState<Application | null>(null)
  const [history, setHistory] = useState<StatusHistoryEntry[]>([])
  const [docRemarks, setDocRemarks] = useState<Record<string, string>>({})
  const [officerNote, setOfficerNote] = useState('')
  const [busyDoc, setBusyDoc] = useState<string | null>(null)
  const [busyAction, setBusyAction] = useState(false)
  const [loading, setLoading] = useState(true)
  const [backendMissing, setBackendMissing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const actorId = user?.id ?? ''
  const actorName = profile?.fullName ?? user?.email ?? 'Officer'

  const load = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError('')
    try {
      const [a, h] = await Promise.all([getApplication(id), getApplicationHistory(id)])
      setApp(a)
      setHistory(h)
    } catch (e) {
      if (e instanceof BackendNotConfiguredError) setBackendMissing(true)
      else setError(e instanceof Error ? e.message : 'Could not load this application.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  async function handleDoc(doc: ApplicationDocument, status: DocumentStatus) {
    if (!app) return
    setBusyDoc(doc.id)
    setError('')
    setNotice('')
    try {
      await verifyDocument(
        doc,
        status,
        docRemarks[doc.id] ?? '',
        actorId,
        actorName,
        app.studentId,
        app.applicationNumber,
      )
      setNotice(`Document ${status === 'verified' ? 'verified' : 'rejected'}: ${docLabel(doc.type)}.`)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update the document.')
    } finally {
      setBusyDoc(null)
    }
  }

  async function handleStatus(to: ApplicationStatus, note: string, requireNote: boolean) {
    if (!app) return
    if (requireNote && !note.trim()) {
      setError('A note is required for this action — please explain the reason in the officer remarks box.')
      return
    }
    setBusyAction(true)
    setError('')
    setNotice('')
    try {
      await changeApplicationStatus(app, to, note.trim(), actorId, actorName)
      setNotice(`Application status changed to ${STATUS_LABELS[to]}.`)
      setOfficerNote('')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not change the application status.')
    } finally {
      setBusyAction(false)
    }
  }

  if (backendMissing) return <BackendNotice context="this application" />
  if (loading) return <Spinner />
  if (!app) {
    return (
      <EmptyState
        title="Application not found"
        body="It may have been removed, or you may not have access to it."
        action={<Button to="/officer/review" variant="outline">Back to review queue</Button>}
      />
    )
  }

  const verifiedDocs = app.documents.filter((d) => d.status === 'verified').length
  const pendingDocs = app.documents.filter((d) => d.status === 'pending').length

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <Link to="/officer/review" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-deep hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to review queue
      </Link>
      <PageHeader
        title={`Application ${app.applicationNumber}`}
        subtitle={`${app.studentName} · ${app.programName || 'Programme not selected'} · REVA University, Admissions 2026–27`}
        actions={<StatusBadge status={app.status} />}
      />

      {error && (
        <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-error">{error}</p>
      )}
      {notice && (
        <p className="mb-4 rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-success">{notice}</p>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <h2 className="text-lg font-bold text-navy">Applicant details</h2>
            <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Full name</dt><dd className="font-medium text-navy">{app.personal.fullName || app.studentName}</dd></div>
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Email</dt><dd className="font-medium text-navy">{app.personal.email || app.studentEmail}</dd></div>
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Mobile</dt><dd className="font-medium text-navy">{app.personal.mobile || '—'}</dd></div>
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Date of birth</dt><dd className="font-medium text-navy">{fmtDate(app.personal.dob)}</dd></div>
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Gender</dt><dd className="font-medium text-navy">{app.personal.gender || '—'}</dd></div>
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Address</dt><dd className="font-medium text-navy">{app.personal.address || '—'}{app.personal.city ? `, ${app.personal.city}` : ''}{app.personal.state ? `, ${app.personal.state}` : ''}{app.personal.pin ? ` — ${app.personal.pin}` : ''}</dd></div>
            </dl>
          </Card>

          <Card>
            <h2 className="text-lg font-bold text-navy">Academic details</h2>
            <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Qualification</dt><dd className="font-medium text-navy">{app.academic.qualification || '—'}</dd></div>
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Institution</dt><dd className="font-medium text-navy">{app.academic.institution || '—'}</dd></div>
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Board / university</dt><dd className="font-medium text-navy">{app.academic.board || '—'}</dd></div>
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Passing year</dt><dd className="font-medium text-navy">{app.academic.passingYear || '—'}</dd></div>
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Marks</dt><dd className="font-medium text-navy">{app.academic.marksObtained && app.academic.maxMarks ? `${app.academic.marksObtained} / ${app.academic.maxMarks}` : '—'}</dd></div>
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Percentage</dt><dd className="font-medium text-navy">{app.academic.percentage ? `${app.academic.percentage}%` : '—'}</dd></div>
            </dl>
          </Card>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-navy">Documents</h2>
              <p className="text-sm text-gray-600">
                {verifiedDocs} verified · {pendingDocs} pending · {app.documents.length} uploaded
              </p>
            </div>
            {app.documents.length === 0 ? (
              <p className="mt-4 text-sm text-gray-600">No documents have been uploaded for this application yet.</p>
            ) : (
              <ul className="mt-4 space-y-4">
                {app.documents.map((doc) => (
                  <li key={doc.id} className="rounded-xl border border-orange-100 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="flex items-center gap-2 font-semibold text-navy">
                        <FileText className="h-4 w-4 text-brand-deep" /> {docLabel(doc.type)}
                      </p>
                      <Badge tone={docTone(doc.status)}>{doc.status}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-gray-500">{doc.fileName} · uploaded {fmtDate(doc.createdAt)}</p>
                    {doc.remarks && <p className="mt-1 text-sm text-gray-600">Remarks: {doc.remarks}</p>}
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <input
                        className={inputCls}
                        placeholder="Remarks for this document (optional)"
                        value={docRemarks[doc.id] ?? ''}
                        onChange={(e) => setDocRemarks((prev) => ({ ...prev, [doc.id]: e.target.value }))}
                      />
                      <div className="flex shrink-0 gap-2">
                        <Button
                          variant="secondary"
                          disabled={busyDoc === doc.id || doc.status === 'verified'}
                          onClick={() => void handleDoc(doc, 'verified')}
                        >
                          <CheckCircle2 className="h-4 w-4" /> Verify
                        </Button>
                        <Button
                          variant="danger"
                          disabled={busyDoc === doc.id || doc.status === 'rejected'}
                          onClick={() => void handleDoc(doc, 'rejected')}
                        >
                          <XCircle className="h-4 w-4" /> Reject
                        </Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <h2 className="text-lg font-bold text-navy">Programme & fee</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-2"><dt className="text-gray-500">Programme</dt><dd className="text-right font-medium text-navy">{app.programName || '—'}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-gray-500">Application fee</dt><dd className="font-medium">{app.feePaid ? <span className="text-success">Paid</span> : <span className="text-warning">Unpaid</span>}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-gray-500">Submitted</dt><dd className="font-medium text-navy">{fmtDateTime(app.submittedAt ?? app.createdAt)}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-gray-500">Last updated</dt><dd className="font-medium text-navy">{fmtDateTime(app.updatedAt)}</dd></div>
            </dl>
            {app.remarks && (
              <p className="mt-3 rounded-xl bg-warm px-3 py-2 text-sm text-gray-700">
                <span className="font-semibold text-navy">Latest remarks: </span>{app.remarks}
              </p>
            )}
          </Card>

          <Card>
            <h2 className="text-lg font-bold text-navy">Officer decision</h2>
            <div className="mt-3">
              <Field label="Officer remarks" hint="Shown to the student with the decision. Required when rejecting.">
                <textarea
                  className={inputCls}
                  rows={3}
                  placeholder="e.g. Marks card is blurred — please re-upload a clear scan."
                  value={officerNote}
                  onChange={(e) => setOfficerNote(e.target.value)}
                />
              </Field>
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <Button
                variant="outline"
                disabled={busyAction}
                onClick={() => void handleStatus('documents_required', officerNote || 'Corrections requested — please check the remarks and re-upload.', false)}
              >
                Request corrections
              </Button>
              <Button
                variant="secondary"
                disabled={busyAction}
                onClick={() => void handleStatus('verified', officerNote || 'Documents verified.', false)}
              >
                <CheckCircle2 className="h-4 w-4" /> Mark verified
              </Button>
              <Button
                disabled={busyAction}
                onClick={() => void handleStatus('approved', `Recommended for approval. ${officerNote}`.trim(), false)}
              >
                Recommend approval
              </Button>
              <Button
                variant="danger"
                disabled={busyAction}
                onClick={() => void handleStatus('rejected', officerNote, true)}
              >
                <XCircle className="h-4 w-4" /> Reject application
              </Button>
            </div>
            <p className="mt-3 text-xs text-gray-500">
              “Recommend approval” records your recommendation as the officer. Final approval is
              an administrator / authorised workflow step — this action does not by itself confirm
              the seat. Every decision above is recorded with your name ({actorName}) in the
              application history and audit log.
            </p>
          </Card>

          <Card>
            <h2 className="text-lg font-bold text-navy">Status timeline</h2>
            {history.length === 0 ? (
              <p className="mt-3 text-sm text-gray-600">No status changes recorded yet.</p>
            ) : (
              <ol className="mt-3 space-y-3">
                {history.map((h) => (
                  <li key={h.id} className="border-l-2 border-brand-light pl-3 text-sm">
                    <p className="font-semibold text-navy">
                      {h.fromStatus ? `${STATUS_LABELS[h.fromStatus]} → ` : ''}{STATUS_LABELS[h.toStatus]}
                    </p>
                    <p className="text-xs text-gray-500">
                      {fmtDateTime(h.createdAt)} · by {h.changedByName || '—'}
                    </p>
                    {h.note && <p className="mt-0.5 text-gray-600">{h.note}</p>}
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </motion.div>
  )
}
