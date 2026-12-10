import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Info, ShieldCheck } from 'lucide-react'
import { PROGRAMMES } from '../../data/content'
import { Button, Card, PageHeader } from '../../components/ui'
import EligibilityChecker from '../../components/EligibilityChecker'

export default function Eligibility() {
  return (
    <div className="space-y-8 pb-16">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <PageHeader
          title="Eligibility criteria"
          subtitle="Check whether you meet the published criteria for a programme before you apply — then see the minimum qualification for every programme, Admissions 2026–27."
          actions={<Button to="/programmes">Browse programmes</Button>}
        />
      </motion.div>

      <EligibilityChecker context="public" />

      <section aria-label="Eligibility table">
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-orange-100 bg-brand-light/60 text-left text-navy">
                <th className="px-5 py-3 font-bold">Programme</th>
                <th className="px-5 py-3 font-bold">Qualification needed</th>
                <th className="px-5 py-3 text-right font-bold">Minimum %</th>
              </tr>
            </thead>
            <tbody>
              {PROGRAMMES.map((p) => (
                <tr key={p.id} className="border-b border-orange-50 last:border-0">
                  <td className="px-5 py-3 font-semibold text-navy">{p.name}</td>
                  <td className="px-5 py-3 text-gray-700">{p.eligibility}</td>
                  <td className="px-5 py-3 text-right font-bold text-navy">
                    {p.minPercentage}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </section>

      <section aria-label="How eligibility is decided" className="space-y-4">
        <Card>
          <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
            <ShieldCheck className="h-5 w-5 text-brand-deep" /> How eligibility is decided
          </h2>
          <ul className="mt-2 space-y-2 text-sm leading-relaxed text-gray-600">
            <li>
              These rules are <strong className="text-navy">administrator-configured</strong>:
              the admission office sets the qualification and minimum percentage for each
              programme, and the same rules apply to every applicant for that programme.
            </li>
            <li>
              Any eligibility result shown before submission is a{' '}
              <strong className="text-navy">preliminary</strong> check only — it tells you
              whether you appear to meet the published rules based on the details you entered.
            </li>
            <li>
              The <strong className="text-navy">final decision rests with authorised admission
              staff</strong>, who verify your documents and marks before an application is
              approved. Meeting the minimum percentage does not guarantee a seat: seats are
              limited and merit lists decide the final allotment.
            </li>
            <li>
              Some PG programmes also consider entrance scores (for example, GATE for M.Tech and
              CAT/MAT for MBA) as noted in the programme&apos;s eligibility line.
            </li>
          </ul>
        </Card>
        <Card className="bg-brand-light/60">
          <p className="flex items-start gap-2 text-sm text-gray-700">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" />
            <span>
              Not sure whether you qualify? Apply anyway before the deadline — the verification
              step will confirm it, and if a document needs correction you will be told exactly
              what to fix. Questions: see the{' '}
              <Link to="/faqs" className="font-semibold text-brand-deep underline">
                FAQs
              </Link>{' '}
              or contact the helpdesk.
            </span>
          </p>
          <div className="mt-4">
            <Button to="/register">Register &amp; apply</Button>
          </div>
        </Card>
      </section>
    </div>
  )
}
