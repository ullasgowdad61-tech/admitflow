import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ChangeEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  FileUp,
  Info,
  Save,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import {
  MAX_FILE_MB,
  getApplication,
  listProgrammes,
  saveApplicationDraft,
  submitApplication,
  uploadDocumentFile,
  validateFile,
  validateForSubmit,
} from '../../lib/db'
import { downloadAcknowledgement } from '../../lib/pdf'
import { BackendNotConfiguredError } from '../../lib/supabase'
import type {
  AcademicInfo,
  Application,
  ApplicationDocument,
  DocumentType,
  PersonalInfo,
  Programme,
} from '../../lib/types'
import { DOCUMENT_TYPES, STATUS_LABELS } from '../../lib/types'
import { APPLICATION_FEE, formatINR } from '../../data/content'
import {
  Badge,
  BackendNotice,
  Button,
  Card,
  Field,
  PageHeader,
  Spinner,
  StatusBadge,
  inputCls,
} from '../../components/ui'

const STEPS = ['Personal Details', 'Contact Details', 'Academic Details', 'Programme', 'Documents', 'Review', 'Submit']

const QUALIFICATIONS = ['Class 12', 'Diploma', 'Bachelor\u2019s', 'Master\u2019s']

export default function ApplicationForm() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user, backendConfigured } = useAuth()

  const [app, setApp] = useState<Application | null>(null)
  const [loading, setLoading] = useState(true)
  const [backendError, setBackendError] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [step, setStep] = useState(1)
  const [personal, setPersonal] = useState<PersonalInfo | null>(null)
  const [academic, setAcademic] = useState<AcademicInfo | null>(null)
  const [programId, setProgramId] = useState('')
  const [programmes, setProgrammes] = useState<Programme[]>([])
  const [docs, setDocs] = useState<ApplicationDocument[]>([])

  const [stepErrors, setStepErrors] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [savedMsg, setSavedMsg] = useState<string | null>(null)
  const [uploadingType, setUploadingType] = useState<DocumentType | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const [confirmSubmit, setConfirmSubmit] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitErrors, setSubmitErrors] = useState<string[]>([])
  const [submittedApp, setSubmittedApp] = useState<Application | null>(null)

  useEffect(() => {
    let cancelled = false
    if (!id) {
      setLoadError('No application selected.')
      setLoading(false)
      return
    }
    Promise.all([getApplication(id), listProgrammes()])
      .then(([loaded, progs]) => {
        if (cancelled) return
        setApp(loaded)
        setPersonal(loaded.personal)
        setAcademic(loaded.academic)
        setProgramId(loaded.programId)
        setDocs(loaded.documents)
        setProgrammes(progs)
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

  const selectedProgramme = useMemo(
    () => programmes.find((p) => p.id === programId),
    [programmes, programId],
  )

  const buildApp = useCallback((): Application | null => {
    if (!app || !personal || !academic) return null
    return {
      ...app,
      personal,
      academic,
      programId,
      programName: selectedProgramme?.name ?? app.programName,
      documents: docs,
      updatedAt: new Date().toISOString(),
    }
  }, [app, personal, academic, programId, selectedProgramme, docs])

  const requiredDocs = DOCUMENT_TYPES.filter((d) => d.required)
  const docsPresent = requiredDocs.filter((d) => docs.some((doc) => doc.type === d.type)).length
  const completeness = Math.round((docsPresent / requiredDocs.length) * 100)

  const percentageNum = academic?.percentage ? parseFloat(academic.percentage) : NaN
  const eligible =
    selectedProgramme && !Number.isNaN(percentageNum)
      ? percentageNum >= selectedProgramme.minPercentage
      : null

  /* ---------- field handlers ---------- */

  const setPersonalField = (key: keyof PersonalInfo, value: string) => {
    setPersonal((prev) => (prev ? { ...prev, [key]: value } : prev))
  }

  const setAcademicField = (key: keyof AcademicInfo, value: string) => {
    setAcademic((prev) => {
      if (!prev) return prev
      const next = { ...prev, [key]: value }
      const obtained = parseFloat(next.marksObtained)
      const max = parseFloat(next.maxMarks)
      next.percentage =
        obtained > 0 && max > 0 ? ((obtained / max) * 100).toFixed(1) : ''
      return next
    })
  }

  /* ---------- validation ---------- */

  const validateStep = (s: number): string[] => {
    if (!personal || !academic) return ['Application data is still loading.']
    const errs: string[] = []
    if (s === 1) {
      if (!personal.fullName.trim()) errs.push('Full name is required.')
      if (!personal.dob) errs.push('Date of birth is required.')
      if (!personal.gender) errs.push('Please select a gender.')
    }
    if (s === 2) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personal.email))
        errs.push('Enter a valid email address.')
      if (!/^[6-9]\d{9}$/.test(personal.mobile.replace(/\s/g, '')))
        errs.push('Mobile must be a 10-digit number starting with 6–9.')
      if (!personal.address.trim()) errs.push('Address is required.')
      if (!personal.state.trim()) errs.push('State is required.')
      if (!personal.city.trim()) errs.push('City is required.')
      if (!/^\d{6}$/.test(personal.pin)) errs.push('PIN code must be exactly 6 digits.')
    }
    if (s === 3) {
      if (!academic.qualification) errs.push('Please select your previous qualification.')
      if (!academic.institution.trim()) errs.push('Institution name is required.')
      if (!academic.board.trim()) errs.push('Board / university is required.')
      if (!academic.passingYear) errs.push('Passing year is required.')
      if (!academic.marksObtained || !academic.maxMarks)
        errs.push('Marks obtained and maximum marks are required.')
      else {
        const obtained = parseFloat(academic.marksObtained)
        const max = parseFloat(academic.maxMarks)
        if (Number.isNaN(obtained) || Number.isNaN(max) || max <= 0)
          errs.push('Marks must be valid numbers greater than zero.')
        else if (obtained > max) errs.push('Marks obtained cannot exceed maximum marks.')
      }
    }
    if (s === 4) {
      if (!programId) errs.push('Please select a programme.')
    }
    return errs
  }

  const goNext = () => {
    const errs = validateStep(step)
    setStepErrors(errs)
    if (errs.length === 0) setStep(Math.min(step + 1, 7))
  }

  const goToStep = (s: number) => {
    setStepErrors([])
    setStep(s)
  }

  /* ---------- draft save ---------- */

  const saveDraft = async () => {
    const current = buildApp()
    if (!current) return
    setSaving(true)
    setSavedMsg(null)
    try {
      await saveApplicationDraft(current)
      setApp(current)
      setSavedMsg('Draft saved')
    } catch {
      setSavedMsg('Could not save draft — please try again.')
    } finally {
      setSaving(false)
    }
  }

  /* ---------- document upload ---------- */

  const handleFile = async (type: DocumentType, file: File | undefined) => {
    if (!file || !app || !user) return
    const problem = validateFile(file)
    if (problem) {
      setUploadError(problem)
      return
    }
    setUploadingType(type)
    setUploadError(null)
    try {
      if (backendConfigured) {
        const doc = await uploadDocumentFile(app.id, type, file, user.id)
        setDocs((prev) => [...prev.filter((d) => d.type !== type), doc])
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
        const current = buildApp()
        if (current) await saveApplicationDraft({ ...current, documents: updated })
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

  /* ---------- submit ---------- */

  const handleSubmitClick = () => {
    const current = buildApp()
    if (!current) return
    const v = validateForSubmit(current)
    setSubmitErrors(v.errors)
    if (v.ok) setConfirmSubmit(true)
  }

  const confirmSubmitApplication = async () => {
    const current = buildApp()
    if (!current) return
    setSubmitting(true)
    setSubmitErrors([])
    try {
      const result = await submitApplication(current)
      setSubmittedApp(result)
      setApp(result)
      setConfirmSubmit(false)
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

  /* ---------- render states ---------- */

  if (loading || !personal || !academic) return <Spinner />

  if (backendError) {
    return (
      <div>
        <PageHeader title="Application Form" />
        <BackendNotice context="this application" />
      </div>
    )
  }

  if (loadError || !app) {
    return (
      <div>
        <PageHeader title="Application Form" />
        <Card>
          <p className="text-sm text-error">{loadError ?? 'Application not found.'}</p>
          <div className="mt-4">
            <Button to="/student/apply" variant="outline">
              Back to Applications
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  if (submittedApp) {
    return (
      <div>
        <PageHeader title="Application Submitted" />
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-50 text-success">
              <Check className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-xl font-extrabold text-navy">
              Your application has been submitted!
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-gray-600">
              Application number{' '}
              <span className="font-bold text-navy">{submittedApp.applicationNumber}</span> for{' '}
              {submittedApp.programName}. Keep this number safe — quote it in all correspondence.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Button to="/student/track">Track Application</Button>
              <Button
                variant="outline"
                onClick={() => downloadAcknowledgement(submittedApp)}
              >
                <Download className="h-4 w-4" /> Download Acknowledgement PDF
              </Button>
              <Button to="/student" variant="ghost">
                Back to Dashboard
              </Button>
            </div>
          </Card>
        </motion.div>
      </div>
    )
  }

  const isSubmitted = app.status !== 'draft'

  return (
    <div>
      <PageHeader
        title="Application Form"
        subtitle={`Application ${app.applicationNumber} · ${app.status === 'draft' ? 'Draft — complete all 7 steps to submit' : STATUS_LABELS[app.status]}`}
        actions={<StatusBadge status={app.status} />}
      />

      {/* Progress indicator */}
      <ol className="mb-6 flex items-center gap-1 sm:gap-2">
        {STEPS.map((label, i) => {
          const n = i + 1
          const done = n < step
          const current = n === step
          return (
            <li key={label} className="flex flex-1 items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={() => goToStep(n)}
                className="flex min-w-0 flex-1 items-center gap-2 rounded-xl px-1 py-1 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                aria-current={current ? 'step' : undefined}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    current
                      ? 'bg-brand-deep text-white'
                      : done
                        ? 'bg-green-50 text-success ring-1 ring-green-200'
                        : 'bg-white text-gray-500 ring-1 ring-orange-200'
                  }`}
                >
                  {done ? <Check className="h-4 w-4" /> : n}
                </span>
                <span
                  className={`hidden text-xs font-semibold md:block ${
                    current ? 'text-brand-deep' : 'text-gray-500'
                  }`}
                >
                  {label}
                </span>
              </button>
              {n < STEPS.length && <span className="h-px flex-1 bg-orange-200" />}
            </li>
          )
        })}
      </ol>

      {isSubmitted && (
        <p className="mb-4 flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm font-medium text-warning">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          This application has already been submitted ({STATUS_LABELS[app.status]}). You can review
          your answers below, but the form is read-only — use the Documents page to re-upload a
          document if the admission office asks for a correction.
        </p>
      )}

      <motion.div
        key={step}
        initial={{ opacity: 0, x: 12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2 }}
      >
        <Card>
          {stepErrors.length > 0 && (
            <div role="alert" className="mb-5 rounded-xl bg-red-50 px-4 py-3">
              <p className="flex items-center gap-2 text-sm font-bold text-error">
                <AlertTriangle className="h-4 w-4" /> Please fix the following:
              </p>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-6 text-sm text-error">
                {stepErrors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          )}

          {/* ---------- STEP 1: Personal ---------- */}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-navy">Step 1 — Personal Details</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" required>
                  <input
                    value={personal.fullName}
                    onChange={(e) => setPersonalField('fullName', e.target.value)}
                    className={inputCls}
                    placeholder="As per your marks card"
                    disabled={isSubmitted}
                  />
                </Field>
                <Field label="Date of birth" required>
                  <input
                    type="date"
                    value={personal.dob}
                    onChange={(e) => setPersonalField('dob', e.target.value)}
                    className={inputCls}
                    disabled={isSubmitted}
                  />
                </Field>
                <Field label="Gender" required>
                  <select
                    value={personal.gender}
                    onChange={(e) => setPersonalField('gender', e.target.value)}
                    className={inputCls}
                    disabled={isSubmitted}
                  >
                    <option value="">Select gender</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </Field>
              </div>
            </div>
          )}

          {/* ---------- STEP 2: Contact ---------- */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-navy">Step 2 — Contact Details</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Email" required>
                  <input
                    type="email"
                    value={personal.email}
                    onChange={(e) => setPersonalField('email', e.target.value)}
                    className={inputCls}
                    disabled={isSubmitted}
                  />
                </Field>
                <Field label="Mobile number" required hint="10 digits, starting with 6–9.">
                  <input
                    value={personal.mobile}
                    onChange={(e) =>
                      setPersonalField('mobile', e.target.value.replace(/[^0-9]/g, '').slice(0, 10))
                    }
                    inputMode="numeric"
                    className={inputCls}
                    placeholder="9876543210"
                    disabled={isSubmitted}
                  />
                </Field>
                <Field label="PIN code" required hint="6 digits.">
                  <input
                    value={personal.pin}
                    onChange={(e) =>
                      setPersonalField('pin', e.target.value.replace(/[^0-9]/g, '').slice(0, 6))
                    }
                    inputMode="numeric"
                    className={inputCls}
                    placeholder="560064"
                    disabled={isSubmitted}
                  />
                </Field>
                <Field label="State" required>
                  <input
                    value={personal.state}
                    onChange={(e) => setPersonalField('state', e.target.value)}
                    className={inputCls}
                    placeholder="Karnataka"
                    disabled={isSubmitted}
                  />
                </Field>
                <Field label="City" required>
                  <input
                    value={personal.city}
                    onChange={(e) => setPersonalField('city', e.target.value)}
                    className={inputCls}
                    placeholder="Bengaluru"
                    disabled={isSubmitted}
                  />
                </Field>
              </div>
              <Field label="Address" required>
                <textarea
                  value={personal.address}
                  onChange={(e) => setPersonalField('address', e.target.value)}
                  rows={3}
                  className={inputCls}
                  placeholder="House no., street, area"
                  disabled={isSubmitted}
                />
              </Field>
            </div>
          )}

          {/* ---------- STEP 3: Academic ---------- */}
          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-navy">Step 3 — Academic Details</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Previous qualification" required>
                  <select
                    value={academic.qualification}
                    onChange={(e) => setAcademicField('qualification', e.target.value)}
                    className={inputCls}
                    disabled={isSubmitted}
                  >
                    <option value="">Select qualification</option>
                    {QUALIFICATIONS.map((q) => (
                      <option key={q} value={q}>
                        {q}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Passing year" required>
                  <input
                    type="number"
                    min={2000}
                    max={2026}
                    value={academic.passingYear}
                    onChange={(e) => setAcademicField('passingYear', e.target.value)}
                    className={inputCls}
                    placeholder="2026"
                    disabled={isSubmitted}
                  />
                </Field>
                <Field label="Institution name" required>
                  <input
                    value={academic.institution}
                    onChange={(e) => setAcademicField('institution', e.target.value)}
                    className={inputCls}
                    placeholder="School / college name"
                    disabled={isSubmitted}
                  />
                </Field>
                <Field label="Board / university" required>
                  <input
                    value={academic.board}
                    onChange={(e) => setAcademicField('board', e.target.value)}
                    className={inputCls}
                    placeholder="e.g. Karnataka PU Board"
                    disabled={isSubmitted}
                  />
                </Field>
                <Field label="Marks obtained" required>
                  <input
                    type="number"
                    min={0}
                    value={academic.marksObtained}
                    onChange={(e) => setAcademicField('marksObtained', e.target.value)}
                    className={inputCls}
                    placeholder="e.g. 540"
                    disabled={isSubmitted}
                  />
                </Field>
                <Field label="Maximum marks" required>
                  <input
                    type="number"
                    min={0}
                    value={academic.maxMarks}
                    onChange={(e) => setAcademicField('maxMarks', e.target.value)}
                    className={inputCls}
                    placeholder="e.g. 600"
                    disabled={isSubmitted}
                  />
                </Field>
                <Field label="Percentage" hint="Auto-computed from your marks.">
                  <input
                    value={academic.percentage ? `${academic.percentage}%` : ''}
                    readOnly
                    className={`${inputCls} bg-gray-50 font-bold`}
                    placeholder="—"
                  />
                </Field>
              </div>
            </div>
          )}

          {/* ---------- STEP 4: Programme ---------- */}
          {step === 4 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-navy">Step 4 — Programme Selection</h2>
              <Field label="Choose a programme" required>
                <select
                  value={programId}
                  onChange={(e) => setProgramId(e.target.value)}
                  className={inputCls}
                  disabled={isSubmitted}
                >
                  <option value="">Select a programme</option>
                  {programmes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.level}, {p.duration}) — {formatINR(p.fees)}/year
                    </option>
                  ))}
                </select>
              </Field>

              {selectedProgramme && (
                <div className="rounded-2xl bg-warm p-4 ring-1 ring-orange-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-navy">{selectedProgramme.name}</h3>
                    <Badge tone="navy">{selectedProgramme.code}</Badge>
                    <Badge>{selectedProgramme.level}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-gray-600">{selectedProgramme.description}</p>
                  <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="font-semibold text-navy">Duration</dt>
                      <dd className="text-gray-600">{selectedProgramme.duration}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-navy">Tuition fee</dt>
                      <dd className="text-gray-600">
                        {formatINR(selectedProgramme.fees)} per year
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-navy">Eligibility</dt>
                      <dd className="text-gray-600">{selectedProgramme.eligibility}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-navy">Minimum percentage</dt>
                      <dd className="text-gray-600">{selectedProgramme.minPercentage}%</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-navy">Seats</dt>
                      <dd className="text-gray-600">
                        {selectedProgramme.seats - selectedProgramme.seatsFilled} of{' '}
                        {selectedProgramme.seats} available
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-navy">Last date to apply</dt>
                      <dd className="text-gray-600">{selectedProgramme.deadline}</dd>
                    </div>
                  </dl>
                  <p className="mt-3 text-sm text-gray-600">
                    Application fee:{' '}
                    <span className="font-bold text-navy">{formatINR(APPLICATION_FEE)}</span>{' '}
                    (non-refundable, paid online at submission)
                  </p>

                  {eligible === null ? (
                    <p className="mt-3 flex items-start gap-2 rounded-xl bg-white px-3.5 py-2.5 text-sm text-gray-600 ring-1 ring-orange-100">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" />
                      Enter your marks in Step 3 to see the preliminary eligibility check for this
                      programme.
                    </p>
                  ) : eligible ? (
                    <p className="mt-3 flex items-start gap-2 rounded-xl bg-green-50 px-3.5 py-2.5 text-sm font-medium text-success">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                      Your percentage ({academic.percentage}%) meets the minimum requirement of{' '}
                      {selectedProgramme.minPercentage}% for this programme.
                    </p>
                  ) : (
                    <p className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm font-medium text-warning">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      Your percentage ({academic.percentage}%) is below the minimum requirement of{' '}
                      {selectedProgramme.minPercentage}% for this programme. You can still submit,
                      but admission is unlikely.
                    </p>
                  )}
                  <p className="mt-2 text-xs text-gray-500">
                    Preliminary assessment only — final decision rests with admission staff.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ---------- STEP 5: Documents ---------- */}
          {step === 5 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-navy">Step 5 — Document Upload</h2>
              <div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-navy">
                    Document completeness: {docsPresent} of {requiredDocs.length} required
                  </span>
                  <span className="font-bold text-brand-deep">{completeness}%</span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-orange-100">
                  <div
                    className="h-full rounded-full bg-brand transition-all"
                    style={{ width: `${completeness}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs text-gray-500">
                  JPG, PNG or PDF only, up to {MAX_FILE_MB} MB per file.
                </p>
              </div>

              {!backendConfigured && (
                <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm font-medium text-warning">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  Upload to Supabase Storage pending — connect backend to upload. File names are
                  recorded on this device for now.
                </p>
              )}
              {uploadError && (
                <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-medium text-error">
                  {uploadError}
                </p>
              )}

              <div className="space-y-3">
                {DOCUMENT_TYPES.map((dt) => {
                  const existing = docs
                    .filter((d) => d.type === dt.type)
                    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
                  return (
                    <div
                      key={dt.type}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-warm p-4 ring-1 ring-orange-100"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-navy">
                          {dt.label}{' '}
                          {dt.required && <span className="text-error">*</span>}
                        </p>
                        {existing ? (
                          <p className="mt-0.5 truncate text-xs text-gray-600">
                            {existing.fileName} ·{' '}
                            <span className="capitalize">{existing.status}</span>
                            {existing.remarks ? ` — ${existing.remarks}` : ''}
                          </p>
                        ) : (
                          <p className="mt-0.5 text-xs text-gray-500">Not uploaded yet</p>
                        )}
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-brand-deep ring-1 ring-brand transition hover:bg-brand-light">
                        <FileUp className="h-4 w-4" />
                        {uploadingType === dt.type
                          ? 'Uploading…'
                          : existing
                            ? 'Replace'
                            : 'Upload'}
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.pdf"
                          className="hidden"
                          disabled={uploadingType !== null || isSubmitted}
                          onChange={(e: ChangeEvent<HTMLInputElement>) => {
                            void handleFile(dt.type, e.target.files?.[0])
                            e.target.value = ''
                          }}
                        />
                      </label>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* ---------- STEP 6: Review ---------- */}
          {step === 6 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-navy">Step 6 — Review</h2>
              <p className="text-sm text-gray-600">
                Check everything below. Use the Edit buttons to go back and fix any step before
                submitting.
              </p>

              <section className="rounded-2xl bg-warm p-4 ring-1 ring-orange-100">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-navy">Personal Details</h3>
                  <Button variant="ghost" onClick={() => goToStep(1)} className="px-3 py-1 text-xs">
                    Edit
                  </Button>
                </div>
                <dl className="mt-2 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
                  <ReviewRow label="Full name" value={personal.fullName} />
                  <ReviewRow label="Date of birth" value={personal.dob} />
                  <ReviewRow label="Gender" value={personal.gender} />
                </dl>
              </section>

              <section className="rounded-2xl bg-warm p-4 ring-1 ring-orange-100">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-navy">Contact Details</h3>
                  <Button variant="ghost" onClick={() => goToStep(2)} className="px-3 py-1 text-xs">
                    Edit
                  </Button>
                </div>
                <dl className="mt-2 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
                  <ReviewRow label="Email" value={personal.email} />
                  <ReviewRow label="Mobile" value={personal.mobile} />
                  <ReviewRow label="Address" value={personal.address} />
                  <ReviewRow label="City" value={personal.city} />
                  <ReviewRow label="State" value={personal.state} />
                  <ReviewRow label="PIN" value={personal.pin} />
                </dl>
              </section>

              <section className="rounded-2xl bg-warm p-4 ring-1 ring-orange-100">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-navy">Academic Details</h3>
                  <Button variant="ghost" onClick={() => goToStep(3)} className="px-3 py-1 text-xs">
                    Edit
                  </Button>
                </div>
                <dl className="mt-2 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
                  <ReviewRow label="Qualification" value={academic.qualification} />
                  <ReviewRow label="Institution" value={academic.institution} />
                  <ReviewRow label="Board / university" value={academic.board} />
                  <ReviewRow label="Passing year" value={academic.passingYear} />
                  <ReviewRow label="Marks" value={academic.marksObtained && academic.maxMarks ? `${academic.marksObtained} / ${academic.maxMarks}` : ''} />
                  <ReviewRow label="Percentage" value={academic.percentage ? `${academic.percentage}%` : ''} />
                </dl>
              </section>

              <section className="rounded-2xl bg-warm p-4 ring-1 ring-orange-100">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-navy">Programme</h3>
                  <Button variant="ghost" onClick={() => goToStep(4)} className="px-3 py-1 text-xs">
                    Edit
                  </Button>
                </div>
                <dl className="mt-2 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
                  <ReviewRow label="Programme" value={selectedProgramme?.name ?? app.programName} />
                  <ReviewRow label="Tuition fee" value={selectedProgramme ? `${formatINR(selectedProgramme.fees)} / year` : ''} />
                  <ReviewRow label="Application fee" value={formatINR(APPLICATION_FEE)} />
                </dl>
              </section>

              <section className="rounded-2xl bg-warm p-4 ring-1 ring-orange-100">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-navy">
                    Documents — {docsPresent} of {requiredDocs.length} required uploaded
                  </h3>
                  <Button variant="ghost" onClick={() => goToStep(5)} className="px-3 py-1 text-xs">
                    Edit
                  </Button>
                </div>
                <ul className="mt-2 space-y-1 text-sm">
                  {DOCUMENT_TYPES.map((dt) => {
                    const existing = docs.find((d) => d.type === dt.type)
                    return (
                      <li key={dt.type} className="flex items-center gap-2 text-gray-600">
                        {existing ? (
                          <Check className="h-4 w-4 shrink-0 text-success" />
                        ) : (
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-red-50 text-xs font-bold text-error">
                            !
                          </span>
                        )}
                        {dt.label}
                        {existing && <span className="text-gray-400">— {existing.fileName}</span>}
                      </li>
                    )
                  })}
                </ul>
              </section>

              <p className="rounded-xl bg-warm px-3.5 py-2.5 text-sm text-gray-600 ring-1 ring-orange-100">
                When everything above looks right, continue to Step 7 to confirm and submit your
                application.
              </p>
            </div>
          )}

          {/* ---------- STEP 7: Submit ---------- */}
          {step === 7 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-navy">Step 7 — Submit</h2>
              <p className="text-sm text-gray-600">
                You reviewed your application in Step 6. Submitting application{' '}
                <span className="font-bold text-navy">{app.applicationNumber}</span> for{' '}
                <span className="font-bold text-navy">
                  {selectedProgramme?.name ?? app.programName}
                </span>{' '}
                — the application fee of {formatINR(APPLICATION_FEE)} is non-refundable. After
                submission you can no longer edit the form — only re-upload documents if the
                admission office asks for corrections.
              </p>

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

              {confirmSubmit ? (
                <div className="rounded-2xl border-2 border-brand bg-brand-light/60 p-5">
                  <h3 className="font-bold text-navy">Confirm submission</h3>
                  <p className="mt-1 text-sm text-gray-700">
                    Submit application{' '}
                    <span className="font-bold">{app.applicationNumber}</span> for{' '}
                    <span className="font-bold">{selectedProgramme?.name ?? app.programName}</span>?
                    After submission you can no longer edit the form — only re-upload documents
                    if the admission office asks for corrections. The application fee of{' '}
                    {formatINR(APPLICATION_FEE)} is non-refundable.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button onClick={() => void confirmSubmitApplication()} disabled={submitting}>
                      {submitting ? 'Submitting…' : 'Yes, Submit Application'}
                    </Button>
                    <Button variant="outline" onClick={() => setConfirmSubmit(false)} disabled={submitting}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <Button onClick={handleSubmitClick} disabled={isSubmitted}>
                  Submit Application
                </Button>
              )}
            </div>
          )}
        </Card>
      </motion.div>

      {/* Footer nav */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {step > 1 && (
            <Button variant="outline" onClick={() => goToStep(step - 1)}>
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          )}
          <Button variant="ghost" onClick={() => navigate('/student/apply')}>
            All Applications
          </Button>
        </div>
        <div className="flex items-center gap-3">
          {savedMsg && (
            <span role="status" className="flex items-center gap-1.5 text-sm font-medium text-success">
              <Check className="h-4 w-4" /> {savedMsg}
            </span>
          )}
          {!isSubmitted && (
            <Button variant="secondary" onClick={() => void saveDraft()} disabled={saving}>
              <Save className="h-4 w-4" /> {saving ? 'Saving…' : 'Save Draft'}
            </Button>
          )}
          {step < 7 && (
            <Button onClick={goNext}>
              Continue <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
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
