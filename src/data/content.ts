/**
 * AdmitFlow knowledge base — verified public content reused from the
 * REVA University admission portal (Admissions 2026–27).
 *
 * This is public catalogue content (programmes, fees, dates, FAQs), NOT
 * backend data. Live user data (applications, documents, statuses) lives
 * only in Supabase when configured — see src/lib/db.ts.
 *
 * OPEN VERIFICATION ITEM (carried over from the source portal, not
 * silently normalised): the old portal's hero claimed 1,240 total seats,
 * but the 8 programme seat counts sum to 1,096 (753 filled). AdmitFlow
 * uses the per-programme numbers (1,096) as the source of truth. Confirm
 * the intended 2026–27 intake with the university before publishing.
 * B.Sc / MCA appear only in the fee table below, with no programme
 * entries — same as the source portal.
 */
import type { BusFeeSlab, Programme } from '../lib/types'

export const UNIVERSITY = {
  name: 'REVA University',
  city: 'Bengaluru, India',
  address: 'Rukmini Knowledge Park, Kattigenahalli, Yelahanka, Bengaluru – 560 064',
  email: 'admissions@reva.edu.in',
  phone: '080-4719-2600',
  helpdeskHours: 'Mon–Sat, 9 AM–5 PM',
  helpdeskOffice: 'Admission Office, Main Block, REVA University, Bengaluru',
}

export const TAGLINE = 'Your Journey to Higher Education Starts Here.'
export const HERO_HEADLINE = 'Your Admission Journey, Simplified.'
export const ADMISSION_YEAR = '2026–27'
export const ROUND_1_DEADLINE = '31 July 2026'
export const APPLICATION_FEE = 500

export const PROGRAMMES: Programme[] = [
  {
    id: 'cse',
    code: 'BTECH-CSE',
    name: 'B.Tech — Computer Science & Engineering',
    level: 'UG',
    duration: '4 years',
    eligibility: 'Class 12 with PCM, min 60%',
    minPercentage: 60,
    seats: 240,
    seatsFilled: 218,
    fees: 163500,
    deadline: '31 Jul 2026',
    description:
      'Core computer science — programming, data structures, operating systems, databases, networks and software engineering, with industry internships.',
    active: true,
  },
  {
    id: 'aiml',
    code: 'BTECH-AIML',
    name: 'B.Tech — AI & Machine Learning',
    level: 'UG',
    duration: '4 years',
    eligibility: 'Class 12 with PCM, min 60%',
    minPercentage: 60,
    seats: 120,
    seatsFilled: 104,
    fees: 163500,
    deadline: '31 Jul 2026',
    description:
      'Artificial intelligence and machine learning — Python, statistics, neural networks, NLP and computer vision, with hands-on labs and projects.',
    active: true,
  },
  {
    id: 'ece',
    code: 'BTECH-ECE',
    name: 'B.Tech — Electronics & Communication',
    level: 'UG',
    duration: '4 years',
    eligibility: 'Class 12 with PCM, min 55%',
    minPercentage: 55,
    seats: 180,
    seatsFilled: 121,
    fees: 163500,
    deadline: '31 Jul 2026',
    description:
      'Electronics, embedded systems, communication networks and signal processing, with VLSI and IoT laboratory work.',
    active: true,
  },
  {
    id: 'mech',
    code: 'BTECH-MECH',
    name: 'B.Tech — Mechanical Engineering',
    level: 'UG',
    duration: '4 years',
    eligibility: 'Class 12 with PCM, min 50%',
    minPercentage: 50,
    seats: 120,
    seatsFilled: 64,
    fees: 163500,
    deadline: '31 Jul 2026',
    description:
      'Design, manufacturing, thermal sciences and robotics, with workshop practice and CAD/CAM laboratories.',
    active: true,
  },
  {
    id: 'bca',
    code: 'BCA',
    name: 'BCA — Computer Applications',
    level: 'UG',
    duration: '3 years',
    eligibility: 'Class 12, any stream, min 50%',
    minPercentage: 50,
    seats: 160,
    seatsFilled: 98,
    fees: 80000,
    deadline: '31 Jul 2026',
    description:
      'Computer applications — programming, web development, databases and mobile apps for students from any stream.',
    active: true,
  },
  {
    id: 'mtech',
    code: 'MTECH-CS',
    name: 'M.Tech — Computer Science',
    level: 'PG',
    duration: '2 years',
    eligibility: 'B.E./B.Tech, min 55% + GATE preferred',
    minPercentage: 55,
    seats: 36,
    seatsFilled: 19,
    fees: 106000,
    deadline: '31 Jul 2026',
    description:
      'Advanced computer science — algorithms, distributed systems, cloud computing and research, with GATE-qualified candidates preferred.',
    active: true,
  },
  {
    id: 'mba',
    code: 'MBA',
    name: 'MBA — Business Administration',
    level: 'PG',
    duration: '2 years',
    eligibility: 'Any degree, min 50% + CAT/MAT',
    minPercentage: 50,
    seats: 120,
    seatsFilled: 77,
    fees: 205000,
    deadline: '31 Jul 2026',
    description:
      'Management — finance, marketing, HR and operations, with case studies, internships and industry mentoring.',
    active: true,
  },
  {
    id: 'dip-cs',
    code: 'DIP-CS',
    name: 'Diploma — Computer Science',
    level: 'Diploma',
    duration: '3 years',
    eligibility: 'Class 10, min 45%',
    minPercentage: 45,
    seats: 120,
    seatsFilled: 52,
    fees: 46500,
    deadline: '31 Jul 2026',
    description:
      'Diploma in computer science after Class 10 — programming fundamentals, hardware basics and practical lab work.',
    active: true,
  },
]

