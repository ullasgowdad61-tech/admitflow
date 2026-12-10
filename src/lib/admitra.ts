import {
  APPLICATION_FEE,
  BUS_FEES,
  BUS_FEE_NOTE,
  CUTOFFS,
  FAQS,
  IMPORTANT_DATES,
  MERIT_SAMPLE_NOTE,
  PROGRAMMES,
  ROUND_1_DEADLINE,
  SCHOLARSHIP_NOTE,
  UNIVERSITY,
  formatINR,
  programmeById,
} from '../data/content'

export const ADMITRA_GREETING =
  "Hi! I'm Admitra AI, your personal admission assistant. I can help you explore programmes, understand eligibility and complete your application. How can I help you today?"

export const ADMITRA_CHIPS = [
  'How do I apply?',
  'Last date to apply',
  'Documents needed',
  'Fees',
  'Bus fees',
  'Scholarships',
  'Track my application',
]

const ESCALATION =
  `I can't verify that from the official information I have, so I won't guess. ` +
  `Please contact the admission helpdesk — ${UNIVERSITY.email} or ${UNIVERSITY.phone} ` +
  `(${UNIVERSITY.helpdeskHours}) — and the admission office will confirm it for you.`

/**
 * Admitra AI — rule-based answer engine.
 *
 * Answers ONLY from the verified knowledge base in src/data/content.ts
 * (programmes, eligibility, fees incl. bus fees, dates, documents,
 * statuses, FAQs). It never invents admission rules, fees or deadlines.
 * Anything it cannot verify ends with the escalation message above.
 *
 * A server-side AI integration point lives in
 * supabase/functions/admitra-ai/ (Edge Function stub). No AI API key is
 * ever present in frontend code.
 */
export function answerAdmitra(rawQuestion: string): string {
  const q = rawQuestion.toLowerCase().trim()

  if (!q) return ADMITRA_GREETING

  if (/(^|\b)(hi|hello|hey|namaste)\b/.test(q) && q.length < 12) return ADMITRA_GREETING

  // Programme lookup by name/code
  for (const p of PROGRAMMES) {
    const name = p.name.toLowerCase()
    const short = name.replace(/[^a-z ]/g, '')
    if (
      q.includes(p.code.toLowerCase()) ||
      q.includes(short) ||
      q.includes(p.id) ||
      (p.id === 'aiml' && (/\bai\b/.test(q) || q.includes('machine learning'))) ||
      (p.id === 'cse' && q.includes('computer science')) ||
      (p.id === 'bca' && q.includes('bca')) ||
      (p.id === 'mba' && q.includes('mba')) ||
      (p.id === 'mtech' && q.includes('m.tech')) ||
      (p.id === 'dip-cs' && q.includes('diploma'))
    ) {
      return (
        `${p.name} (${p.level}, ${p.duration})\n` +
        `• Eligibility: ${p.eligibility}\n` +
        `• Fee: ${formatINR(p.fees)} per year\n` +
        `• Seats: ${p.seats} (${p.seats - p.seatsFilled} left)\n` +
        `• Last date to apply: ${p.deadline}\n\n` +
        `You can read the full details on the Programmes page and start an application from your student dashboard.`
      )
    }
  }

  if (q.includes('bus') || q.includes('transport')) {
    const lines = BUS_FEES.map((b) => `• ${b.area} — ${formatINR(b.feePerYear)} per year`).join('\n')
    return `Bus / transport fees (per year):\n${lines}\n\n${BUS_FEE_NOTE}`
  }

  if (q.includes('scholarship') || q.includes('fee waiver') || q.includes('financial aid')) {
    return SCHOLARSHIP_NOTE
  }

  if (q.includes('fee') || q.includes('cost') || q.includes('tuition') || q.includes('pay')) {
    const lines = PROGRAMMES.map((p) => `• ${p.name} — ${formatINR(p.fees)} per year`).join('\n')
    return (
      `Tuition fees (per year):\n${lines}\n\n` +
      `Application fee: ${formatINR(APPLICATION_FEE)} for all applicants, paid online at submission and non-refundable.`
    )
  }

  if (
    q.includes('last date') ||
    q.includes('deadline') ||
    q.includes('important date') ||
    q.includes('when') && q.includes('apply')
  ) {
    const lines = IMPORTANT_DATES.map((d) => `• ${d.date} — ${d.title}: ${d.detail}`).join('\n')
    return `Important dates — Admissions 2026–27 (Round 1):\n${lines}\n\nRound 1 closes ${ROUND_1_DEADLINE}.`
  }

  if (q.includes('document') || q.includes('upload') || q.includes('certificate') || q.includes('marksheet') || q.includes('marks card')) {
    return (
      `Documents you need to upload:\n` +
      `• Photograph\n• Signature\n• Identity proof (Aadhaar / Passport)\n• Previous marks card\n• Transfer certificate\n• Any other document the programme asks for\n\n` +
      `Accepted files: JPG, PNG or PDF, up to 5 MB each. Your document completeness score is shown on the Document Upload page, and the admission office verifies each document individually.`
    )
  }

  if (q.includes('eligib')) {
    const lines = PROGRAMMES.map((p) => `• ${p.name}: ${p.eligibility}`).join('\n')
    return (
      `Eligibility by programme:\n${lines}\n\n` +
      `These are the administrator-configured rules. The check on the application form is a preliminary assessment only — the final decision always rests with authorised admission staff.`
    )
  }

  if (q.includes('how') && (q.includes('apply') || q.includes('application'))) {
    return (
      `Here is how to apply:\n` +
      `1. Register as a student and verify your email.\n` +
      `2. Start a new application — Step 1 personal details, Step 2 academic details.\n` +
      `3. Pick your programme (Step 3) and check the preliminary eligibility result.\n` +
      `4. Upload your documents (Step 4) — photo, signature, ID proof, marks card, transfer certificate.\n` +
      `5. Review everything (Step 5), confirm, and submit. You get a unique application number like ADM2026-1042 and a downloadable acknowledgement PDF.\n\n` +
      `You can save a draft at any step and continue later.`
    )
  }

  if (q.includes('track') || q.includes('status') || q.includes('where is my application')) {
    return (
      `You can track your application on the Track page after signing in. The status moves through: ` +
      `Draft → Submitted → Under Review → Documents Required (if corrections are needed) → Resubmitted → Verified → Approved / Rejected. ` +
      `Every change is recorded with the date and the staff member, and you get a notification. ` +
      `If a document is rejected you will see the exact reason and can re-upload just that document.`
    )
  }

  if (q.includes('cutoff') || q.includes('cut off') || q.includes('merit')) {
    const lines = CUTOFFS.map((c) => {
      const p = programmeById(c.programmeId)
      return `• ${p ? p.name : c.programmeId} — ${c.cutoff}%`
    }).join('\n')
    return `Round 1 cutoffs:\n${lines}\n\n${MERIT_SAMPLE_NOTE}`
  }

  if (q.includes('contact') || q.includes('helpdesk') || q.includes('phone') || q.includes('email')) {
    return (
      `Admission helpdesk:\n• Email: ${UNIVERSITY.email}\n• Phone: ${UNIVERSITY.phone} (${UNIVERSITY.helpdeskHours})\n• Office: ${UNIVERSITY.helpdeskOffice}`
    )
  }

  // FAQ fallback — match on FAQ questions
  for (const f of FAQS) {
    const words = f.q.toLowerCase().replace(/[^a-z ]/g, '').split(' ').filter((w) => w.length > 3)
    if (words.some((w) => q.includes(w))) return f.a
  }

  return ESCALATION
}
