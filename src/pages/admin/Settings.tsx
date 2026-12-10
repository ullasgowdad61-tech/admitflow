import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle } from 'lucide-react'
import { getAppSetting, listProgrammes, setAppSetting, upsertProgramme } from '../../lib/db'
import { BackendNotConfiguredError } from '../../lib/supabase'
import type { Programme } from '../../lib/types'
import {
  BackendNotice,
  Button,
  Card,
  Field,
  PageHeader,
  Spinner,
  inputCls,
} from '../../components/ui'

const DEFAULTS = {
  application_fee: '500',
  admissions_year: '2026–27',
  round1_deadline: '31 Jul 2026',
}

export default function AdminSettings() {
  const [fee, setFee] = useState(DEFAULTS.application_fee)
  const [year, setYear] = useState(DEFAULTS.admissions_year)
  const [deadline, setDeadline] = useState(DEFAULTS.round1_deadline)
  const [programmes, setProgrammes] = useState<Programme[]>([])
  const [deadlineProgId, setDeadlineProgId] = useState('')
  const [deadlineValue, setDeadlineValue] = useState('')
  const [saving, setSaving] = useState(false)
  const [savingDeadline, setSavingDeadline] = useState(false)
  const [loading, setLoading] = useState(true)
  const [backendMissing, setBackendMissing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      try {
        const [f, y, d, progs] = await Promise.all([
          getAppSetting('application_fee'),
          getAppSetting('admissions_year'),
          getAppSetting('round1_deadline'),
          listProgrammes(),
        ])
        if (cancelled) return
        if (f !== null) setFee(f)
        if (y !== null) setYear(y)
        if (d !== null) setDeadline(d)
        setProgrammes(progs)
      } catch (e) {
        if (e instanceof BackendNotConfiguredError) setBackendMissing(true)
        else setError(e instanceof Error ? e.message : 'Could not load settings.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  async function handleSaveSettings() {
    const feeNum = Number(fee)
    if (Number.isNaN(feeNum) || feeNum < 0) {
      setError('Application fee must be a valid number of rupees.')
      return
    }
    if (!year.trim() || !deadline.trim()) {
      setError('Admissions year and Round 1 deadline are required.')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await setAppSetting('application_fee', String(feeNum))
      await setAppSetting('admissions_year', year.trim())
      await setAppSetting('round1_deadline', deadline.trim())
      setNotice('Admission settings saved.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save settings.')
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveProgrammeDeadline() {
    const prog = programmes.find((p) => p.id === deadlineProgId)
    if (!prog) {
      setError('Please select a programme first.')
      return
    }
    if (!deadlineValue.trim()) {
      setError('Please enter a deadline for the selected programme.')
      return
    }
    setSavingDeadline(true)
    setError('')
    setNotice('')
    try {
      await upsertProgramme({ ...prog, deadline: deadlineValue.trim() })
      setNotice(`Deadline for ${prog.name} updated to ${deadlineValue.trim()}.`)
      setProgrammes(await listProgrammes())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update the programme deadline.')
    } finally {
      setSavingDeadline(false)
    }
  }

  if (backendMissing) return <BackendNotice context="admission settings" />
  if (loading) return <Spinner />

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <PageHeader
        title="Settings"
        subtitle="Admission settings for AdmitFlow · REVA University. Changes here apply to the live admission portal."
      />

      {error && (
        <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-error">{error}</p>
      )}
      {notice && (
        <p className="mb-4 rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-success">{notice}</p>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-bold text-navy">Admission settings</h2>
          <div className="mt-4 space-y-4">
            <Field label="Application fee (₹)" hint="Flat fee charged to every applicant at submission.">
              <input
                className={inputCls}
                type="number"
                min={0}
                value={fee}
                onChange={(e) => setFee(e.target.value)}
              />
            </Field>
            <Field label="Admissions year" hint="Shown across the portal, e.g. 2026–27.">
              <input className={inputCls} value={year} onChange={(e) => setYear(e.target.value)} />
            </Field>
            <Field label="Round 1 deadline" hint="Last date to apply for Round 1, e.g. 31 Jul 2026.">
              <input className={inputCls} value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </Field>
            <Button onClick={() => void handleSaveSettings()} disabled={saving}>
              {saving ? 'Saving…' : 'Save settings'}
            </Button>
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-navy">Programme deadlines</h2>
          <p className="mt-1 text-sm text-gray-600">
            Change the application deadline for one programme at a time. For full programme
            edits (seats, fees, eligibility), use the Programmes page.
          </p>
          <div className="mt-4 space-y-4">
            <Field label="Programme">
              <select
                className={inputCls}
                value={deadlineProgId}
                onChange={(e) => {
                  setDeadlineProgId(e.target.value)
                  const p = programmes.find((prog) => prog.id === e.target.value)
                  setDeadlineValue(p?.deadline ?? '')
                }}
              >
                <option value="">Select a programme…</option>
                {programmes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name} (current: {p.deadline})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="New deadline">
              <input
                className={inputCls}
                value={deadlineValue}
                onChange={(e) => setDeadlineValue(e.target.value)}
                placeholder="31 Jul 2026"
              />
            </Field>
            <Button
              variant="secondary"
              onClick={() => void handleSaveProgrammeDeadline()}
              disabled={savingDeadline || !deadlineProgId}
            >
              {savingDeadline ? 'Saving…' : 'Save programme deadline'}
            </Button>
          </div>
        </Card>
      </div>

      <Card className="mt-6 border-2 border-dashed border-error/40">
        <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
          <AlertTriangle className="h-5 w-5 text-error" /> Danger zone — what is NOT configured here
        </h2>
        <p className="mt-2 text-sm text-gray-600">
          Row Level Security (RLS) policies, authentication rules and storage bucket permissions
          are configured in the Supabase dashboard and SQL files — not on this page. Changing
          settings here never changes who can see or edit data; that is enforced by the database.
          Do not attempt to weaken access rules from the browser. If an officer or student reports
          seeing data they should not, or being blocked from data they should see, the fix belongs
          in the Supabase RLS policies, and every change there should be reviewed and recorded.
        </p>
      </Card>
    </motion.div>
  )
}
