import {
  APPLICATION_FEE,
  BUS_FEES,
  BUS_FEE_NOTE,
  CUTOFFS,
  DOCUMENTS_NOTE,
  DOCUMENTS_REQUIRED,
  FAQS,
  FEE_TABLE,
  IMPORTANT_DATES,
  MERIT_SAMPLE_NOTE,
  PROGRAMMES,
  ROUND_1_DEADLINE,
  SCHOLARSHIP_NOTE,
  TOTAL_FILLED,
  TOTAL_SEATS,
  UNIVERSITY,
  formatINR,
  programmeById,
} from '../data/content'

export const ADMITRA_GREETING =
  "Hi! I'm Admitra AI, your personal admission assistant. I can help you explore programmes, understand eligibility and complete your application. How can I help you today?"

export const ADMITRA_CHIPS = [
  'How do I apply?',
  'What courses are offered?',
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

/** Match a whole word/phrase only, so "ai" never matches inside "available",
 *  "bus" never matches inside "business", "mba" never matches inside
 *  "mumbai", and "ece" never matches inside "december". */
function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function hasPhrase(q: string, phrase: string): boolean {
  return new RegExp(`\\b${escapeRegExp(phrase)}\\b`).test(q)
}

function hasAny(q: string, phrases: string[]): boolean {
  return phrases.some((p) => hasPhrase(q, p))
}

/**
 * Distinctive codes/abbreviations per programme (matched with word
 * boundaries) and descriptive phrases. Codes are checked in a first pass
 * so "mtech computer science" matches M.Tech, not B.Tech CSE, which also
 * contains "computer science" in its name.
 */
const PROGRAMME_ALIASES: Record<string, { codes: string[]; phrases: string[] }> = {
  cse: {
    codes: ['cse', 'btech-cse'],
    phrases: ['computer science', 'computer science and engineering'],
  },
  aiml: {
    codes: ['aiml', 'btech-aiml', 'ai'],
    phrases: ['machine learning', 'artificial intelligence'],
  },
  ece: {
    codes: ['ece', 'btech-ece'],
    phrases: ['electronics', 'electronics and communication'],
  },
  mech: {
    codes: ['btech-mech'],
    phrases: ['mechanical', 'mechanical engineering'],
  },
  bca: {
    codes: ['bca'],
    phrases: ['computer applications'],
  },
  mtech: {
    codes: ['mtech', 'm.tech', 'mtech-cs'],
    phrases: [],
  },
  mba: {
    codes: ['mba'],
    phrases: ['business administration'],
  },
  'dip-cs': {
    codes: ['dip-cs', 'diploma'],
    phrases: ['diploma in computer science'],
  },
}

function programmeAnswer(p: (typeof PROGRAMMES)[number]): string {
  return (
    `${p.name} (${p.level}, ${p.duration})\n` +
    `• Eligibility: ${p.eligibility}\n` +
    `• Fee: ${formatINR(p.fees)} per year\n` +
    `• Seats: ${p.seats} (${p.seats - p.seatsFilled} left)\n` +
    `• Last date to apply: ${p.deadline}\n\n` +
    `You can read the full details on the Programmes page and start an application from your student dashboard.`
  )
}

/**
 * Admitra AI — rule-based answer engine.
 *
 * Answers ONLY from the verified knowledge base in src/data/content.ts
 * (programmes, eligibility, fees incl. bus fees, dates, documents,
 * statuses, FAQs). It never invents admission rules, fees or deadlines.
 * Anything it cannot verify ends with the escalation message above.
 * Matching is word-boundary based throughout: a keyword only fires when
 * it appears as a whole word, never as part of another word.
 *
 * A server-side AI integration point lives in
 * supabase/functions/admitra-ai/ (Edge Function stub). No AI API key is
 * ever present in frontend code, and this engine makes no network call.
 */
export function answerAdmitra(rawQuestion: string): string {
  const q = rawQuestion.toLowerCase().trim()

  if (!q) return ADMITRA_GREETING

  if (/(^|\b)(hi|hello|hey|namaste)\b/.test(q) && q.length < 12) return ADMITRA_GREETING

  // Application fee — a specific question gets a specific answer, not the
  // whole tuition table.
  if (hasPhrase(q, 'application fee')) {
    return (
      `The application fee is ${formatINR(APPLICATION_FEE)} for all applicants. ` +
      `It is paid online at submission and is non-refundable.`
    )
  }

  // Bus / transport fees — checked before programme lookup so a question
  // like "bus fee for BCA students" is not answered with BCA details.
  // Word-boundary matching stops "business" (e.g. MBA) triggering this.
  if (hasAny(q, ['bus', 'transport', 'transportation'])) {
    const lines = BUS_FEES.map((b) => `• ${b.area} — ${formatINR(b.feePerYear)} per year`).join('\n')
    return `Bus / transport fees (per year):\n${lines}\n\n${BUS_FEE_NOTE}`
  }

  // Programme lookup by code / name, word-boundary matched.
  // Pass 1: codes and abbreviations. Pass 2: full names and phrases.
  for (const p of PROGRAMMES) {
    const aliases = PROGRAMME_ALIASES[p.id]
    if (aliases && aliases.codes.some((c) => hasPhrase(q, c))) {
      return programmeAnswer(p)
    }
  }
  for (const p of PROGRAMMES) {
    const short = p.name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
    const aliases = PROGRAMME_ALIASES[p.id]
    if (
      hasPhrase(q, short) ||
      (aliases && aliases.phrases.some((phrase) => hasPhrase(q, phrase)))
    ) {
      return programmeAnswer(p)
    }
  }

  if (hasAny(q, ['scholarship', 'fee waiver', 'financial aid'])) {
    return SCHOLARSHIP_NOTE
  }

  if (
    hasAny(q, ['fee', 'fees', 'tuition', 'cost']) ||
    /\bpay\w*\b/.test(q)
  ) {
    const lines = PROGRAMMES.map((p) => `• ${p.name} — ${formatINR(p.fees)} per year`).join('\n')
    const breakdown = FEE_TABLE.map(
      (f) => `• ${f.level} — ${formatINR(f.tuition)} tuition + ${formatINR(f.other)} other charges = ${formatINR(f.total)}`,
    ).join('\n')
    const feeDeadline = IMPORTANT_DATES.find((d) => d.title.toLowerCase().includes('fee payment'))
    return (
      `Tuition fees (per year):\n${lines}\n\n` +
      `Fee breakdown:\n${breakdown}\n\n` +
      `Application fee: ${formatINR(APPLICATION_FEE)} for all applicants, paid online at submission and non-refundable.` +
      (feeDeadline ? `\nFee payment deadline: ${feeDeadline.date} — ${feeDeadline.detail}` : '')
    )
  }

  if (
    hasAny(q, ['last date', 'deadline', 'important date', 'important dates']) ||
    (hasPhrase(q, 'when') && hasPhrase(q, 'apply'))
  ) {
    const lines = IMPORTANT_DATES.map((d) => `• ${d.date} — ${d.title}: ${d.detail}`).join('\n')
    return `Important dates — Admissions 2026–27 (Round 1):\n${lines}\n\nRound 1 closes ${ROUND_1_DEADLINE}.`
  }

  // When classes / the semester start — from the verified dates list.
  if (
    hasAny(q, ['classes begin', 'classes start', 'orientation']) ||
    (hasPhrase(q, 'when') && hasAny(q, ['class', 'classes', 'course', 'courses', 'semester']))
  ) {
    const classes = IMPORTANT_DATES.find((d) => d.title.toLowerCase().includes('classes begin'))
    if (classes) {
      return `Classes begin on ${classes.date}. ${classes.detail}`
    }
  }

  if (
    hasAny(q, ['document', 'documents', 'upload', 'certificate', 'marksheet', 'marks card'])
  ) {
    const lines = DOCUMENTS_REQUIRED.map((d) => `• ${d}`).join('\n')
    return (
      `Documents you need to upload:\n${lines}\n• Any other document the programme asks for\n\n` +
      `${DOCUMENTS_NOTE} Your document completeness score is shown on the Document Upload page, and the admission office verifies each document individually.`
    )
  }

  if (/\beligib\w*\b/.test(q)) {
    const lines = PROGRAMMES.map((p) => `• ${p.name}: ${p.eligibility}`).join('\n')
    return (
      `Eligibility by programme:\n${lines}\n\n` +
      `These are the administrator-configured rules. The check on the application form is a preliminary assessment only — the final decision always rests with authorised admission staff.`
    )
  }

  if (
    hasAny(q, ['register', 'signup', 'sign up', 'create an account', 'login', 'log in', 'sign in'])
  ) {
    return (
      `To register, create a student account and verify your email, then sign in ` +
      `and start a new application from your student dashboard. ` +
      `If you already have an account, sign in with your registered email and password. ` +
      `If you cannot sign in, contact the admission helpdesk — ${UNIVERSITY.email} or ${UNIVERSITY.phone} (${UNIVERSITY.helpdeskHours}).`
    )
  }

  if (
    (hasPhrase(q, 'how') && hasAny(q, ['apply', 'application'])) ||
    hasPhrase(q, 'apply')
  ) {
    return (
      `Here is how to apply:\n` +
      `1. Register as a student and verify your email.\n` +
      `2. Start a new application — Step 1 personal details, Step 2 contact details, Step 3 academic details.\n` +
      `3. Pick your programme (Step 4) and check the preliminary eligibility result.\n` +
      `4. Upload your documents (Step 5) — photo, signature, ID proof, marks card, transfer certificate.\n` +
      `5. Review everything (Step 6), confirm, and submit (Step 7). You get a unique application number like ADM2026-1042 and a downloadable acknowledgement PDF.\n\n` +
      `You can save a draft at any step and continue later.`
    )
  }

  if (hasAny(q, ['track', 'status']) || hasPhrase(q, 'where is my application')) {
    return (
      `You can track your application on the Track page after signing in. The status moves through: ` +
      `Draft → Submitted → Under Review → Documents Required (if corrections are needed) → Resubmitted → Verified → Approved / Rejected. ` +
      `Every change is recorded with the date and the staff member, and you get a notification. ` +
      `If a document is rejected you will see the exact reason and can re-upload just that document.`
    )
  }

  if (hasAny(q, ['cutoff', 'cut off', 'merit'])) {
    const lines = CUTOFFS.map((c) => {
      const p = programmeById(c.programmeId)
      return `• ${p ? p.name : c.programmeId} — ${c.cutoff}%`
    }).join('\n')
    const meritDate = IMPORTANT_DATES.find((d) => d.title.toLowerCase().includes('merit list'))
    return (
      `Round 1 cutoffs:\n${lines}\n\n${MERIT_SAMPLE_NOTE}` +
      (meritDate ? `\nMerit List 1 is published on ${meritDate.date} — check the Merit List page.` : '')
    )
  }

  if (hasAny(q, ['contact', 'helpdesk', 'phone', 'email', 'call'])) {
    return (
      `Admission helpdesk:\n• Email: ${UNIVERSITY.email}\n• Phone: ${UNIVERSITY.phone} (${UNIVERSITY.helpdeskHours})\n• Office: ${UNIVERSITY.helpdeskOffice}`
    )
  }

  // All programmes / courses on offer.
  if (
    hasAny(q, [
      'courses offered',
      'programmes offered',
      'programs offered',
      'what courses',
      'which courses',
      'list of courses',
      'list of programmes',
      'all programmes',
      'all programs',
      'courses available',
      'programmes available',
      'what programmes',
      'which programmes',
    ]) ||
    hasAny(q, ['course', 'courses', 'programme', 'programmes', 'program', 'programs'])
  ) {
    const lines = PROGRAMMES.map(
      (p) => `• ${p.name} (${p.level}, ${p.duration}) — ${formatINR(p.fees)} per year, ${p.seats - p.seatsFilled} seats left`,
    ).join('\n')
    return (
      `Programmes on offer — Admissions 2026–27:\n${lines}\n\n` +
      `Ask me about any programme by name for its eligibility, fee and seats, or see the full details on the Programmes page.`
    )
  }

  // Seat availability overall.
  if (hasAny(q, ['seat', 'seats'])) {
    const lines = PROGRAMMES.map(
      (p) => `• ${p.name} — ${p.seats - p.seatsFilled} of ${p.seats} seats left`,
    ).join('\n')
    return (
      `Seats — Admissions 2026–27:\n` +
      `• Total seats: ${TOTAL_SEATS.toLocaleString('en-IN')}\n• Seats filled: ${TOTAL_FILLED.toLocaleString('en-IN')}\n• Seats left: ${(TOTAL_SEATS - TOTAL_FILLED).toLocaleString('en-IN')}\n\n${lines}`
    )
  }

  // Campus address / location.
  if (
    hasAny(q, ['address', 'location']) ||
    (hasPhrase(q, 'where') && hasAny(q, ['campus', 'university', 'reva', 'college']))
  ) {
    return (
      `${UNIVERSITY.name}, ${UNIVERSITY.city}\n• Address: ${UNIVERSITY.address}\n` +
      `• Admission Office: ${UNIVERSITY.helpdeskOffice}`
    )
  }

  // FAQ fallback — a FAQ only fires when at least two of its distinctive
  // words appear as whole words in the question, so a single shared word
  // such as "application" can no longer trigger the wrong FAQ. Common
  // question words (what, when, where…) do not count as distinctive.
  const FAQ_STOPWORDS = new Set([
    'what', 'when', 'where', 'which', 'with', 'that', 'this', 'your',
    'have', 'does', 'from', 'about', 'there', 'here', 'will', 'would',
    'should', 'could', 'been', 'also', 'into', 'over', 'under', 'then',
    'than', 'them', 'they', 'their', 'yours', 'want', 'know', 'tell',
    'please', 'help', 'after',
  ])
  for (const f of FAQS) {
    const words = f.q
      .toLowerCase()
      .replace(/[^a-z ]/g, '')
      .split(' ')
      .filter((w) => w.length > 3 && !FAQ_STOPWORDS.has(w))
    const matched = words.filter((w) => hasPhrase(q, w))
    if (matched.length >= 2) return f.a
  }

  return ESCALATION
}
