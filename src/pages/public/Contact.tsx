import { useState } from 'react'
import type { FormEvent } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send } from 'lucide-react'
import { UNIVERSITY } from '../../data/content'
import { Button, Card, Field, PageHeader, inputCls } from '../../components/ui'

export default function Contact() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please fill in your name, email and message.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.')
      return
    }
    // No email is actually sent from this form — the enquiry is only noted
    // on this page. The visitor is directed to email the helpdesk for a reply.
    setSubmitted(true)
  }

  return (
    <div className="space-y-8 pb-16">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <PageHeader
          title="Contact the admission helpdesk"
          subtitle="Questions about programmes, eligibility, documents or your application? Send us a note — or reach the helpdesk directly by email or phone."
        />
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Form */}
        <Card className="lg:col-span-3">
          {submitted ? (
            <div className="py-6 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-success" />
              <h2 className="mt-3 text-lg font-bold text-navy">Your enquiry has been noted</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-gray-600">
                Thank you, {name.trim()}. Your message is noted on this page only —{' '}
                <strong className="text-navy">no email has been sent from this form</strong>.
                For a reply, please email the helpdesk directly at{' '}
                <a
                  href={`mailto:${UNIVERSITY.email}`}
                  className="font-semibold text-brand-deep underline"
                >
                  {UNIVERSITY.email}
                </a>{' '}
                (mention your name and registered email), or call {UNIVERSITY.phone} during
                office hours.
              </p>
              <div className="mt-5">
                <Button
                  variant="outline"
                  onClick={() => {
                    setSubmitted(false)
                    setName('')
                    setEmail('')
                    setMessage('')
                  }}
                >
                  Send another enquiry
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4" noValidate>
              <Field label="Your name" required>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  autoComplete="name"
                  className={inputCls}
                />
              </Field>
              <Field label="Email" required>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className={inputCls}
                />
              </Field>
              <Field
                label="Message"
                required
                hint="Tell us your question — for example, which programme, or your Application ID if you have one."
              >
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can the helpdesk help you?"
                  rows={5}
                  className={`${inputCls} resize-y`}
                />
              </Field>
              {error && (
                <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-error">
                  {error}
                </p>
              )}
              <Button type="submit">
                <Send className="h-4 w-4" /> Submit enquiry
              </Button>
              <p className="text-xs text-gray-500">
                This form does not send an email. Your message is only noted here — email the
                helpdesk at {UNIVERSITY.email} for a reply.
              </p>
            </form>
          )}
        </Card>

        {/* Helpdesk details */}
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <h2 className="font-bold text-navy">Admission helpdesk</h2>
            <ul className="mt-3 space-y-3 text-sm text-gray-700">
              <li className="flex items-start gap-2">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" />
                <a
                  href={`mailto:${UNIVERSITY.email}`}
                  className="font-semibold text-brand-deep underline"
                >
                  {UNIVERSITY.email}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" />
                {UNIVERSITY.phone}
              </li>
              <li className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" />
                {UNIVERSITY.helpdeskHours}
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" />
                {UNIVERSITY.helpdeskOffice}
              </li>
            </ul>
          </Card>
          <Card>
            <h2 className="font-bold text-navy">Campus address</h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">
              {UNIVERSITY.name}
              <br />
              {UNIVERSITY.address}
            </p>
            <img
              src="/green-campus.jpg"
              alt="Green campus of REVA University"
              className="mt-3 h-40 w-full rounded-xl object-cover"
            />
          </Card>
        </div>
      </div>
    </div>
  )
}
