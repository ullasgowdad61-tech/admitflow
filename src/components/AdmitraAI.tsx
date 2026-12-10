import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bot, Send, X } from 'lucide-react'
import { ADMITRA_CHIPS, ADMITRA_GREETING, answerAdmitra } from '../lib/admitra'
import { UNIVERSITY } from '../data/content'

interface ChatMessage {
  from: 'user' | 'bot'
  text: string
}

/**
 * Admitra AI — floating admission assistant.
 *
 * Rule-based answers from the verified knowledge base only (see
 * src/lib/admitra.ts). It never invents rules, fees or deadlines, and
 * escalates anything it cannot verify to the admission helpdesk.
 * A server-side AI integration point lives in
 * supabase/functions/admitra-ai/ — no API key is present in this code.
 */
export default function AdmitraAI() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([
    { from: 'bot', text: ADMITRA_GREETING },
  ])
  const bottomRef = useRef<HTMLDivElement>(null)

  const send = (text: string) => {
    const q = text.trim()
    if (!q) return
    setMessages((m) => [...m, { from: 'user', text: q }, { from: 'bot', text: answerAdmitra(q) }])
    setInput('')
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    send(input)
  }

  return (
    <>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Chat with Admitra AI"
        className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-gradient-to-r from-brand to-orange-400 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/30 transition hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep"
      >
        {open ? <X className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
        <span className="hidden sm:inline">Ask Admitra AI</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-20 right-5 z-50 flex h-[480px] w-[calc(100vw-2.5rem)] max-w-sm flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-orange-200"
            role="dialog"
            aria-label="Admitra AI chat"
          >
            <div className="bg-gradient-to-r from-brand to-orange-400 px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <Bot className="h-5 w-5" />
                <div>
                  <p className="text-sm font-bold">Admitra AI</p>
                  <p className="text-[11px] text-orange-100">
                    {UNIVERSITY.name} · Admission Assistant
                  </p>
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto bg-warm px-3 py-3">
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

            <div className="border-t border-orange-100 bg-white px-3 pt-2">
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
                  className="min-w-0 flex-1 rounded-full border border-orange-200 px-3.5 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
                  aria-label="Message Admitra AI"
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  className="rounded-full bg-brand-deep p-2.5 text-white hover:bg-brand"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
              <p className="pb-2 text-center text-[10px] leading-tight text-gray-400">
                Admitra AI answers only from verified programme data. For a definitive answer,
                contact the admission office.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
