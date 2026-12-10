import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Info,
  RotateCcw,
  XCircle,
} from 'lucide-react'
import { PROGRAMMES } from '../data/content'
import type { Programme } from '../lib/types'
import { Badge, Button, Card, Field, inputCls } from './ui'

/**
 * Interactive eligibility checker, shared by the public Eligibility page and
 * the student portal. It compares what the applicant enters against the
 * administrator-configured criteria stored per programme in data/content.ts:
 *  - the only hard numeric rule is `minPercentage`
 *  - the qualification level is matched against the programme level
 *    (UG/PG/Diploma) and the qualification named in `eligibility`
 *  - B.Tech programmes name PCM in their eligibility line, so the subjects
 *    entered are checked for Physics, Chemistry and Maths
 *  - no programme carries a structured entrance-exam requirement: GATE is
 *    "preferred" for M.Tech and CAT/MAT is only mentioned for MBA, so the
 *    entrance exam is shown as information only and never blocks the result
 */

type QualificationValue =
  | 'class10'
  | 'class12-science'
  | 'class12-commerce'
  | 'class12-arts'
  | 'diploma'
  | 'bachelors'

const QUALIFICATIONS: { value: QualificationValue; label: string; rank: number }[] = [
  { value: 'class10', label: 'Class 10', rank: 1 },
  { value: 'class12-science', label: 'Class 12 Science', rank: 2 },
  { value: 'class12-commerce', label: 'Class 12 Commerce', rank: 2 },
  { value: 'class12-arts', label: 'Class 12 Arts', rank: 2 },
  { value: 'diploma', label: 'Diploma', rank: 2 },
  { value: 'bachelors', label: "Bachelor's degree", rank: 3 },
]

/** The qualification a programme level needs, from its eligibility line. */
function requiredQualification(p: Programme): { label: string; rank: number } {
  if (p.level === 'PG') return { label: "Bachelor's degree", rank: 3 }
  if (p.level === 'Diploma') return { label: 'Class 10', rank: 1 }
  return { label: 'Class 12', rank: 2 }
}

/** Whether the programme's eligibility line names PCM (all B.Tech programmes). */
function needsPcm(p: Programme): boolean {
  return p.eligibility.includes('PCM')
}

/**
 * Entrance-exam note taken from the programme's own eligibility line. No
 * programme sets a mandatory exam or a minimum exam score, so this is
 * informational only.
 */
function examNote(p: Programme): string {
  if (p.eligibility.includes('GATE')) {
    return 'GATE is preferred for this programme — it is not a mandatory requirement.'
  }
  if (p.eligibility.includes('CAT')) {
    return 'CAT/MAT is mentioned in the eligibility line — no minimum exam score is set.'
  }
  return 'No entrance exam required for this programme.'
}

type CriterionStatus = 'met' | 'not-met' | 'unknown' | 'info'

interface Criterion {
  label: string
  status: CriterionStatus
  detail: string
}

type Overall = 'eligible' | 'likely' | 'not-eligible'

interface CheckResult {
  programme: Programme
  percentage: number
  criteria: Criterion[]
  overall: Overall
}

function evaluate(
  programme: Programme,
  qualification: QualificationValue,
  percentage: number,
  subjects: string,
  examName: string,
  examScore: string,
): CheckResult {
  const criteria: Criterion[] = []
  const qual = QUALIFICATIONS.find((q) => q.value === qualification) ?? QUALIFICATIONS[0]
  const required = requiredQualification(programme)
  const pcm = needsPcm(programme)

  // 1. Minimum percentage — the only hard numeric rule in the data.
  criteria.push({
    label: 'Minimum percentage',
    status: percentage >= programme.minPercentage ? 'met' : 'not-met',
    detail:
      percentage >= programme.minPercentage
        ? `You entered ${percentage}% — the minimum for this programme is ${programme.minPercentage}%.`
        : `You entered ${percentage}% — this programme needs at least ${programme.minPercentage}%.`,
  })

  // 2. Qualification level vs programme level (and PCM stream for B.Tech).
  if (pcm && (qualification === 'class12-commerce' || qualification === 'class12-arts')) {
    criteria.push({
      label: 'Previous qualification',
      status: 'not-met',
      detail:
        'This programme needs Class 12 with Physics, Chemistry and Maths — a Commerce or Arts stream does not include PCM.',
    })
  } else if (qual.rank >= required.rank) {
    criteria.push({
      label: 'Previous qualification',
      status: 'met',
      detail: `This programme needs ${required.label} — your ${qual.label} meets that level.`,
    })
  } else {
    criteria.push({
      label: 'Previous qualification',
      status: 'not-met',
      detail: `This programme needs ${required.label} — your ${qual.label} is below that level.`,
    })
  }

  // 3. Subjects — only B.Tech programmes name a subject requirement (PCM).
  if (pcm) {
    const text = subjects.trim().toLowerCase()
    if (!text) {
      criteria.push({
        label: 'Subjects (PCM)',
        status: 'unknown',
        detail:
          'This programme needs Physics, Chemistry and Maths in Class 12. Enter your subjects above to check this.',
      })
    } else {
      const missing: string[] = []
      if (!text.includes('phys')) missing.push('Physics')
      if (!text.includes('chem')) missing.push('Chemistry')
      if (!text.includes('math')) missing.push('Maths')
      criteria.push({
        label: 'Subjects (PCM)',
        status: missing.length === 0 ? 'met' : 'not-met',
        detail:
          missing.length === 0
            ? 'Your subjects include Physics, Chemistry and Maths.'
            : `Your subjects are missing: ${missing.join(', ')}. This programme needs all three.`,
      })
    }
  } else {
    criteria.push({
      label: 'Subjects',
      status: 'info',
      detail:
        programme.level === 'PG'
          ? 'No subject requirement beyond the qualifying degree.'
          : programme.code === 'BCA'
            ? 'Any stream is accepted for this programme.'
            : 'No specific subject requirement for this programme.',
    })
  }

  // 4. Entrance exam — informational only; no programme makes one mandatory.
  const entered = examName.trim()
  criteria.push({
    label: 'Entrance exam',
    status: 'info',
    detail: entered
      ? `${examNote(programme)} You entered ${entered}${examScore.trim() ? ` — ${examScore.trim()}` : ''}; it will be considered where applicable.`
      : examNote(programme),
  })

  const hardFailed = criteria.some(
    (c) => c.status === 'not-met' && c.label !== 'Entrance exam',
  )
  const pending = criteria.some((c) => c.status === 'unknown')
  const overall: Overall = hardFailed ? 'not-eligible' : pending ? 'likely' : 'eligible'

  return { programme, percentage, criteria, overall }
}

