/**
 * Data layer for AdmitFlow.
 *
 * - When Supabase is configured (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY),
 *   every call below talks to PostgreSQL / Auth / Storage through the
 *   @supabase/supabase-js client, and Row Level Security on the database
 *   enforces who may see or change each row.
 * - When it is NOT configured, read calls for the public programme catalogue
 *   fall back to the verified knowledge base (src/data/content.ts), while
 *   every write / user-data call throws BackendNotConfiguredError so the UI
 *   shows the setup notice instead of pretending to work.
 * - Application drafts may be cached on the device (localStorage) ONLY as a
 *   clearly-labelled device-only cache; localStorage is never the database.
 */
import { BackendNotConfiguredError, requireSupabase } from './supabase'
import { PROGRAMMES, programmeById } from '../data/content'
import type {
  Application,
  ApplicationDocument,
  ApplicationStatus,
  AuditLog,
  DocumentStatus,
  DocumentType,
  NotificationItem,
  OfficerAssignment,
  Profile,
  Programme,
  Role,
  StatusHistoryEntry,
} from './types'
import { DOCUMENT_TYPES, STATUS_LABELS, emptyAcademic, emptyPersonal } from './types'

type Row = Record<string, unknown>

function str(r: Row, k: string): string {
  const v = r[k]
  return typeof v === 'string' ? v : ''
}
function num(r: Row, k: string): number {
  const v = r[k]
  return typeof v === 'number' ? v : 0
}
function bool(r: Row, k: string): boolean {
  return r[k] === true
}

/* ---------------- Programme catalogue ---------------- */

function mapProgramme(r: Row): Programme {
  return {
    id: str(r, 'id'),
    code: str(r, 'code'),
    name: str(r, 'name'),
    level: (r['level'] as Programme['level']) ?? 'UG',
    duration: str(r, 'duration'),
    eligibility: str(r, 'eligibility'),
    minPercentage: num(r, 'min_percentage'),
    seats: num(r, 'seats'),
    seatsFilled: num(r, 'seats_filled'),
    fees: num(r, 'fees'),
    deadline: str(r, 'deadline'),
    description: str(r, 'description'),
    active: bool(r, 'active'),
  }
}

/** Public catalogue: Supabase when configured, verified knowledge base otherwise. */
export async function listProgrammes(): Promise<Programme[]> {
  try {
    const client = requireSupabase()
    const { data, error } = await client
      .from('admission_programs')
      .select('*')
      .eq('active', true)
      .order('name')
    if (error || !data || data.length === 0) return PROGRAMMES
    return (data as unknown as Row[]).map(mapProgramme)
  } catch (e) {
    if (e instanceof BackendNotConfiguredError) return PROGRAMMES
    return PROGRAMMES
  }
}

export async function getProgramme(id: string): Promise<Programme | undefined> {
  const all = await listProgrammes()
  return all.find((p) => p.id === id) ?? programmeById(id)
}

/* ---------------- Device-only draft cache (NOT the database) ---------------- */

const DRAFT_PREFIX = 'admitflow:draft:'

export function saveDraftLocal(app: Application): void {
  try {
    localStorage.setItem(DRAFT_PREFIX + app.id, JSON.stringify(app))
  } catch {
    /* storage unavailable — draft stays in memory only */
  }
}

export function loadDraftLocal(id: string): Application | null {
  try {
    const raw = localStorage.getItem(DRAFT_PREFIX + id)
    return raw ? (JSON.parse(raw) as Application) : null
  } catch {
    return null
  }
}

export function listLocalDrafts(studentId: string): Application[] {
  const out: Application[] = []
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key || !key.startsWith(DRAFT_PREFIX)) continue
      const raw = localStorage.getItem(key)
      if (!raw) continue
      const app = JSON.parse(raw) as Application
      if (app.studentId === studentId) out.push(app)
    }
  } catch {
    /* ignore */
  }
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function clearDraftLocal(id: string): void {
  try {
    localStorage.removeItem(DRAFT_PREFIX + id)
  } catch {
    /* ignore */
  }
}