export const TOTAL_SEATS = PROGRAMMES.reduce((s, p) => s + p.seats, 0) // 1,096
export const TOTAL_FILLED = PROGRAMMES.reduce((s, p) => s + p.seatsFilled, 0) // 753

export interface FeeRow {
  level: string
  tuition: number
  other: number
  total: number
}

export const FEE_TABLE: FeeRow[] = [
  { level: 'B.Tech (UG)', tuition: 145000, other: 18500, total: 163500 },
  { level: 'BCA / B.Sc (UG)', tuition: 68000, other: 12000, total: 80000 },
  { level: 'M.Tech / MCA (PG)', tuition: 92000, other: 14000, total: 106000 },
  { level: 'MBA (PG)', tuition: 185000, other: 20000, total: 205000 },
  { level: 'Diploma', tuition: 38000, other: 8500, total: 46500 },
]

export const SCHOLARSHIP_NOTE =
  'Government scholarships and institute merit scholarships (up to 50% tuition waiver for merit rank 1–10) are applied after seat confirmation.'

/** Documents every applicant uploads (Step 4) — same list as the Process page. */
export const DOCUMENTS_REQUIRED = [
  'Photograph',
  'Signature',
  'Identity proof (Aadhaar / Passport)',
  'Previous marks card',
  'Transfer certificate',
]

export const DOCUMENTS_NOTE =
  'Accepted files: JPG, PNG or PDF, up to 5 MB each.'

export const BUS_FEES: BusFeeSlab[] = [
  { area: 'All parts of Bangalore', feePerYear: 28000 },
  { area: 'Yelahanka New Town, NES, CRPF & Chikjala', feePerYear: 17000 },
  {
    area: 'Kogilu, Yelahanka Old Town, Nagawara Signal, Telecom Layout, Kothanur & Kannur',
    feePerYear: 16000,
  },
  { area: 'Hegde Nagar, Venkatala & Hunasamaranahalli', feePerYear: 14500 },
  { area: 'Bagalur Cross & Bellahalli Cross', feePerYear: 2500 },
]

export const BUS_FEE_NOTE =
  "Transport fees are as per REVA University's published fee structure and are revised annually — please confirm the current fee for your route with the university transport office before paying."

export interface ImportantDate {
  date: string
  title: string
  detail: string
}

