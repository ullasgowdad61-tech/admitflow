import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock,
  GraduationCap,
  IndianRupee,
  Users,
} from 'lucide-react'
import {
  APPLICATION_FEE,
  FEE_TABLE,
  ROUND_1_DEADLINE,
  programmeById,
  formatINR,
} from '../../data/content'
import { Badge, Button, Card, EmptyState, Spinner } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { getProgramme } from '../../lib/db'
import type { Programme } from '../../lib/types'

function feeRowFor(p: Programme) {
  if (p.code.startsWith('BTECH')) return FEE_TABLE.find((r) => r.level === 'B.Tech (UG)')
  if (p.code === 'BCA') return FEE_TABLE.find((r) => r.level === 'BCA / B.Sc (UG)')
  if (p.code.startsWith('MTECH')) return FEE_TABLE.find((r) => r.level === 'M.Tech / MCA (PG)')
  if (p.code === 'MBA') return FEE_TABLE.find((r) => r.level === 'MBA (PG)')
  if (p.code.startsWith('DIP')) return FEE_TABLE.find((r) => r.level === 'Diploma')
  return undefined
}

export default function ProgrammeDetails() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const [programme, setProgramme] = useState<Programme | undefined>(() =>
    id ? programmeById(id) : undefined,
  )
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) {
      setLoading(false)
      return
    }
    let cancelled = false
    getProgramme(id)
      .then((p) => {
        if (!cancelled) setProgramme(p ?? programmeById(id))
      })
      .catch(() => {
        if (!cancelled) setProgramme(programmeById(id))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  if (loading) return <Spinner />

  if (!programme) {
    return (
      <div className="pb-16">
        <EmptyState
          title="Programme not found"
          body="The programme you are looking for does not exist or is no longer offered. Browse the full list of programmes instead."
          action={<Button to="/programmes">Browse programmes</Button>}
        />
      </div>
    )
  }

  const p = programme
  const left = Math.max(p.seats - p.seatsFilled, 0)
  const filledPct = p.seats > 0 ? Math.round((p.seatsFilled / p.seats) * 100) : 0
  const feeRow = feeRowFor(p)
  const applyTo = !user ? '/register' : '/student/apply'
  // The programme's own deadline; fall back to the shared Round 1 deadline
  // when a database row has none set.
  const deadline = p.deadline || ROUND_1_DEADLINE

  return (
    <div className="space-y-8 pb-16">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <Link
          to="/programmes"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-deep hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to all programmes
        </Link>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="orange">{p.level}</Badge>
              <Badge tone="gray">{p.code}</Badge>
              {left === 0 && <Badge tone="red">Seats full</Badge>}
            </div>
            <h1 className="mt-3 max-w-2xl text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
              {p.name}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-600">
              {p.description}
            </p>
          </div>
          <Card className="w-full sm:w-72">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Annual fee
            </p>
            <p className="mt-1 text-3xl font-extrabold text-navy">{formatINR(p.fees)}</p>
            <p className="mt-1 text-xs text-gray-500">
              + {formatINR(APPLICATION_FEE)} application fee (one-time, non-refundable)
            </p>
            <div className="mt-4">
              <Button to={applyTo} className="w-full">
                Apply Now <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
            {!user && (
              <p className="mt-2 text-center text-xs text-gray-500">
                You will create your student account first.
              </p>
            )}
          </Card>
        </div>
      </motion.div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
            <Clock className="h-4 w-4 text-brand-deep" /> Duration
          </p>
          <p className="mt-2 text-lg font-bold text-navy">{p.duration}</p>
        </Card>
        <Card>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
            <GraduationCap className="h-4 w-4 text-brand-deep" /> Eligibility
          </p>
          <p className="mt-2 text-sm font-semibold leading-snug text-navy">{p.eligibility}</p>
        </Card>
        <Card>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
            <Users className="h-4 w-4 text-brand-deep" /> Seats
          </p>
          <p className="mt-2 text-lg font-bold text-navy">
            {left} left <span className="text-sm font-semibold text-gray-500">of {p.seats}</span>
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-orange-100">
            <div className="h-full rounded-full bg-brand" style={{ width: `${filledPct}%` }} />
          </div>
          <p className="mt-1 text-xs text-gray-500">{filledPct}% filled</p>
        </Card>
        <Card>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
            <CalendarDays className="h-4 w-4 text-brand-deep" /> Apply by
          </p>
          <p className="mt-2 text-lg font-bold text-navy">{deadline}</p>
        </Card>
      </div>

      <section aria-label="Fee breakdown">
        <h2 className="mb-3 flex items-center gap-2 text-xl font-extrabold tracking-tight text-navy">
          <IndianRupee className="h-5 w-5 text-brand-deep" /> Fee breakdown
        </h2>
        <Card>
          {feeRow ? (
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between border-b border-orange-50 pb-2">
                <dt className="text-gray-600">Tuition fee / year</dt>
                <dd className="font-semibold text-navy">{formatINR(feeRow.tuition)}</dd>
              </div>
              <div className="flex justify-between border-b border-orange-50 pb-2">
                <dt className="text-gray-600">Other fees / year</dt>
                <dd className="font-semibold text-navy">{formatINR(feeRow.other)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="font-bold text-navy">Total / year</dt>
                <dd className="font-extrabold text-navy">{formatINR(feeRow.total)}</dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-gray-600">
              Annual fee: <strong className="text-navy">{formatINR(p.fees)}</strong>. Confirm the
              detailed break-up with the admission helpdesk before paying.
            </p>
          )}
          <p className="mt-3 text-xs text-gray-500">
            Application fee {formatINR(APPLICATION_FEE)} is paid once at submission and is
            non-refundable. Seat confirmation requires payment of the Term 1 fee by the published
            deadline.
          </p>
        </Card>
      </section>

      <section aria-label="How to apply">
        <Card className="bg-brand-light/60">
          <h2 className="text-lg font-bold text-navy">How to apply for {p.name}</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-gray-700">
            <li>Register a student account (or sign in if you already have one).</li>
            <li>Start a new application and select {p.name}.</li>
            <li>Fill in your personal and academic details and upload the required documents.</li>
            <li>Pay the {formatINR(APPLICATION_FEE)} application fee and submit before {deadline}.</li>
            <li>Track verification on the Track page and confirm your seat once approved.</li>
          </ol>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button to={applyTo}>
              Apply Now <ArrowRight className="h-4 w-4" />
            </Button>
            <Button to="/eligibility" variant="outline">
              Check eligibility
            </Button>
          </div>
        </Card>
      </section>
    </div>
  )
}