/* ---------------- Applications ---------------- */

function mapApplication(r: Row, docs: ApplicationDocument[] = []): Application {
  const programId = str(r, 'program_id')
  return {
    id: str(r, 'id'),
    applicationNumber: str(r, 'application_number'),
    studentId: str(r, 'student_id'),
    studentName: str(r, 'student_name'),
    studentEmail: str(r, 'student_email'),
    programId,
    programName: str(r, 'program_name') || programmeById(programId)?.name || '',
    status: (r['status'] as ApplicationStatus) ?? 'draft',
    personal: (r['personal'] as Application['personal']) ?? { ...emptyPersonal },
    academic: (r['academic'] as Application['academic']) ?? { ...emptyAcademic },
    feePaid: bool(r, 'fee_paid'),
    submittedAt: (r['submitted_at'] as string | null) ?? null,
    createdAt: str(r, 'created_at'),
    updatedAt: str(r, 'updated_at'),
    remarks: str(r, 'remarks'),
    documents: docs,
  }
}

function mapDocument(r: Row): ApplicationDocument {
  return {
    id: str(r, 'id'),
    applicationId: str(r, 'application_id'),
    type: (r['type'] as DocumentType) ?? 'other',
    fileName: str(r, 'file_name'),
    storagePath: str(r, 'storage_path'),
    status: (r['status'] as DocumentStatus) ?? 'pending',
    remarks: str(r, 'remarks'),
    createdAt: str(r, 'created_at'),
  }
}