export const IMPORTANT_DATES: ImportantDate[] = [
  {
    date: '01 Jun 2026',
    title: 'Applications open',
    detail: 'Online form and document upload go live.',
  },
  {
    date: '31 Jul 2026',
    title: 'Last date to apply',
    detail: 'Form closes at 11:59 PM IST.',
  },
  {
    date: '07 Aug 2026',
    title: 'Verification completes',
    detail: 'All documents verified or flagged for correction.',
  },
  {
    date: '12 Aug 2026',
    title: 'Merit List 1 published',
    detail: 'Check on the Merit List page.',
  },
  {
    date: '20 Aug 2026',
    title: 'Fee payment deadline',
    detail: 'Confirm your seat by paying Term 1 fee.',
  },
  {
    date: '01 Sep 2026',
    title: 'Classes begin',
    detail: 'Orientation week starts 25 Aug 2026.',
  },
]

export interface Faq {
  q: string
  a: string
}

export const FAQS: Faq[] = [
  {
    q: 'Can I edit my application after submitting?',
    a: 'Yes — until verification begins. After that, use “Request Correction” from the Track page and the admission office will reopen the specific field or document for you.',
  },
  {
    q: 'What if a document gets rejected?',
    a: 'You will see the exact reason on the Track page (for example, “marksheet is blurred — re-upload a clear scan”) and a button to re-upload only that document. Your application is not cancelled.',
  },
  {
    q: 'How is the merit list prepared?',
    a: 'For UG programs, merit is based on Class 12 / qualifying exam percentage (and entrance score where applicable). For PG, it is based on the degree percentage. Ties are broken by date of birth (older candidate ranked first).',
  },
  {
    q: 'Is there an application fee?',
    a: '₹500 for all applicants. The fee is paid online at submission and is non-refundable.',
  },
  {
    q: 'I forgot my Application ID. What do I do?',
    a: 'Your ID is also sent by email and SMS on submission. If you still cannot find it, contact the helpdesk below with your registered mobile number.',
  },
]

export interface MeritEntry {
  rank: number
  name: string
  applicationNumber: string
  programmeId: string
  percentage: number
  status: string
}

/** SAMPLE DATA — clearly labelled wherever shown. The real Round 1 list is published on 12 Aug 2026. */
export const MERIT_SAMPLE: MeritEntry[] = [
  { rank: 1, name: 'Rohan Kulkarni', applicationNumber: 'ADM2026-0871', programmeId: 'cse', percentage: 94.2, status: 'Seat Confirmed' },
  { rank: 2, name: 'Sneha Patil', applicationNumber: 'ADM2026-0774', programmeId: 'cse', percentage: 92.8, status: 'In Merit List' },
  { rank: 3, name: 'Ananya Sharma', applicationNumber: 'ADM2026-1042', programmeId: 'aiml', percentage: 91.6, status: 'In Merit List' },
  { rank: 4, name: 'Priya Nair', applicationNumber: 'ADM2026-0923', programmeId: 'bca', percentage: 88.9, status: 'In Merit List' },
  { rank: 5, name: 'Divya Shetty', applicationNumber: 'ADM2026-0688', programmeId: 'mtech', percentage: 85.1, status: 'Seat Confirmed' },
  { rank: 6, name: 'Mohammed Faizan', applicationNumber: 'ADM2026-1190', programmeId: 'ece', percentage: 84.3, status: 'Correction Needed' },
  { rank: 7, name: 'Arjun Mehta', applicationNumber: 'ADM2026-1315', programmeId: 'mba', percentage: 79.5, status: 'In Merit List' },
  { rank: 8, name: 'Karthik Rao', applicationNumber: 'ADM2026-1450', programmeId: 'dip-cs', percentage: 76.4, status: 'Waitlisted' },
]

export const MERIT_SAMPLE_NOTE =
  'This is sample merit data shown to demonstrate how the published list looks on this portal — the real list is published on 12 Aug 2026.'

export const CUTOFFS: { programmeId: string; cutoff: number }[] = [
  { programmeId: 'cse', cutoff: 88.5 },
  { programmeId: 'aiml', cutoff: 87.0 },
  { programmeId: 'ece', cutoff: 78.0 },
  { programmeId: 'bca', cutoff: 72.5 },
  { programmeId: 'mba', cutoff: 68.0 },
  { programmeId: 'dip-cs', cutoff: 60.0 },
]

export function programmeById(id: string): Programme | undefined {
  return PROGRAMMES.find((p) => p.id === id)
}

export function formatINR(n: number): string {
  return '₹' + n.toLocaleString('en-IN')
}
