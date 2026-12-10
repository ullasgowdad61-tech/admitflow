import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { motion } from 'framer-motion'
import { Bot, Info, Mail, Phone, Send } from 'lucide-react'
import { ADMITRA_CHIPS, ADMITRA_GREETING, answerAdmitra } from '../../lib/admitra'
import { UNIVERSITY } from '../../data/content'
import { Card, PageHeader } from '../../components/ui'

interface ChatMessage {
  from: 'user' | 'bot'
  text: string
}

export default function AiAssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { from: 'bot', text: ADMITRA_GREETING },
  ])
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = (text: string) => {
    const q = text.trim()
    if (!q) return
    setMessages((m) => [...m, { from: 'user', text: q }, { from: 'bot', text: answerAdmitra(q) }])
    setInput('')
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    send(input)
  }

  return (
    <div>
      <PageHeader
        title="Admitra AI"
        subtitle="Your admission assistant — ask about programmes, eligibility, fees, dates, documents and how to apply."
      />

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="mx-auto max-w-3xl"
      >
        <Card className="mb-4">
          <p className="flex items-start gap-2 text-sm text-gray-700">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" />
            <span>
              Admitra AI answers only from verified programme data — the official programme
              catalogue, fees, dates and FAQs. It never guesses admission rules. When it cannot
              verify something, it escalates you to the admission helpdesk instead of inventing an
              answer.
            </span>
          </p>
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="h-4 w-4 text-brand-deep" />
              <a href={`mailto:${UNIVERSITY.email}`} className="font-semibold text-brand-deep hover:underline">
                {UNIVERSITY.email}
              </a>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Phone className="h-4 w-4 text-brand-deep" />
              <a href={`tel:${UNIVERSITY.phone.replace(/[^0-9]/g, '')}`} className="font-semibold text-brand-deep hover:underline">
                {UNIVERSITY.phone}
              </a>
              <span className="text-gray-500">({UNIVERSITY.helpdeskHours})</span>
            </span>
          </p>
        </Card>

        <div className="flex h-[62vh] flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-orange-100">
          <div className="bg-gradient-to-r from-brand to-orange-400 px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5" />
              <div>
                <p className="text-sm font-bold">Admitra AI</p>
                <p className="text-[11px] text-orange-100">
                  {UNIVERSITY.name} · Admission Assistant · Answers from verified programme data
                </p>
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-warm px-3 py-4 sm:px-4">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    m.from === 'user'
                      ? 'bg-gradient-to-r from-brand to-orange-400 text-white'
                      : 'bg-white text-navy shadow-sm ring-1 ring-orange-100'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-orange-100 bg-white px-3 pt-2 sm:px-4">
            <div className="flex flex-wrap gap-1.5 pb-2">
              {ADMITRA_CHIPS.map((chip) => (
                <button
                  key={chip}
                  onClick={() => send(chip)}
                  className="rounded-full bg-brand-light px-2.5 py-1 text-xs font-semibold text-brand-deep hover:bg-orange-100"
                >
                  {chip}
                </button>
              ))}
            </div>
            <form onSubmit={onSubmit} className="flex gap-2 pb-3">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about programmes, fees, dates…"
                className="min-w-0 flex-1 rounded-full border border-orange-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
                aria-label="Message Admitra AI"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="rounded-full bg-brand-deep p-2.5 text-white hover:bg-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
            <p className="pb-2 text-center text-[10px] leading-tight text-gray-400">
              Admitra AI answers only from verified programme data. For a definitive answer,
              contact the admission office at {UNIVERSITY.email} or {UNIVERSITY.phone}.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