export function newLocalId(): string {
  return `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

async function uniqueApplicationNumber(): Promise<string> {
  const year = new Date().getFullYear()
  for (let attempt = 0; attempt < 10; attempt++) {
    const num = `ADM${year}-${Math.floor(1000 + Math.random() * 9000)}`
    try {
      const client = requireSupabase()
      const { data } = await client
        .from('applications')
        .select('id')
        .eq('application_number', num)
        .maybeSingle()
      if (!data) return num
    } catch (e) {
      if (e instanceof BackendNotConfiguredError) return num
      return num
    }
  }
  return `ADM${year}-${Math.floor(1000 + Math.random() * 9000)}`
}

/** Creates a draft application and returns it. Backend row when configured, device-only draft otherwise. */
export async function createDraftApplication(
  studentId: string,
  studentName: string,
  studentEmail: string,
): Promise<Application> {
  const now = new Date().toISOString()
  const applicationNumber = await uniqueApplicationNumber()
  try {
    const client = requireSupabase()
    const { data, error } = await client
      .from('applications')
      .insert({
        application_number: applicationNumber,
        student_id: studentId,
        student_name: studentName,
        student_email: studentEmail,
        program_id: null,
        program_name: '',
        status: 'draft',
        personal: { ...emptyPersonal, fullName: studentName, email: studentEmail },
        academic: { ...emptyAcademic },
        fee_paid: false,
        remarks: '',
      })
      .select('*')
      .single()
    if (error || !data) throw new Error(error?.message ?? 'Could not create draft')
    await client.from('application_status_history').insert({
      application_id: (data as unknown as Row)['id'],
      from_status: null,
      to_status: 'draft',
      changed_by: studentId,
      note: 'Draft created',
    })
    return mapApplication(data as unknown as Row)
  } catch (e) {
    if (e instanceof BackendNotConfiguredError) {
      const app: Application = {
        id: newLocalId(),
        applicationNumber,
        studentId,
        studentName,
        studentEmail,
        programId: '',
        programName: '',
        status: 'draft',
        personal: { ...emptyPersonal, fullName: studentName, email: studentEmail },
        academic: { ...emptyAcademic },
        feePaid: false,
        submittedAt: null,
        createdAt: now,
        updatedAt: now,
        remarks: '',
        documents: [],
      }
      saveDraftLocal(app)
      return app
    }
    throw e
  }
}

export async function getApplication(id: string): Promise<Application> {
  if (id.startsWith('local-')) {
    const draft = loadDraftLocal(id)
    if (draft) return draft
  }
  const client = requireSupabase()
  const { data, error } = await client
    .from('applications')
    .select('*')
    .eq('id', id)
    .single()
  if (error || !data) throw new Error(error?.message ?? 'Application not found')
  const { data: docs } = await client
    .from('application_documents')
    .select('*')
    .eq('application_id', id)
    .order('created_at')
  return mapApplication(
    data as unknown as Row,
    ((docs ?? []) as unknown as Row[]).map(mapDocument),
  )
}

export async function getApplicationHistory(applicationId: string): Promise<StatusHistoryEntry[]> {
  const client = requireSupabase()
  const { data } = await client
    .from('application_status_history')
    .select('*')
    .eq('application_id', applicationId)
    .order('created_at')
  return ((data ?? []) as unknown as Row[]).map((r) => ({
    id: str(r, 'id'),
    applicationId: str(r, 'application_id'),
    fromStatus: (r['from_status'] as ApplicationStatus | null) ?? null,
    toStatus: (r['to_status'] as ApplicationStatus) ?? 'draft',
    changedBy: str(r, 'changed_by'),
    changedByName: str(r, 'changed_by_name'),
    note: str(r, 'note'),
    createdAt: str(r, 'created_at'),
  }))
}

export async function listMyApplications(studentId: string): Promise<Application[]> {
  try {
    const client = requireSupabase()
    const { data, error } = await client
      .from('applications')
      .select('*')
      .eq('student_id', studentId)
      .order('created_at', { ascending: false })
    if (error || !data) return listLocalDrafts(studentId)
    return (data as unknown as Row[]).map((r) => mapApplication(r))
  } catch (e) {
    if (e instanceof BackendNotConfiguredError) return listLocalDrafts(studentId)
    throw e
  }
}

/** Saves a draft (Supabase row when configured, device cache otherwise). */
export async function saveApplicationDraft(app: Application): Promise<void> {
  const updated = { ...app, updatedAt: new Date().toISOString() }
  try {
    const client = requireSupabase()
    if (app.id.startsWith('local-')) return saveDraftLocal(updated)
    const { error } = await client
      .from('applications')
      .update({
        program_id: app.programId || null,
        program_name: app.programName,
        personal: app.personal,
        academic: app.academic,
        fee_paid: app.feePaid,
        remarks: app.remarks,
        updated_at: updated.updatedAt,
      })
      .eq('id', app.id)
    if (error) throw new Error(error.message)
  } catch (e) {
    if (e instanceof BackendNotConfiguredError) return saveDraftLocal(updated)
    throw e
  }
}

export interface SubmitValidation {
  ok: boolean
  errors: string[]
}

export function validateForSubmit(app: Application): SubmitValidation {
  const errors: string[] = []
  const p = app.personal
  const a = app.academic
  if (!p.fullName.trim()) errors.push('Full name is required.')
  if (!p.dob) errors.push('Date of birth is required.')
  if (!p.gender) errors.push('Gender is required.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) errors.push('A valid email is required.')
  if (!/^[6-9]\d{9}$/.test(p.mobile.replace(/\s/g, ''))) errors.push('A valid 10-digit mobile number is required.')
  if (!p.address.trim()) errors.push('Address is required.')
  if (!p.city.trim()) errors.push('City is required.')
  if (!/^\d{6}$/.test(p.pin)) errors.push('PIN code must be 6 digits.')
  if (!a.qualification) errors.push('Previous qualification is required.')
  if (!a.institution.trim()) errors.push('Institution name is required.')
  if (!a.board.trim()) errors.push('Board / university is required.')
  if (!a.passingYear) errors.push('Passing year is required.')
  if (!a.marksObtained || !a.maxMarks) errors.push('Marks obtained and maximum marks are required.')
  if (!app.programId) errors.push('Please select a programme.')
  const requiredDocs = DOCUMENT_TYPES.filter((d) => d.required).map((d) => d.type)
  for (const t of requiredDocs) {
    if (!app.documents.some((d) => d.type === t)) {
      errors.push(`Missing required document: ${DOCUMENT_TYPES.find((d) => d.type === t)?.label}.`)
    }
  }
  return { ok: errors.length === 0, errors }
}

/** Submits a validated application. Requires Supabase — never pretends to submit offline. */
export async function submitApplication(app: Application): Promise<Application> {
  const validation = validateForSubmit(app)
  if (!validation.ok) throw new Error(validation.errors.join(' '))
  const client = requireSupabase() // throws BackendNotConfiguredError when not set up
  const now = new Date().toISOString()
  const { error } = await client
    .from('applications')
    .update({ status: 'submitted', submitted_at: now, updated_at: now })
    .eq('id', app.id)
  if (error) throw new Error(error.message)
  await client.from('application_status_history').insert({
    application_id: app.id,
    from_status: 'draft',
    to_status: 'submitted',
    changed_by: app.studentId,
    note: 'Application submitted',
  })
  await client.from('admission_audit_logs').insert({
    actor_id: app.studentId,
    actor_name: app.studentName,
    action: 'application.submit',
    entity: 'application',
    entity_id: app.id,
    details: { application_number: app.applicationNumber },
  })
  await client.from('notifications').insert({
    user_id: app.studentId,
    title: 'Application submitted',
    body: `Your application ${app.applicationNumber} for ${app.programName} has been submitted.`,
    link: '/student/track',
    read: false,
  })
  clearDraftLocal(app.id)
  return { ...app, status: 'submitted', submittedAt: now, updatedAt: now }
}

/** Public status lookup by application number (secure RPC — returns status only, no personal data). */
export async function lookupApplicationByNumber(
  applicationNumber: string,
): Promise<{ applicationNumber: string; programme: string; status: ApplicationStatus; updatedAt: string } | null> {
  const client = requireSupabase()
  const { data, error } = await client.rpc('get_application_status', {
    p_number: applicationNumber.trim().toUpperCase(),
  })
  if (error || !data) return null
  // A TABLE-returning RPC returns an array of rows — take the first.
  const rows = data as unknown as Row[]
  const row = Array.isArray(rows) ? rows[0] : (data as unknown as Row)
  if (!row) return null
  return {
    applicationNumber: str(row, 'application_number'),
    programme: str(row, 'program_name'),
    status: (row['status'] as ApplicationStatus) ?? 'submitted',
    updatedAt: str(row, 'updated_at'),
  }
}

/* ---------------- Status changes, documents, notifications, audit ---------------- */

export async function changeApplicationStatus(
  app: Application,
  to: ApplicationStatus,
  note: string,
  actorId: string,
  actorName: string,
): Promise<void> {
  const client = requireSupabase()
  const now = new Date().toISOString()
  const { error } = await client
    .from('applications')
    .update({ status: to, updated_at: now })
    .eq('id', app.id)
  if (error) throw new Error(error.message)
  await client.from('application_status_history').insert({
    application_id: app.id,
    from_status: app.status,
    to_status: to,
    changed_by: actorId,
    changed_by_name: actorName,
    note,
  })
  await client.from('admission_audit_logs').insert({
    actor_id: actorId,
    actor_name: actorName,
    action: `application.status.${to}`,
    entity: 'application',
    entity_id: app.id,
    details: { application_number: app.applicationNumber, from: app.status, to, note },
  })
  await client.from('notifications').insert({
    user_id: app.studentId,
    title: `Application ${STATUS_LABELS[to]}`,
    body: `Your application ${app.applicationNumber} is now ${STATUS_LABELS[to]}. ${note}`,
    link: '/student/track',
    read: false,
  })
}

export const MAX_FILE_MB = 5
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'application/pdf']

export function validateFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) return 'Only JPG, PNG or PDF files are allowed.'
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `File must be under ${MAX_FILE_MB} MB.`
  return null
}

/** Uploads a document to private Supabase Storage and records it. Requires Supabase. */
export async function uploadDocumentFile(
  applicationId: string,
  type: DocumentType,
  file: File,
  studentId: string,
): Promise<ApplicationDocument> {
  const problem = validateFile(file)
  if (problem) throw new Error(problem)
  const client = requireSupabase()
  // Storage policy requires the first path segment to be the student UID.
  const path = `${studentId}/${applicationId}/${type}-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
  const { error: uploadError } = await client.storage
    .from('documents')
    .upload(path, file, { contentType: file.type, upsert: false })
  if (uploadError) throw new Error(uploadError.message)
  const { data, error } = await client
    .from('application_documents')
    .insert({
      application_id: applicationId,
      type,
      file_name: file.name,
      storage_path: path,
      status: 'pending',
      remarks: '',
    })
    .select('*')
    .single()
  if (error || !data) throw new Error(error?.message ?? 'Could not record document')
  await client.from('admission_audit_logs').insert({
    actor_id: studentId,
    actor_name: '',
    action: 'document.upload',
    entity: 'application_document',
    entity_id: (data as unknown as Row)['id'] as string,
    details: { application_id: applicationId, type, file_name: file.name },
  })
  return mapDocument(data as unknown as Row)
}

