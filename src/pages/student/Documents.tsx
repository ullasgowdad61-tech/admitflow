import { useEffect, useState } from 'react'
import type { ChangeEvent } from 'react'
import { useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { AlertTriangle, FileUp, Info, ShieldCheck } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import {
  MAX_FILE_MB,
  getApplication,
  saveApplicationDraft,
  uploadDocumentFile,
  validateFile,
} from '../../lib/db'
import { BackendNotConfiguredError } from '../../lib/supabase'
import type { Application, ApplicationDocument, DocumentType } from '../../lib/types'
import { DOCUMENT_TYPES, STATUS_LABELS } from '../../lib/types'
import {
  Badge,
  BackendNotice,
  Button,
  Card,
  PageHeader,
  Spinner,
} from '../../components/ui'

function docStatusTone(status: string): 'green' | 'amber' | 'red' | 'gray' {
  if (status === 'verified') return 'green'
  if (status === 'rejected') return 'red'
  if (status === 'pending') return 'amber'
  return 'gray'
}

export default function ApplicationDocuments() {
  const { id } = useParams<{ id: string }>()
  const { user, backendConfigured } = useAuth()
  const [app, setApp] = useState<Application | null>(null)
  const [docs, setDocs] = useState<ApplicationDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [backendError, setBackendError] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [uploadingType, setUploadingType] = useState<DocumentType | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    if (!id) {
      setLoadError('No application selected.')
      setLoading(false)
      return
    }
    getApplication(id)
      .then((loaded) => {
        if (cancelled) return
        setApp(loaded)
        setDocs(loaded.documents)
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

  const requiredDocs = DOCUMENT_TYPES.filter((d) => d.required)
  const docsPresent = requiredDocs.filter((d) => docs.some((doc) => doc.type === d.type)).length
  const completeness = Math.round((docsPresent / requiredDocs.length) * 100)
  const rejectedDocs = docs.filter((d) => d.status === 'rejected')

  const handleFile = async (type: DocumentType, file: File | undefined) => {
    if (!file || !app || !user) return
    const problem = validateFile(file)
    if (problem) {
      setUploadError(problem)
      return
    }
    setUploadingType(type)
    setUploadError(null)
    setNotice(null)
    try {
      if (backendConfigured) {
        const doc = await uploadDocumentFile(app.id, type, file, user.id)
        setDocs((prev) => [...prev.filter((d) => d.type !== type), doc])
        setNotice(
          app.status === 'draft'
            ? 'Document uploaded.'
            : 'Document re-uploaded — it is pending verification again.',
        )
      } else {
        const doc: ApplicationDocument = {
          id: `local-doc-${Date.now()}`,
          applicationId: app.id,
          type,
          fileName: file.name,
          storagePath: '',
          status: 'pending',
          remarks: '',
          createdAt: new Date().toISOString(),
        }
        const updated = [...docs.filter((d) => d.type !== type), doc]
        setDocs(updated)
        await saveApplicationDraft({ ...app, documents: updated, updatedAt: new Date().toISOString() })
        setNotice('File name recorded on this device. Upload to Supabase Storage pending — connect backend to upload.')
      }
    } catch (e) {
      if (e instanceof BackendNotConfiguredError) {
        setUploadError('Backend not connected — connect Supabase to upload documents.')
      } else {
        setUploadError(e instanceof Error ? e.message : 'Upload failed. Please try again.')
      }
    } finally {
      setUploadingType(null)
    }
  }

  if (loading) return <Spinner />

  if (backendError) {
    return (
      <div>
        <PageHeader title="Documents" />
        <BackendNotice context="this application's documents" />
      </div>
    )
  }

  if (loadError || !app) {
    return (
      <div>
        <PageHeader title="Documents" />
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

  return (
    <div>
      <PageHeader
        title="Documents"
        subtitle={`Application ${app.applicationNumber} · ${app.programName || 'Programme not selected yet'} · ${STATUS_LABELS[app.status]}`}
        actions={
          <>
            <Button to={`/student/apply/${app.id}`} variant="outline">
              Back to Form
            </Button>
            <Button to={`/student/apply/${app.id}/preview`} variant="secondary">
              Preview Application
            </Button>
          </>
        }
      />

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
        <Card className="mb-6">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-navy">
              Document completeness: {docsPresent} of {requiredDocs.length} required documents
            </span>
            <span className="font-bold text-brand-deep">{completeness}%</span>
          </div>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-orange-100">
            <div
              className="h-full rounded-full bg-brand transition-all"
              style={{ width: `${completeness}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-gray-500">
            JPG, PNG or PDF only, up to {MAX_FILE_MB} MB per file. Uploading a document again
            replaces the previous file and sets it back to pending verification.
          </p>
          {!backendConfigured && (
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm font-medium text-warning">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              Upload to Supabase Storage pending — connect backend to upload. File names are
              recorded on this device for now.
            </p>
          )}
        </Card>

        {rejectedDocs.length > 0 && (
          <Card className="mb-6 border-2 border-red-200">
            <p className="flex items-center gap-2 font-bold text-error">
              <AlertTriangle className="h-5 w-5" /> {rejectedDocs.length} document
              {rejectedDocs.length > 1 ? 's need' : ' needs'} correction
            </p>
            <p className="mt-1 text-sm text-gray-600">
              The admission office rejected the document(s) below. Read the officer&apos;s reason
              and re-upload a corrected file — it will go back to pending verification.
            </p>
          </Card>
        )}

        {uploadError && (
          <p role="alert" className="mb-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-medium text-error">
            {uploadError}
          </p>
        )}
        {notice && (
          <p role="status" className="mb-4 rounded-xl bg-green-50 px-3.5 py-2.5 text-sm font-medium text-success">
            {notice}
          </p>
        )}

        <div className="space-y-3">
          {DOCUMENT_TYPES.map((dt) => {
            const existing = docs
              .filter((d) => d.type === dt.type)
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
            return (
              <Card key={dt.type}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-navy">
                        {dt.label} {dt.required && <span className="text-error">*</span>}
                      </p>
                      {existing ? (
                        <Badge tone={docStatusTone(existing.status)}>
                          {existing.status === 'verified' ? 'Verified' : existing.status === 'rejected' ? 'Rejected — needs correction' : 'Pending verification'}
                        </Badge>
                      ) : (
                        <Badge tone="gray">Not uploaded</Badge>
                      )}
                    </div>
                    {existing ? (
                      <p className="mt-1 truncate text-xs text-gray-600">{existing.fileName}</p>
                    ) : (
                      <p className="mt-1 text-xs text-gray-500">
                        {dt.required ? 'Required for submission.' : 'Optional.'}
                      </p>
                    )}
                    {existing?.status === 'rejected' && existing.remarks && (
                      <p className="mt-2 flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-error">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        Officer&apos;s reason: {existing.remarks}
                      </p>
                    )}
                    {existing?.status === 'verified' && (
                      <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-success">
                        <ShieldCheck className="h-3.5 w-3.5" /> Verified by the admission office.
                      </p>
                    )}
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-brand-deep px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand">
                    <FileUp className="h-4 w-4" />
                    {uploadingType === dt.type ? 'Uploading…' : existing ? 'Re-upload' : 'Upload'}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.pdf"
                      className="hidden"
                      disabled={uploadingType !== null}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => {
                        void handleFile(dt.type, e.target.files?.[0])
                        e.target.value = ''
                      }}
                    />
                  </label>
                </div>
              </Card>
            )
          })}
        </div>
      </motion.div>
    </div>
  )
}
