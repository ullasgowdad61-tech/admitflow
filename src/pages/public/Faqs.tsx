import { useState } from 'react'
import { motion } from 'framer-motion'
import { ChevronDown, Clock, Mail, MapPin, Phone } from 'lucide-react'
import { FAQS, UNIVERSITY } from '../../data/content'
import { Button, Card, PageHeader } from '../../components/ui'

export default function Faqs() {
  const [open, setOpen] = useState<number | null>(0)

  return (
    <div className="space-y-8 pb-16">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <PageHeader
          title="Frequently asked questions"
          subtitle="Answers to the questions applicants ask most. Still stuck? The helpdesk details are at the bottom of this page."
        />
      </motion.div>

      <div className="space-y-3" role="list">
        {FAQS.map((f, i) => {
          const isOpen = open === i
          return (
            <div key={f.q} role="listitem">
              <Card className="p-0">
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : i)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
              >
                <span className="font-bold text-navy">{f.q}</span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-brand-deep transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <p className="border-t border-orange-100 px-5 py-4 text-sm leading-relaxed text-gray-600">
                  {f.a}
                </p>
              )}
              </Card>
            </div>
          )
        })}
      </div>

      <section aria-label="Helpdesk contact">
        <Card className="bg-brand-light/60">
          <h2 className="text-lg font-bold text-navy">Still need help? Contact the helpdesk</h2>
          <div className="mt-3 grid gap-3 text-sm text-gray-700 sm:grid-cols-2">
            <p className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-brand-deep" />
              <a href={`mailto:${UNIVERSITY.email}`} className="font-semibold text-brand-deep underline">
                {UNIVERSITY.email}
              </a>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-brand-deep" /> {UNIVERSITY.phone}
            </p>
            <p className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-brand-deep" /> {UNIVERSITY.helpdeskHours}
            </p>
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" />
              {UNIVERSITY.helpdeskOffice}
            </p>
          </div>
          <div className="mt-5">
            <Button to="/contact">Go to the contact page</Button>
          </div>
        </Card>
      </section>
    </div>
  )
}