export async function verifyDocument(
  doc: ApplicationDocument,
  status: DocumentStatus,
  remarks: string,
  actorId: string,
  actorName: string,
  studentId: string,
  applicationNumber: string,
): Promise<void> {
  const client = requireSupabase()
  const { error } = await client
    .from('application_documents')
    .update({ status, remarks })
    .eq('id', doc.id)
  if (error) throw new Error(error.message)
  await client.from('admission_audit_logs').insert({
    actor_id: actorId,
    actor_name: actorName,
    action: `document.${status}`,
    entity: 'application_document',
    entity_id: doc.id,
    details: { application_id: doc.applicationId, type: doc.type, remarks },
  })
  await client.from('notifications').insert({
    user_id: studentId,
    title: `Document ${status === 'verified' ? 'verified' : 'needs correction'}`,
    body: `Your ${doc.type.replace(/_/g, ' ')} for application ${applicationNumber} was ${status === 'verified' ? 'verified' : 'rejected'}${remarks ? `: ${remarks}` : '.'}`,
    link: '/student/track',
    read: false,
  })
}

export async function listAllApplications(filters?: {
  status?: ApplicationStatus | ''
  programId?: string
  query?: string
}): Promise<Application[]> {
  const client = requireSupabase()
  let q = client.from('applications').select('*').order('created_at', { ascending: false })
  if (filters?.status) q = q.eq('status', filters.status)
  if (filters?.programId) q = q.eq('program_id', filters.programId)
  const { data, error } = await q
  if (error) throw new Error(error.message)
  let rows = (data as unknown as Row[]).map((r) => mapApplication(r))
  if (filters?.query) {
    const needle = filters.query.toLowerCase()
    rows = rows.filter(
      (a) =>
        a.applicationNumber.toLowerCase().includes(needle) ||
        a.studentName.toLowerCase().includes(needle) ||
        a.studentEmail.toLowerCase().includes(needle),
    )
  }
  return rows
}

