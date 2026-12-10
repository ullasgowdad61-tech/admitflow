import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  FileText,
  ShieldCheck,
  Upload,
  Users,
} from 'lucide-react'
import { IMPORTANT_DATES } from '../../data/content'
import { Button, Card, PageHeader, StatusBadge } from '../../components/ui'
import { APPLICATION_STATUSES, STATUS_LABELS } from '../../lib/types'
import type { ApplicationStatus } from '../../lib/types'

const STEPS: {
  n: number
  title: string
  who: string
  what: string
  when: string
  icon: ReactNode
}[] = [
  {
    n: 1,
    title: 'Register',
    who: 'You, the applicant',
    what: 'Create your AdmitFlow student account with your full name, email and phone number. You receive a verification email — confirm it before you can sign in.',
    when: 'Any time from 01 Jun 2026, when applications open.',
    icon: <Users className="h-5 w-5" />,
  },
  {
    n: 2,
    title: 'Apply',
    who: 'You, the applicant',
    what: 'Choose your programme and fill in your personal and academic details — qualifying exam, institution, board, passing year and marks. Pay the ₹500 application fee and submit.',
    when: 'Before the last date to apply: 31 Jul 2026, 11:59 PM IST.',
    icon: <FileText className="h-5 w-5" />,
  },
  {
    n: 3,
    title: 'Upload documents',
    who: 'You, the applicant',
    what: 'Upload a photograph, signature, identity proof, previous marks card and transfer certificate (JPG, PNG or PDF, under 5 MB each). You can upload while filling the form or afterwards from the application page.',
    when: 'With your application, before 31 Jul 2026. Missing documents hold up verification.',
    icon: <Upload className="h-5 w-5" />,
  },
  {
    n: 4,
    title: 'Verification',
    who: 'Admission officers',
    what: 'An officer checks every detail and document against the published eligibility rules. If something is unclear or incorrect, the status changes to Documents Required with the exact reason — you correct and resubmit only that part. Your application is not cancelled.',
    when: 'Verification completes by 07 Aug 2026.',
    icon: <ShieldCheck className="h-5 w-5" />,
  },
  {
    n: 5,
    title: 'Seat confirmation',
    who: 'You, with the admission office',
    what: 'Verified applications are approved and the merit list is published (Merit List 1 on 12 Aug 2026). If your name is on the list, confirm your seat by paying the Term 1 fee.',
    when: 'Fee payment deadline: 20 Aug 2026. Classes begin 01 Sep 2026 (orientation from 25 Aug 2026).',
    icon: <CheckCircle2 className="h-5 w-5" />,
  },
]

const STATUS_HELP: Record<ApplicationStatus, string> = {
  draft: 'You started an application but have not submitted it yet. You can edit everything.',
  submitted: 'Your application and fee have been received and are waiting for an officer to pick them up.',
  under_review: 'An admission officer is checking your details and documents right now.',
  documents_required: 'Something needs correction — the Track page shows the exact reason. Fix and resubmit that part.',
  resubmitted: 'You corrected the flagged items and sent the application back for review.',
  verified: 'Your details and documents have been verified against the eligibility rules.',
  approved: 'Your application is approved. Confirm your seat by paying the Term 1 fee before the deadline.',
  rejected: 'Your application did not meet the published criteria. The reason is shown on the Track page.',
}

export default function Process() {
  return (
    <div className="space-y-10 pb-16">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <PageHeader
          title="Admission process"
          subtitle="Five steps from registration to seat confirmation — what happens at each step, who does it, and by when."
          actions={
            <Button to="/register">
              Start your application <ArrowRight className="h-4 w-4" />
            </Button>
          }
        />
      </motion.div>

      {/* Steps */}
      <ol className="space-y-4">
        {STEPS.map((s) => (
          <li key={s.n}>
            <Card>
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="flex shrink-0 items-start gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-deep text-base font-extrabold text-white">
                    {s.n}
                  </span>
                  <div className="rounded-xl bg-brand-light p-2.5 text-brand-deep sm:hidden">
                    {s.icon}
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <div className="hidden rounded-xl bg-brand-light p-2 text-brand-deep sm:block">
                      {s.icon}
                    </div>
                    <h2 className="text-lg font-bold text-navy">{s.title}</h2>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600">{s.what}</p>
                  <p className="mt-2 text-sm text-gray-600">
                    <span className="font-semibold text-navy">Who:</span> {s.who}
                  </p>
                  <p className="mt-1 flex items-start gap-1.5 text-sm text-gray-600">
                    <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" />
                    {s.when}
                  </p>
                </div>
              </div>
            </Card>
          </li>
        ))}
      </ol>

      {/* Key dates */}
      <section aria-label="Important dates">
        <h2 className="mb-3 text-xl font-extrabold tracking-tight text-navy">Important dates</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {IMPORTANT_DATES.map((d) => (
            <Card key={d.title}>
              <p className="text-sm font-extrabold text-brand-deep">{d.date}</p>
              <h3 className="mt-1 font-bold text-navy">{d.title}</h3>
              <p className="mt-1 text-sm text-gray-600">{d.detail}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Application statuses */}
      <section aria-label="Application statuses">
        <h2 className="mb-2 text-xl font-extrabold tracking-tight text-navy">
          The 8 application statuses
        </h2>
        <p className="mb-4 max-w-2xl text-sm text-gray-600">
          Your application moves through these statuses. You can see the current status — and any
          officer remarks — on the Track page at any time.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {APPLICATION_STATUSES.map((status) => (
            <Card key={status}>
              <StatusBadge status={status} />
              <p className="mt-2 text-sm text-gray-600">{STATUS_HELP[status]}</p>
              <p className="mt-1 text-xs font-semibold text-gray-400">
                Status code: {STATUS_LABELS[status]}
              </p>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <Card className="bg-brand-light/60">
          <h2 className="text-lg font-bold text-navy">Need help with a step?</h2>
          <p className="mt-1 text-sm text-gray-600">
            Check the FAQs, or contact the admission helpdesk — details are on the Contact page.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button to="/faqs" variant="outline">
              Read the FAQs
            </Button>
            <Button to="/contact" variant="outline">
              Contact helpdesk
            </Button>
          </div>
        </Card>
      </section>
    </div>
  )
}
