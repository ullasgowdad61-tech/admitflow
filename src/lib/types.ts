/** Shared types for AdmitFlow. No enums (TS `erasableSyntaxOnly`); use string unions. */

export type Role = 'student' | 'officer' | 'admin'

export type ProgrammeLevel = 'UG' | 'PG' | 'Diploma'

export interface Programme {
  id: string
  code: string
  name: string
  level: ProgrammeLevel
  duration: string
  eligibility: string
  /** Minimum percentage required (administrator-configured eligibility rule). */
  minPercentage: number
  seats: number
  seatsFilled: number
  /** Annual tuition fee in INR. */
  fees: number
  deadline: string
  description: string
  active: boolean
}

export interface BusFeeSlab {
  area: string
  feePerYear: number
}

export type ApplicationStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'documents_required'
  | 'resubmitted'
  | 'verified'
  | 'approved'
  | 'rejected'

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'draft',
  'submitted',
  'under_review',
  'documents_required',
  'resubmitted',
  'verified',
  'approved',
  'rejected',
]

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  under_review: 'Under Review',
  documents_required: 'Documents Required',
  resubmitted: 'Resubmitted',
  verified: 'Verified',
  approved: 'Approved',
  rejected: 'Rejected',
}

export interface PersonalInfo {
  fullName: string
  dob: string
  gender: string
  email: string
  mobile: string
  address: string
  state: string
  city: string
  pin: string
}

export interface AcademicInfo {
  qualification: string
  institution: string
  board: string
  passingYear: string
  marksObtained: string
  maxMarks: string
  percentage: string
}

export type DocumentType =
  | 'photo'
  | 'signature'
  | 'id_proof'
  | 'marks_card'
  | 'transfer_certificate'
  | 'other'

export const DOCUMENT_TYPES: { type: DocumentType; label: string; required: boolean }[] = [
  { type: 'photo', label: 'Photograph', required: true },
  { type: 'signature', label: 'Signature', required: true },
  { type: 'id_proof', label: 'Identity Proof (Aadhaar / Passport)', required: true },
  { type: 'marks_card', label: 'Previous Marks Card', required: true },
  { type: 'transfer_certificate', label: 'Transfer Certificate', required: true },
  { type: 'other', label: 'Other Document (optional)', required: false },
]

export type DocumentStatus = 'pending' | 'verified' | 'rejected'

export interface ApplicationDocument {
  id: string
  applicationId: string
  type: DocumentType
  fileName: string
  storagePath: string
  status: DocumentStatus
  remarks: string
  createdAt: string
}

export interface Application {
  id: string
  applicationNumber: string
  studentId: string
  studentName: string
  studentEmail: string
  programId: string
  programName: string
  status: ApplicationStatus
  personal: PersonalInfo
  academic: AcademicInfo
  feePaid: boolean
  submittedAt: string | null
  createdAt: string
  updatedAt: string
  /** Officer remarks visible to the student. */
  remarks: string
  documents: ApplicationDocument[]
}

export interface StatusHistoryEntry {
  id: string
  applicationId: string
  fromStatus: ApplicationStatus | null
  toStatus: ApplicationStatus
  changedBy: string
  changedByName: string
  note: string
  createdAt: string
}

export interface NotificationItem {
  id: string
  userId: string
  title: string
  body: string
  link: string
  read: boolean
  createdAt: string
}

export interface AuditLog {
  id: string
  actorId: string
  actorName: string
  action: string
  entity: string
  entityId: string
  details: string
  createdAt: string
}

export interface OfficerAssignment {
  id: string
  officerId: string
  officerName: string
  applicationId: string
  applicationNumber: string
  assignedAt: string
}

export interface Profile {
  id: string
  email: string
  fullName: string
  role: Role
  phone: string
  createdAt: string
}

export const emptyPersonal: PersonalInfo = {
  fullName: '',
  dob: '',
  gender: '',
  email: '',
  mobile: '',
  address: '',
  state: '',
  city: '',
  pin: '',
}

export const emptyAcademic: AcademicInfo = {
  qualification: '',
  institution: '',
  board: '',
  passingYear: '',
  marksObtained: '',
  maxMarks: '',
  percentage: '',
}