export async function listNotifications(userId: string): Promise<NotificationItem[]> {
  const client = requireSupabase()
  const { data } = await client
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50)
  return ((data ?? []) as unknown as Row[]).map((r) => ({
    id: str(r, 'id'),
    userId: str(r, 'user_id'),
    title: str(r, 'title'),
    body: str(r, 'body'),
    link: str(r, 'link'),
    read: bool(r, 'read'),
    createdAt: str(r, 'created_at'),
  }))
}

export async function markNotificationRead(id: string): Promise<void> {
  const client = requireSupabase()
  await client.from('notifications').update({ read: true }).eq('id', id)
}

export async function listAuditLogs(limit = 100): Promise<AuditLog[]> {
  const client = requireSupabase()
  const { data } = await client
    .from('admission_audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)
  return ((data ?? []) as unknown as Row[]).map((r) => ({
    id: str(r, 'id'),
    actorId: str(r, 'actor_id'),
    actorName: str(r, 'actor_name'),
    action: str(r, 'action'),
    entity: str(r, 'entity'),
    entityId: str(r, 'entity_id'),
    details: JSON.stringify(r['details'] ?? {}),
    createdAt: str(r, 'created_at'),
  }))
}

export async function listProfiles(role?: Role): Promise<Profile[]> {
  const client = requireSupabase()
  let q = client.from('profiles').select('*').order('created_at', { ascending: false })
  if (role) q = q.eq('role', role)
  const { data } = await q
  return ((data ?? []) as unknown as Row[]).map((r) => ({
    id: str(r, 'id'),
    email: str(r, 'email'),
    fullName: str(r, 'full_name'),
    role: (r['role'] as Role) ?? 'student',
    phone: str(r, 'phone'),
    createdAt: str(r, 'created_at'),
  }))
}

export async function updateProfileRole(profileId: string, role: Role): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('profiles').update({ role }).eq('id', profileId)
  if (error) throw new Error(error.message)
}

