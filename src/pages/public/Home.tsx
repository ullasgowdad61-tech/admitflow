import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  Home as HomeIcon,
  MapPin,
  ShieldCheck,
  Upload,
  Users,
} from 'lucide-react'
import {
  ADMISSION_YEAR,
  APPLICATION_FEE,
  FAQS,
  HERO_HEADLINE,
  IMPORTANT_DATES,
  PROGRAMMES,
  ROUND_1_DEADLINE,
  TAGLINE,
  TOTAL_FILLED,
  TOTAL_SEATS,
  UNIVERSITY,
  formatINR,
} from '../../data/content'
import { Badge, Button, Card, StatCard } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { listProgrammes } from '../../lib/db'

const STEPS = [
  {
    n: 1,
    title: 'Register',
    text: 'Create your AdmitFlow account with your name, email and phone number.',
    icon: <Users className="h-5 w-5" />,
  },
  {
    n: 2,
    title: 'Apply',
    text: 'Choose a programme and fill in your personal and academic details.',
    icon: <FileText className="h-5 w-5" />,
  },
  {
    n: 3,
    title: 'Upload documents',
    text: 'Upload your photograph, signature, identity proof and marks cards.',
    icon: <Upload className="h-5 w-5" />,
  },
  {
    n: 4,
    title: 'Verification',
    text: 'Admission officers check your details and documents, and ask for corrections if needed.',
    icon: <ShieldCheck className="h-5 w-5" />,
  },
  {
    n: 5,
    title: 'Seat confirmation',
    text: 'Once verified and approved, confirm your seat by paying the Term 1 fee.',
    icon: <CheckCircle2 className="h-5 w-5" />,
  },
]

const BENEFITS = [
  {
    title: 'Apply from home',
    text: 'The whole application is online — no queues, no campus visits just to submit a form.',
    icon: <HomeIcon className="h-5 w-5" />,
  },
  {
    title: 'Live tracking',
    text: 'Follow your application from Draft to Approved on the Track page, with officer remarks at every step.',
    icon: <Bell className="h-5 w-5" />,
  },
  {
    title: 'Verified documents',
    text: 'Upload once, get clear feedback. If a document needs correction, you re-upload only that document.',
    icon: <ShieldCheck className="h-5 w-5" />,
  },
  {
    title: 'Secure by design',
    text: 'Your account, documents and application data are stored securely and only admission staff can review them.',
    icon: <CheckCircle2 className="h-5 w-5" />,
  },
]

/** Homepage statistics, computed from live programme data when available. */
interface LiveStats {
  count: number
  seats: number
  filled: number
}

/** Local constants used only when the database call fails or returns nothing. */
const FALLBACK_STATS: LiveStats = {
  count: PROGRAMMES.length,
  seats: TOTAL_SEATS,
  filled: TOTAL_FILLED,
}

