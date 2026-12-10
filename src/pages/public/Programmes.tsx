import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Award, Bus, Clock, Search, Users } from 'lucide-react'
import {
  APPLICATION_FEE,
  BUS_FEES,
  BUS_FEE_NOTE,
  FEE_TABLE,
  PROGRAMMES,
  SCHOLARSHIP_NOTE,
  formatINR,
} from '../../data/content'
import { Badge, Button, Card, EmptyState, PageHeader, Spinner, inputCls } from '../../components/ui'
import { listProgrammes } from '../../lib/db'
import type { Programme, ProgrammeLevel } from '../../lib/types'

type LevelFilter = 'All' | ProgrammeLevel

const LEVELS: LevelFilter[] = ['All', 'UG', 'PG', 'Diploma']

export default function Programmes() {
  const [programmes, setProgrammes] = useState<Programme[]>(PROGRAMMES)
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [level, setLevel] = useState<LevelFilter>('All')

  useEffect(() => {
    let cancelled = false
    listProgrammes()
      .then((list) => {
        if (!cancelled && list.length > 0) setProgrammes(list)
      })
      .catch(() => {
        // Knowledge-base fallback already in state.
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return programmes.filter((p) => {
      if (level !== 'All' && p.level !== level) return false
      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      )
    })
  }, [programmes, query, level])

  return (
    <div className="space-y-10 pb-16">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <PageHeader
          title="Programmes"
          subtitle="Undergraduate, postgraduate and diploma programmes open for Admissions 2026–27. Pick a programme to see full details, eligibility and fees."
        />
      </motion.div>

      {/* Search + level filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search programmes, e.g. Computer Science, MBA…"
            aria-label="Search programmes"
            className={`${inputCls} pl-10`}
          />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by level">
          {LEVELS.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLevel(l)}
              aria-pressed={level === l}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                level === l
                  ? 'bg-brand-deep text-white shadow-sm'
                  : 'bg-white text-navy ring-1 ring-orange-200 hover:bg-brand-light'
              }`}
            >
              {l === 'All' ? 'All levels' : l}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No programmes match your search"
          body="Try a different search term or clear the level filter to see all programmes."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setQuery('')
                setLevel('All')
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => {
            const left = Math.max(p.seats - p.seatsFilled, 0)
            const filledPct = p.seats > 0 ? Math.round((p.seatsFilled / p.seats) * 100) : 0
            return (
              <Card key={p.id} className="flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <Badge tone="orange">{p.level}</Badge>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500">
                    <Clock className="h-3.5 w-3.5" /> {p.duration}
                  </span>
                </div>
                <h2 className="mt-3 font-bold leading-snug text-navy">
                  <Link to={`/programmes/${p.id}`} className="hover:text-brand-deep">
                    {p.name}
                  </Link>
                </h2>
                <p className="mt-1 flex-1 text-sm text-gray-600">{p.description}</p>
                <p className="mt-3 text-sm text-gray-600">
                  <span className="font-semibold text-navy">Eligibility:</span> {p.eligibility}
                </p>
                <p className="mt-2 text-sm">
                  <span className="text-lg font-extrabold text-navy">{formatINR(p.fees)}</span>
                  <span className="text-gray-500"> / year</span>
                </p>
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" /> {left} of {p.seats} seats left
                    </span>
                    <span>{filledPct}% filled</span>
                  </div>
                  <div
                    className="mt-1.5 h-2 overflow-hidden rounded-full bg-orange-100"
                    role="progressbar"
                    aria-valuenow={filledPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${p.name}: ${filledPct}% of seats filled`}
                  >
                    <div className="h-full rounded-full bg-brand" style={{ width: `${filledPct}%` }} />
                  </div>
                </div>
                <div className="mt-4">
                  <Button to={`/programmes/${p.id}`} variant="secondary" className="w-full">
                    View details <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Fee table */}
      <section aria-label="Fee structure">
        <h2 className="mb-3 text-xl font-extrabold tracking-tight text-navy">Fee structure</h2>
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b border-orange-100 bg-brand-light/60 text-left text-navy">
                <th className="px-5 py-3 font-bold">Level</th>
                <th className="px-5 py-3 text-right font-bold">Tuition / year</th>
                <th className="px-5 py-3 text-right font-bold">Other fees / year</th>
                <th className="px-5 py-3 text-right font-bold">Total / year</th>
              </tr>
            </thead>
            <tbody>
              {FEE_TABLE.map((row) => (
                <tr key={row.level} className="border-b border-orange-50 last:border-0">
                  <td className="px-5 py-3 font-semibold text-navy">{row.level}</td>
                  <td className="px-5 py-3 text-right">{formatINR(row.tuition)}</td>
                  <td className="px-5 py-3 text-right">{formatINR(row.other)}</td>
                  <td className="px-5 py-3 text-right font-bold text-navy">
                    {formatINR(row.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <p className="mt-3 text-sm text-gray-600">
          Application fee: <strong className="text-navy">{formatINR(APPLICATION_FEE)}</strong> for
          all applicants, paid online at submission and non-refundable.
        </p>
        <p className="mt-2 flex items-start gap-2 rounded-2xl bg-white p-4 text-sm text-gray-600 ring-1 ring-orange-100">
          <Award className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" />
          {SCHOLARSHIP_NOTE}
        </p>
      </section>

      {/* Bus / transport fees */}
      <section aria-label="Transport fees">
        <h2 className="mb-3 flex items-center gap-2 text-xl font-extrabold tracking-tight text-navy">
          <Bus className="h-5 w-5 text-brand-deep" /> Bus &amp; transport fees
        </h2>
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b border-orange-100 bg-brand-light/60 text-left text-navy">
                <th className="px-5 py-3 font-bold">Area / route</th>
                <th className="px-5 py-3 text-right font-bold">Fee per year</th>
              </tr>
            </thead>
            <tbody>
              {BUS_FEES.map((slab) => (
                <tr key={slab.area} className="border-b border-orange-50 last:border-0">
                  <td className="px-5 py-3 text-gray-700">{slab.area}</td>
                  <td className="px-5 py-3 text-right font-bold text-navy">
                    {formatINR(slab.feePerYear)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <p className="mt-3 text-sm text-gray-600">{BUS_FEE_NOTE}</p>
      </section>
    </div>
  )
}
