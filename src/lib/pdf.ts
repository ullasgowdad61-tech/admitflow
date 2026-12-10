import { jsPDF } from 'jspdf'
import type { Application } from './types'
import { APPLICATION_FEE, UNIVERSITY, formatINR } from '../data/content'

/**
 * Generates the downloadable application acknowledgement PDF (jsPDF).
 * Includes the application number and submission details. Runs fully
 * client-side; no server needed.
 */
export function downloadAcknowledgement(app: Application): void {
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()
  let y = 20

  // Header band
  doc.setFillColor(234, 88, 12)
  doc.rect(0, 0, pageWidth, 28, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.text('AdmitFlow', 14, 18)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text(`${UNIVERSITY.name}, ${UNIVERSITY.city}`, pageWidth - 14, 18, { align: 'right' })

  y = 42
  doc.setTextColor(23, 32, 51)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text('Application Acknowledgement', 14, y)
  y += 8
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.text('Your Journey to Higher Education Starts Here.', 14, y)

  y += 12
  doc.setFillColor(255, 240, 229)
  doc.roundedRect(14, y, pageWidth - 28, 20, 3, 3, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.setTextColor(234, 88, 12)
  doc.text(`Application No: ${app.applicationNumber}`, 18, y + 8)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(23, 32, 51)
  doc.text(
    `Status: ${app.status.toUpperCase()}  •  Submitted: ${app.submittedAt ?? '—'}`,
    18,
    y + 15,
  )

  y += 32
  const rows: [string, string][] = [
    ['Applicant', app.personal.fullName],
    ['Email', app.personal.email],
    ['Mobile', app.personal.mobile],
    ['Programme', app.programName],
    ['Qualification', `${app.academic.qualification} — ${app.academic.institution}`],
    ['Board / University', app.academic.board],
    ['Passing Year', app.academic.passingYear],
    ['Percentage', app.academic.percentage ? `${app.academic.percentage}%` : '—'],
    ['Application Fee', `${formatINR(APPLICATION_FEE)} (${app.feePaid ? 'Paid' : 'Pending — pay via the link sent to your email'})`],
    ['Documents uploaded', String(app.documents.length)],
  ]
  doc.setFontSize(11)
  rows.forEach(([label, value]) => {
    doc.setFont('helvetica', 'bold')
    doc.text(label, 14, y)
    doc.setFont('helvetica', 'normal')
    doc.text(value || '—', 70, y)
    y += 8
  })

  y += 8
  doc.setFontSize(10)
  doc.setTextColor(90, 90, 90)
  doc.text(
    'Keep this acknowledgement safe. Quote your application number in all correspondence.',
    14,
    y,
  )
  y += 6
  doc.text(
    `Helpdesk: ${UNIVERSITY.email} • ${UNIVERSITY.phone} (${UNIVERSITY.helpdeskHours})`,
    14,
    y,
  )
  y += 6
  doc.text(
    'This acknowledgement is system-generated and does not guarantee admission.',
    14,
    y,
  )

  doc.save(`AdmitFlow-Acknowledgement-${app.applicationNumber}.pdf`)
}
