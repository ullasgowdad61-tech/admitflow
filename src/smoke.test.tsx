// @vitest-environment jsdom
/**
 * Smoke tests for AdmitFlow.
 *
 * Run with: npx vitest run src/smoke.test.tsx
 *
 * These tests run WITHOUT a Supabase backend configured, which is the
 * honest state of a fresh checkout: public pages must render from the
 * verified knowledge base, and guarded/auth routes must show the
 * "backend not connected" state instead of pretending to work.
 * Backend-dependent flows (real auth, submission, officer/admin actions)
 * are covered by TEST-REPORT.md and need a live Supabase project.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { answerAdmitra } from './lib/admitra'
import { validateFile, validateForSubmit } from './lib/db'
import type { Application } from './lib/types'
import { emptyAcademic, emptyPersonal } from './lib/types'

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  })
  window.scrollTo = () => {}
})

afterEach(() => cleanup())

function renderRoute(route: string) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
}

const PUBLIC_ROUTES: [string, RegExp][] = [
  ['/', /Your Admission Journey, Simplified\./],
  ['/about', /Rukmini Knowledge Park/],
  ['/programmes', /B\.Tech — Computer Science & Engineering/],
  ['/programmes/cse', /B\.Tech — Computer Science & Engineering/],
  ['/process', /Under Review/],
  ['/eligibility', /preliminary/i],
  ['/faqs', /Can I edit my application after submitting\?/],
  ['/contact', /admissions@reva\.edu\.in/],
  ['/register', /Backend not connected/],
  ['/login', /Backend not connected/],
  ['/staff-login', /Backend not connected/],
]

const GUARDED_ROUTES = [
  '/student',
  '/student/profile',
  '/student/apply',
  '/student/apply/local-test',
  '/student/apply/local-test/documents',
  '/student/apply/local-test/preview',
  '/student/track',
  '/student/notifications',
  '/student/ai',
  '/officer',
  '/officer/review',
  '/officer/review/abc',
  '/officer/documents',
  '/admin',
  '/admin/programmes',
  '/admin/students',
  '/admin/staff',
  '/admin/applications',
  '/admin/reports',
  '/admin/audit-logs',
  '/admin/settings',
]

describe('routes render', () => {
  for (const [route, pattern] of PUBLIC_ROUTES) {
    it(`${route} renders`, async () => {
      renderRoute(route)
      // findAllByText: page text may legitimately appear more than once
      // (e.g. in the main content and the footer), so assert presence.
      const matches = await screen.findAllByText(pattern, {}, { timeout: 5000 })
      expect(matches.length).toBeGreaterThanOrEqual(1)
    })
  }
  for (const route of GUARDED_ROUTES) {
    it(`${route} shows the backend-not-connected state`, async () => {
      renderRoute(route)
      const matches = await screen.findAllByText(/Backend not connected/, {}, { timeout: 5000 })
      expect(matches.length).toBeGreaterThanOrEqual(1)
    })
  }
})

describe('programme catalogue', () => {
  it('lists all 8 programmes on /programmes', async () => {
    renderRoute('/programmes')
    for (const name of [
      'B.Tech — Computer Science & Engineering',
      'B.Tech — AI & Machine Learning',
      'B.Tech — Electronics & Communication',
      'B.Tech — Mechanical Engineering',
      'BCA — Computer Applications',
      'M.Tech — Computer Science',
      'MBA — Business Administration',
      'Diploma — Computer Science',
    ]) {
      const matches = await screen.findAllByText(name, {}, { timeout: 5000 })
      expect(matches.length).toBeGreaterThanOrEqual(1)
    }
  })
})

describe('document upload validation', () => {
  const jpg = new File(['x'.repeat(100)], 'photo.jpg', { type: 'image/jpeg' })
  const exe = new File(['x'], 'setup.exe', { type: 'application/x-msdownload' })
  const big = new File(['x'.repeat(6 * 1024 * 1024)], 'big.pdf', { type: 'application/pdf' })

  it('accepts a small JPG', () => {
    expect(validateFile(jpg)).toBeNull()
  })
  it('rejects a disallowed file type', () => {
    expect(validateFile(exe)).toContain('Only JPG, PNG or PDF')
  })
  it('rejects an oversize file', () => {
    expect(validateFile(big)).toContain('under 5 MB')
  })
})

describe('Admitra AI answers only from verified data', () => {
  it('answers bus fees from the knowledge base', () => {
    expect(answerAdmitra('What are the bus fees?')).toContain('28,000')
  })
  it('escalates what it cannot verify', () => {
    expect(answerAdmitra('Will it rain on campus tomorrow?')).toContain("can't verify")
  })
  it('explains how to apply', () => {
    expect(answerAdmitra('How do I apply?')).toContain('Register as a student')
  })
  it('describes the 7-step application form', () => {
    const answer = answerAdmitra('How do I apply?')
    expect(answer).toContain('Step 1 personal details, Step 2 contact details, Step 3 academic details')
    expect(answer).toContain('Pick your programme (Step 4)')
    expect(answer).toContain('Upload your documents (Step 5)')
    expect(answer).toContain('Review everything (Step 6), confirm, and submit (Step 7)')
  })
})

describe('application validation', () => {
  const base: Application = {
    id: 'local-test',
    applicationNumber: 'ADM2026-0000',
    studentId: 's1',
    studentName: 'Test User',
    studentEmail: 't@example.com',
    programId: '',
    programName: '',
    status: 'draft',
    personal: { ...emptyPersonal },
    academic: { ...emptyAcademic },
    feePaid: false,
    submittedAt: null,
    createdAt: '',
    updatedAt: '',
    remarks: '',
    documents: [],
  }

  it('rejects an empty application', () => {
    const result = validateForSubmit(base)
    expect(result.ok).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)
  })

  it('accepts a complete application', () => {
    const complete: Application = {
      ...base,
      personal: {
        fullName: 'Test User',
        dob: '2005-01-01',
        gender: 'Female',
        email: 't@example.com',
        mobile: '9876543210',
        address: '1 Main Road',
        state: 'Karnataka',
        city: 'Bengaluru',
        pin: '560064',
      },
      academic: {
        qualification: 'Class 12',
        institution: 'Test School',
        board: 'CBSE',
        passingYear: '2024',
        marksObtained: '480',
        maxMarks: '500',
        percentage: '96.0',
      },
      programId: 'cse',
      programName: 'B.Tech — Computer Science & Engineering',
      documents: (['photo', 'signature', 'id_proof', 'marks_card', 'transfer_certificate'] as const).map(
        (type, i) => ({
          id: `d${i}`,
          applicationId: 'local-test',
          type,
          fileName: `${type}.jpg`,
          storagePath: '',
          status: 'pending' as const,
          remarks: '',
          createdAt: '',
        }),
      ),
    }
    const result = validateForSubmit(complete)
    expect(result.ok).toBe(true)
    expect(result.errors).toEqual([])
  })
})