export async function listAssignments(officerId?: string): Promise<OfficerAssignment[]> {
  const client = requireSupabase()
  let q = client.from('officer_assignments').select('*').order('assigned_at', { ascending: false })
  if (officerId) q = q.eq('officer_id', officerId)
  const { data } = await q
  return ((data ?? []) as unknown as Row[]).map((r) => ({
    id: str(r, 'id'),
    officerId: str(r, 'officer_id'),
    officerName: str(r, 'officer_name'),
    applicationId: str(r, 'application_id'),
    applicationNumber: str(r, 'application_number'),
    assignedAt: str(r, 'assigned_at'),
  }))
}

export async function assignOfficer(
  officerId: string,
  officerName: string,
  app: Application,
  adminId: string,
  adminName: string,
): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('officer_assignments').insert({
    officer_id: officerId,
    officer_name: officerName,
    application_id: app.id,
    application_number: app.applicationNumber,
  })
  if (error) throw new Error(error.message)
  await client.from('admission_audit_logs').insert({
    actor_id: adminId,
    actor_name: adminName,
    action: 'officer.assign',
    entity: 'application',
    entity_id: app.id,
    details: { application_number: app.applicationNumber, officer_id: officerId, officer_name: officerName },
  })
}

export async function upsertProgramme(p: Partial<Programme> & { id?: string }): Promise<void> {
  const client = requireSupabase()
  const payload = {
    code: p.code,
    name: p.name,
    level: p.level,
    duration: p.duration,
    eligibility: p.eligibility,
    min_percentage: p.minPercentage,
    seats: p.seats,
    seats_filled: p.seatsFilled ?? 0,
    fees: p.fees,
    deadline: p.deadline,
    description: p.description,
    active: p.active ?? true,
  }
  const { error } = p.id
    ? await client.from('admission_programs').update(payload).eq('id', p.id)
    : await client.from('admission_programs').insert(payload)
  if (error) throw new Error(error.message)
}

export async function getAppSetting(key: string): Promise<string | null> {
  try {
    const client = requireSupabase()
    const { data } = await client.from('app_settings').select('value').eq('key', key).maybeSingle()
    if (!data) return null
    const row = data as unknown as Row
    return typeof row['value'] === 'string' ? (row['value'] as string) : JSON.stringify(row['value'])
  } catch (e) {
    if (e instanceof BackendNotConfiguredError) return null
    return null
  }
}

export async function setAppSetting(key: string, value: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('app_settings').upsert({ key, value })
  if (error) throw new Error(error.message)
}
