import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2, FileText, XCircle } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { listAllApplications, listAssignments, verifyDocument } from '../../lib/db'
import { requireSupabase, BackendNotConfiguredError } from '../../lib/supabase'
import type { ApplicationDocument, DocumentStatus, DocumentType } from '../../lib/types'
import { DOCUMENT_TYPES } from '../../lib/types'
import {
  BackendNotice,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  PageHeader,
  Spinner,
  inputCls,
} from '../../components/ui'

interface DocRow extends ApplicationDocument {
  applicationNumber: string
  studentName: string
  studentEmail: string
  studentId: string
}

type Row = Record<string, unknown>

function str(r: Row, k: string): string {
  const v = r[k]
  return typeof v === 'string' ? v : ''
}

function docLabel(type: string): string {
  return DOCUMENT_TYPES.find((d) => d.type === type)?.label ?? type.replace(/_/g, ' ')
}

function docTone(status: DocumentStatus): 'green' | 'amber' | 'red' {
  if (status === 'verified') return 'green'
  if (status === 'rejected') return 'red'
  return 'amber'
}

export default function OfficerDocuments() {
  const { user, profile } = useAuth()
  const [docs, setDocs] = useState<DocRow[]>([])
  const [filter, setFilter] = useState<DocumentStatus | 'all'>('pending')
  const [remarks, setRemarks] = useState<Record<string, string>>({})
  const [busyId, setBusyId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [backendMissing, setBackendMissing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const actorId = user?.id ?? ''
  const actorName = profile?.fullName ?? user?.email ?? 'Officer'

  async function load() {
    if (!user) return
    setLoading(true)
    setError('')
    try {
      const assigned = await listAssignments(user.id)
      const ids = assigned.map((a) => a.applicationId)
      if (ids.length === 0) {
        setDocs([])
        return
      }
      const apps = await listAllApplications()
      const mine = apps.filter((a) => ids.includes(a.id))
      const meta = new Map(mine.map((a) => [a.id, a]))
      const client = requireSupabase()
      const { data, error: qErr } = await client
        .from('application_documents')
        .select('*')
        .in('application_id', ids)
        .order('created_at', { ascending: false })
      if (qErr) throw new Error(qErr.message)
      const rows = ((data ?? []) as unknown as Row[]).map((r): DocRow => {
        const a = meta.get(str(r, 'application_id'))
        return {
          id: str(r, 'id'),
          applicationId: str(r, 'application_id'),
          type: (r['type'] as DocumentType) ?? 'other',
          fileName: str(r, 'file_name'),
          storagePath: str(r, 'storage_path'),
          status: (r['status'] as DocumentStatus) ?? 'pending',
          remarks: str(r, 'remarks'),
          createdAt: str(r, 'created_at'),
          applicationNumber: a?.applicationNumber ?? str(r, 'application_id'),
          studentName: a?.studentName ?? '',
          studentEmail: a?.studentEmail ?? '',
          studentId: a?.studentId ?? '',
        }
      })
      setDocs(rows)
    } catch (e) {
      if (e instanceof BackendNotConfiguredError) setBackendMissing(true)
      else setError(e instanceof Error ? e.message : 'Could not load documents.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  const filtered = useMemo(
    () => (filter === 'all' ? docs : docs.filter((d) => d.status === filter)),
    [docs, filter],
  )

  const completeness = useMemo(() => {
    const required = DOCUMENT_TYPES.filter((d) => d.required).map((d) => d.type)
    const byApp = new Map<string, { total: number; verified: number; uploaded: number; applicationNumber: string; studentName: string }>()
    for (const d of docs) {
      const cur = byApp.get(d.applicationId) ?? {
        total: required.length,
        verified: 0,
        uploaded: 0,
        applicationNumber: d.applicationNumber,
        studentName: d.studentName,
      }
      cur.uploaded += 1
      if (d.status === 'verified' && required.includes(d.type)) cur.verified += 1
      byApp.set(d.applicationId, cur)
    }
    return [...byApp.values()].sort((a, b) => a.verified - b.verified)
  }, [docs])

  async function handleVerify(doc: DocRow, status: DocumentStatus) {
    setBusyId(doc.id)
    setError('')
    setNotice('')
    try {
      await verifyDocument(
        doc,
        status,
        remarks[doc.id] ?? '',
        actorId,
        actorName,
        doc.studentId,
        doc.applicationNumber,
      )
      setNotice(`Document ${status === 'verified' ? 'verified' : 'rejected'}: ${docLabel(doc.type)} (${doc.applicationNumber}).`)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update the document.')
    } finally {
      setBusyId(null)
    }
  }

  if (backendMissing) return <BackendNotice context="the document verification queue" />
  if (loading) return <Spinner />

  const pendingCount = docs.filter((d) => d.status === 'pending').length

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <PageHeader
        title="Document Verification"
        subtitle={`${pendingCount} document${pendingCount === 1 ? '' : 's'} awaiting verification across your assigned applications.`}
      />

      {error && (
        <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-error">{error}</p>
      )}
      {notice && (
        <p className="mb-4 rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-success">{notice}</p>
      )}

      <Card className="mb-5">
        <h2 className="font-bold text-navy">Completeness per application</h2>
        <p className="mt-1 text-xs text-gray-500">
          Required documents: {DOCUMENT_TYPES.filter((d) => d.required).map((d) => d.label).join(', ')}.
          An application is ready to mark verified only when every required document is verified.
        </p>
        {completeness.length === 0 ? (
          <p className="mt-3 text-sm text-gray-600">No documents uploaded yet for your assigned applications.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {completeness.map((c) => (
              <li key={c.applicationNumber} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-warm px-3 py-2">
                <span className="font-medium text-navy">
                  {c.applicationNumber} · {c.studentName}
                </span>
                <span className={c.verified === c.total ? 'font-semibold text-success' : 'font-semibold text-warning'}>
                  {c.verified}/{c.total} required verified · {c.uploaded} uploaded
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="mb-4 max-w-xs">
        <Field label="Filter by status">
          <select className={inputCls} value={filter} onChange={(e) => setFilter(e.target.value as DocumentStatus | 'all')}>
            <option value="all">All documents</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </select>
        </Field>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No documents in this view"
          body="There are no documents with the selected status for your assigned applications."
        />
      ) : (
        <ul className="space-y-3">
          {filtered.map((doc) => (
            <li key={doc.id}>
              <Card>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 font-semibold text-navy">
                    <FileText className="h-4 w-4 text-brand-deep" /> {docLabel(doc.type)}
                  </p>
                  <Badge tone={docTone(doc.status)}>{doc.status}</Badge>
                </div>
                <p className="mt-1 text-sm text-gray-600">
                  {doc.applicationNumber} · {doc.studentName}
                  {doc.studentEmail ? ` (${doc.studentEmail})` : ''}
                </p>
                <p className="mt-0.5 text-xs text-gray-500">{doc.fileName}</p>
                {doc.remarks && <p className="mt-1 text-sm text-gray-600">Remarks: {doc.remarks}</p>}
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    className={inputCls}
                    placeholder="Remarks (optional — required detail helps the student fix a rejection)"
                    value={remarks[doc.id] ?? ''}
                    onChange={(e) => setRemarks((prev) => ({ ...prev, [doc.id]: e.target.value }))}
                  />
                  <div className="flex shrink-0 gap-2">
                    <Button
                      variant="secondary"
                      disabled={busyId === doc.id || doc.status === 'verified'}
                      onClick={() => void handleVerify(doc, 'verified')}
                    >
                      <CheckCircle2 className="h-4 w-4" /> Verify
                    </Button>
                    <Button
                      variant="danger"
                      disabled={busyId === doc.id || doc.status === 'rejected'}
                      onClick={() => void handleVerify(doc, 'rejected')}
                    >
                      <XCircle className="h-4 w-4" /> Reject
                    </Button>
                    <Button to={`/officer/review/${doc.applicationId}`} variant="outline">
                      Open application
                    </Button>
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </motion.div>
  )
}