const STATUS_ICON: Record<CriterionStatus, typeof CheckCircle2> = {
  met: CheckCircle2,
  'not-met': XCircle,
  unknown: AlertCircle,
  info: Info,
}

const STATUS_STYLE: Record<CriterionStatus, string> = {
  met: 'text-success',
  'not-met': 'text-error',
  unknown: 'text-warning',
  info: 'text-brand-deep',
}

const STATUS_BADGE: Record<CriterionStatus, 'green' | 'red' | 'amber' | 'orange'> = {
  met: 'green',
  'not-met': 'red',
  unknown: 'amber',
  info: 'orange',
}

const STATUS_LABEL: Record<CriterionStatus, string> = {
  met: 'Met',
  'not-met': 'Not met',
  unknown: 'Needs checking',
  info: 'For information',
}

export default function EligibilityChecker({ context }: { context: 'public' | 'student' }) {
  const [qualification, setQualification] = useState<QualificationValue | ''>('')
  const [percentage, setPercentage] = useState('')
  const [subjects, setSubjects] = useState('')
  const [examName, setExamName] = useState('')
  const [examScore, setExamScore] = useState('')
  const [programmeId, setProgrammeId] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState<CheckResult | null>(null)

  const programme = PROGRAMMES.find((p) => p.id === programmeId)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const pct = Number(percentage)
    if (!programmeId) {
      setError('Choose the programme you want to check.')
      return
    }
    if (!qualification) {
      setError('Choose your previous qualification.')
      return
    }
    if (percentage.trim() === '' || Number.isNaN(pct) || pct < 0 || pct > 100) {
      setError('Enter your percentage as a number between 0 and 100.')
      return
    }
    if (!programme) return
    setError('')
    setResult(
      evaluate(programme, qualification, pct, subjects, examName, examScore),
    )
  }

  function handleReset() {
    setQualification('')
    setPercentage('')
    setSubjects('')
    setExamName('')
    setExamScore('')
    setProgrammeId('')
    setError('')
    setResult(null)
  }

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
          <ClipboardCheck className="h-5 w-5 text-brand-deep" /> Check your eligibility
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          Enter your details and pick a programme — the checker compares them with that
          programme&apos;s published criteria (minimum percentage and qualification).
        </p>

        <form onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Preferred programme" required>
            <select
              className={inputCls}
              value={programmeId}
              onChange={(e) => setProgrammeId(e.target.value)}
            >
              <option value="">Choose a programme</option>
              {PROGRAMMES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — min {p.minPercentage}%
                </option>
              ))}
            </select>
          </Field>

          <Field label="Previous qualification" required>
            <select
              className={inputCls}
              value={qualification}
              onChange={(e) => setQualification(e.target.value as QualificationValue)}
            >
              <option value="">Choose your qualification</option>
              {QUALIFICATIONS.map((q) => (
                <option key={q.value} value={q.value}>
                  {q.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Percentage / marks" hint="Your overall percentage in the qualifying exam (0–100)." required>
            <input
              type="number"
              min={0}
              max={100}
              step={0.01}
              inputMode="decimal"
              className={inputCls}
              placeholder="e.g. 72.5"
              value={percentage}
              onChange={(e) => setPercentage(e.target.value)}
            />
          </Field>

          <Field label="Subjects studied" hint='e.g. "Physics, Chemistry, Maths". Needed to check the PCM requirement for B.Tech.'>
            <input
              type="text"
              className={inputCls}
              placeholder="Physics, Chemistry, Maths"
              value={subjects}
              onChange={(e) => setSubjects(e.target.value)}
            />
          </Field>

          <Field label="Entrance exam (optional)" hint="Only if you have appeared for one — none is required for most programmes.">
            <input
              type="text"
              className={inputCls}
              placeholder="e.g. GATE, CAT, KCET"
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
            />
          </Field>

          <Field label="Entrance exam score (optional)" hint="Score, rank or percentile, as shown on your scorecard.">
            <input
              type="text"
              className={inputCls}
              placeholder="e.g. 92 percentile"
              value={examScore}
              onChange={(e) => setExamScore(e.target.value)}
            />
          </Field>

          {error && (
            <p className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-error sm:col-span-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
            </p>
          )}

          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button type="submit">Check eligibility</Button>
            <Button type="button" variant="outline" onClick={handleReset}>
              <RotateCcw className="h-4 w-4" /> Clear
            </Button>
          </div>
        </form>
      </Card>

      {result && (
        <Card
          className={
            result.overall === 'eligible'
              ? 'ring-2 ring-green-200'
              : result.overall === 'likely'
                ? 'ring-2 ring-amber-200'
                : 'ring-2 ring-red-200'
          }
        >
          <div
            className={`flex items-start gap-3 rounded-xl px-4 py-3 ${
              result.overall === 'eligible'
                ? 'bg-green-50'
                : result.overall === 'likely'
                  ? 'bg-amber-50'
                  : 'bg-red-50'
            }`}
          >
            {result.overall === 'eligible' ? (
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-success" />
            ) : result.overall === 'likely' ? (
              <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-warning" />
            ) : (
              <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-error" />
            )}
            <div>
              <p className="text-base font-bold text-navy">
                {result.overall === 'eligible' &&
                  `You appear eligible for ${result.programme.name}.`}
                {result.overall === 'likely' &&
                  `You appear eligible for ${result.programme.name} — confirm your subjects.`}
                {result.overall === 'not-eligible' &&
                  `You do not appear to meet the criteria for ${result.programme.name}.`}
              </p>
              <p className="mt-0.5 text-sm text-gray-600">
                {result.overall === 'eligible' &&
                  `Your ${result.percentage}% meets the ${result.programme.minPercentage}% minimum and your qualification matches. Apply before ${result.programme.deadline}.`}
                {result.overall === 'likely' &&
                  'Your percentage and qualification meet the published criteria, but the PCM subject check is still open — enter your subjects above and check again.'}
                {result.overall === 'not-eligible' &&
                  'See which criterion below is not met. You can check another programme — the minimum percentage and qualification differ across programmes.'}
              </p>
              <p className="mt-2 rounded-lg bg-white/70 px-2.5 py-1.5 text-xs font-bold text-navy ring-1 ring-orange-200">
                Preliminary assessment only — not an official admission decision. The final
                decision rests with authorised admission staff after document verification.
              </p>
            </div>
          </div>

          <ul className="mt-5 space-y-3">
            {result.criteria.map((c) => {
              const Icon = STATUS_ICON[c.status]
              return (
                <li key={c.label} className="flex items-start gap-3">
                  <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${STATUS_STYLE[c.status]}`} />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-navy">
                      {c.label}
                      <Badge tone={STATUS_BADGE[c.status]}>{STATUS_LABEL[c.status]}</Badge>
                    </p>
                    <p className="mt-0.5 text-sm leading-relaxed text-gray-600">{c.detail}</p>
                  </div>
                </li>
              )
            })}
          </ul>

          <div className="mt-6 border-t border-orange-100 pt-4">
            <p className="text-sm font-bold text-navy">Suggested next steps</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button to={`/programmes/${result.programme.id}`} variant="outline">
                View {result.programme.name} <ArrowRight className="h-4 w-4" />
              </Button>
              {context === 'public' ? (
                <Button to="/register">
                  {result.overall === 'not-eligible'
                    ? 'Register & check other programmes'
                    : 'Register & apply'}
                </Button>
              ) : (
                <Button to="/student/apply">
                  {result.overall === 'not-eligible'
                    ? 'Browse programmes & apply'
                    : 'Start an application'}
                </Button>
              )}
              <Button to="/programmes" variant="secondary">
                Browse all programmes
              </Button>
            </div>
            {result.overall === 'not-eligible' && (
              <p className="mt-3 text-sm text-gray-600">
                Still unsure? See the{' '}
                <Link to="/faqs" className="font-semibold text-brand-deep underline">
                  FAQs
                </Link>{' '}
                or contact the helpdesk — the verification step confirms eligibility before any
                final decision.
              </p>
            )}
          </div>
        </Card>
      )}
    </div>
  )
}