export default function Home() {
  const { backendConfigured } = useAuth()
  const featured = PROGRAMMES.slice(0, 4)
  const [liveStats, setLiveStats] = useState<LiveStats | null>(null)

  useEffect(() => {
    let cancelled = false
    // listProgrammes() returns the local catalogue when Supabase is not
    // configured or the query fails, so a non-empty result always gives
    // usable numbers; an empty result means keep the local constants.
    listProgrammes()
      .then((programmes) => {
        if (cancelled || programmes.length === 0) return
        setLiveStats({
          count: programmes.length,
          seats: programmes.reduce((s, p) => s + p.seats, 0),
          filled: programmes.reduce((s, p) => s + p.seatsFilled, 0),
        })
      })
      .catch(() => {
        // Database unreachable — keep the local-constant fallback.
      })
    return () => {
      cancelled = true
    }
  }, [])

  const stats = liveStats ?? FALLBACK_STATS

  return (
    <div className="space-y-14 pb-16">
      {/* Hero */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden rounded-3xl bg-navy text-white"
      >
        <img
          src="/green-campus.jpg"
          alt="Green campus of REVA University, Bengaluru"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-deep/95 via-brand/80 to-brand/30" />
        <div className="relative px-6 py-14 sm:px-10 sm:py-20">
          <Badge tone="orange">
            Admissions {ADMISSION_YEAR} · {UNIVERSITY.name}
          </Badge>
          <h1 className="mt-4 max-w-xl text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            {HERO_HEADLINE}
          </h1>
          <p className="mt-3 max-w-lg text-base text-orange-50 sm:text-lg">{TAGLINE}</p>
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-orange-100">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" /> Round 1 deadline: {ROUND_1_DEADLINE}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4" /> {UNIVERSITY.city}
            </span>
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-brand-deep shadow-sm transition hover:bg-orange-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-deep"
            >
              Apply Now <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/programmes"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/70 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-deep"
            >
              Explore Programmes
            </Link>
          </div>
          <p className="mt-4 text-xs text-orange-100">
            Application fee {formatINR(APPLICATION_FEE)} for all applicants · Non-refundable
          </p>
        </div>
      </motion.section>

      {/* Statistics */}
      <section aria-label="Admission statistics">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Programmes"
            value={String(stats.count)}
            sub={`Admissions ${ADMISSION_YEAR}`}
            icon={<GraduationCap className="h-5 w-5" />}
            to="/programmes"
          />
          <StatCard
            label="Total seats"
            value={stats.seats.toLocaleString('en-IN')}
            sub={`Across all ${stats.count} programmes`}
            icon={<Users className="h-5 w-5" />}
            to="/programmes"
          />
          <StatCard
            label="Seats filled"
            value={stats.filled.toLocaleString('en-IN')}
            sub={`${stats.seats - stats.filled} seats still open`}
            icon={<CheckCircle2 className="h-5 w-5" />}
            to="/programmes"
          />
          <StatCard
            label="Important dates"
            value={String(IMPORTANT_DATES.length)}
            sub={`Applications close ${ROUND_1_DEADLINE}`}
            icon={<Clock className="h-5 w-5" />}
            to="/process"
          />
        </div>
        {backendConfigured && (
          <p className="mt-3 text-center text-xs text-gray-500">
            Live application counts appear on the student and staff dashboards once you sign in.
          </p>
        )}
      </section>

      {/* Admission process overview */}
      <section aria-label="Admission process overview">
        <div className="mb-6 text-center">
          <h2 className="text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
            Admission in 5 simple steps
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-gray-600">
            From registration to seat confirmation — everything happens online on AdmitFlow.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((s) => (
            <Card key={s.n} className="relative">
              <span className="absolute right-4 top-4 flex h-7 w-7 items-center justify-center rounded-full bg-brand-light text-sm font-extrabold text-brand-deep">
                {s.n}
              </span>
              <div className="rounded-xl bg-brand-light p-2.5 text-brand-deep w-fit">{s.icon}</div>
              <h3 className="mt-3 font-bold text-navy">{s.title}</h3>
              <p className="mt-1 text-sm text-gray-600">{s.text}</p>
            </Card>
          ))}
        </div>
        <div className="mt-5 text-center">
          <Button to="/process" variant="outline">
            See the full process <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </section>

      {/* Featured programmes */}
      <section aria-label="Featured programmes">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
              Featured programmes
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              Popular choices for Admissions {ADMISSION_YEAR}.
            </p>
          </div>
          <Button to="/programmes" variant="outline">
            View all {PROGRAMMES.length} programmes
          </Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((p) => {
            const left = p.seats - p.seatsFilled
            return (
              <Card key={p.id} className="flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <Badge tone="orange">{p.level}</Badge>
                  <span className="text-xs font-semibold text-gray-500">{p.duration}</span>
                </div>
                <h3 className="mt-3 font-bold leading-snug text-navy">{p.name}</h3>
                <p className="mt-1 flex-1 text-sm text-gray-600">{p.description}</p>
                <p className="mt-3 text-sm">
                  <span className="font-bold text-navy">{formatINR(p.fees)}</span>
                  <span className="text-gray-500"> / year</span>
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {left} of {p.seats} seats left
                </p>
                <div className="mt-4">
                  <Button to={`/programmes/${p.id}`} variant="secondary" className="w-full">
                    View details <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      </section>

      {/* Benefits / how it works */}
      <section aria-label="Why AdmitFlow">
        <div className="mb-6 text-center">
          <h2 className="text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
            Why apply through AdmitFlow?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-gray-600">
            How it works: register, apply, upload documents, get verified — and track it all from
            your dashboard.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((b) => (
            <Card key={b.title}>
              <div className="rounded-xl bg-brand-light p-2.5 text-brand-deep w-fit">{b.icon}</div>
              <h3 className="mt-3 font-bold text-navy">{b.title}</h3>
              <p className="mt-1 text-sm text-gray-600">{b.text}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Campus gallery */}
      <section aria-label="Campus photos">
        <h2 className="mb-4 text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
          Life at {UNIVERSITY.name}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <figure className="overflow-hidden rounded-2xl">
            <img
              src="/green-campus.jpg"
              alt="Green campus of REVA University"
              className="h-56 w-full object-cover sm:h-64"
            />
            <figcaption className="bg-white px-4 py-2 text-sm font-semibold text-navy ring-1 ring-orange-100">
              Green campus, Yelahanka
            </figcaption>
          </figure>
          <figure className="overflow-hidden rounded-2xl">
            <img
              src="/campus-walkway.jpg"
              alt="Campus walkway at REVA University"
              className="h-56 w-full object-cover sm:h-64"
            />
            <figcaption className="bg-white px-4 py-2 text-sm font-semibold text-navy ring-1 ring-orange-100">
              Campus walkway
            </figcaption>
          </figure>
        </div>
        <p className="mt-3 text-sm text-gray-600">
          {UNIVERSITY.address}. Helpdesk: {UNIVERSITY.phone} · {UNIVERSITY.email} (
          {UNIVERSITY.helpdeskHours}).
        </p>
      </section>

      {/* FAQ preview */}
      <section aria-label="Frequently asked questions">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
            Frequently asked questions
          </h2>
          <Button to="/faqs" variant="outline">
            All FAQs
          </Button>
        </div>
        <div className="space-y-3">
          {FAQS.slice(0, 5).map((f) => (
            <Card key={f.q}>
              <h3 className="font-bold text-navy">{f.q}</h3>
              <p className="mt-1 text-sm text-gray-600">{f.a}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="rounded-3xl bg-brand-deep px-6 py-10 text-center text-white sm:px-10">
        <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          Ready to start your journey?
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-orange-100">
          Applications for {ADMISSION_YEAR} close on {ROUND_1_DEADLINE}. Register today and
          complete your application in minutes.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/register"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-brand-deep shadow-sm transition hover:bg-orange-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-deep"
          >
            Apply Now <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/contact"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/70 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-deep"
          >
            Talk to the helpdesk
          </Link>
        </div>
        <p className="mt-4 text-xs text-orange-100">
          Already registered? <Link to="/login" className="font-semibold underline">Sign in</Link>{' '}
          to continue your application.
        </p>
      </section>
    </div>
  )
}
