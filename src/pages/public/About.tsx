import { motion } from 'framer-motion'
import {
  ArrowRight,
  Clock,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Target,
  Users,
} from 'lucide-react'
import {
  ADMISSION_YEAR,
  PROGRAMMES,
  TOTAL_SEATS,
  UNIVERSITY,
} from '../../data/content'
import { Button, Card, PageHeader, StatCard } from '../../components/ui'

export default function About() {
  return (
    <div className="space-y-10 pb-16">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <PageHeader
          title={`About ${UNIVERSITY.name} & AdmitFlow`}
          subtitle={`Admissions ${ADMISSION_YEAR} — the online admission management system of ${UNIVERSITY.name}, Bengaluru.`}
        />
      </motion.div>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="rounded-xl bg-brand-light p-2.5 text-brand-deep w-fit">
            <GraduationCap className="h-5 w-5" />
          </div>
          <h2 className="mt-3 text-lg font-bold text-navy">About {UNIVERSITY.name}</h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            {UNIVERSITY.name} is located at Rukmini Knowledge Park, Kattigenahalli, Yelahanka,
            Bengaluru. The university offers undergraduate, postgraduate and diploma programmes
            across engineering, computer applications and management — and admissions for{' '}
            {ADMISSION_YEAR} are managed end to end through AdmitFlow.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            <span className="inline-flex items-center gap-1 font-semibold text-navy">
              <MapPin className="h-4 w-4 text-brand-deep" /> Campus address
            </span>
            <br />
            {UNIVERSITY.address}
          </p>
        </Card>
        <Card>
          <div className="rounded-xl bg-brand-light p-2.5 text-brand-deep w-fit">
            <Target className="h-5 w-5" />
          </div>
          <h2 className="mt-3 text-lg font-bold text-navy">What is AdmitFlow?</h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            AdmitFlow is the university&apos;s online admission management system. Students
            register, apply, upload documents and track their application online. Admission
            officers verify documents and update statuses, and administrators oversee
            programmes, staff and the whole admission cycle — all in one place.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            There is no paper form to collect and no need to visit the campus just to apply.
            Every step, from registration to seat confirmation, leaves a clear record that both
            the student and the admission office can see.
          </p>
        </Card>
      </section>

      <section aria-label="Key figures">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Programmes"
            value={String(PROGRAMMES.length)}
            sub="UG, PG & Diploma"
            icon={<GraduationCap className="h-5 w-5" />}
          />
          <StatCard
            label="Total seats"
            value={TOTAL_SEATS.toLocaleString('en-IN')}
            sub={`Admissions ${ADMISSION_YEAR}`}
            icon={<Users className="h-5 w-5" />}
          />
          <StatCard
            label="Admission year"
            value={ADMISSION_YEAR}
            sub="Round 1 now open"
            icon={<Clock className="h-5 w-5" />}
          />
          <StatCard
            label="Helpdesk"
            value="9–5"
            sub="Mon–Sat · 080-4719-2600"
            icon={<Phone className="h-5 w-5" />}
          />
        </div>
      </section>

      <section aria-label="Mission">
        <Card>
          <h2 className="text-lg font-bold text-navy">Our mission</h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            To make admission to {UNIVERSITY.name} fair, transparent and simple: every applicant
            gets the same clear process, the same published eligibility rules, and a live view
            of where their application stands.
          </p>
          <h2 className="mt-6 text-lg font-bold text-navy">Why online admissions?</h2>
          <ul className="mt-2 space-y-2 text-sm text-gray-600">
            <li className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              Apply from anywhere — no travel, no queues, no lost paper forms.
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              Documents are checked once, with the exact reason shown if a correction is needed.
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              Merit lists and seat confirmations follow the same published rules for everyone.
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              Students, officers and administrators all work from the same live record.
            </li>
          </ul>
        </Card>
      </section>

      <section aria-label="Contact the helpdesk">
        <Card className="bg-brand-light/60">
          <h2 className="text-lg font-bold text-navy">Questions? Talk to the admission helpdesk</h2>
          <div className="mt-3 grid gap-3 text-sm text-gray-700 sm:grid-cols-3">
            <p className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-brand-deep" /> {UNIVERSITY.phone}
            </p>
            <p className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-brand-deep" /> {UNIVERSITY.email}
            </p>
            <p className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-brand-deep" /> {UNIVERSITY.helpdeskHours}
            </p>
          </div>
          <p className="mt-2 text-sm text-gray-600">{UNIVERSITY.helpdeskOffice}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button to="/programmes">
              Explore programmes <ArrowRight className="h-4 w-4" />
            </Button>
            <Button to="/contact" variant="outline">
              Contact us
            </Button>
          </div>
        </Card>
      </section>
    </div>
  )
}
