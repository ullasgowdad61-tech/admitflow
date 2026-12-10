import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Pencil, Plus } from 'lucide-react'
import { listProgrammes, upsertProgramme } from '../../lib/db'
import { BackendNotConfiguredError } from '../../lib/supabase'
import type { Programme, ProgrammeLevel } from '../../lib/types'
import { formatINR } from '../../data/content'
import {
  BackendNotice,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  PageHeader,
  Spinner,
  inputCls,
} from '../../components/ui'

const LEVELS: ProgrammeLevel[] = ['UG', 'PG', 'Diploma']

interface FormState {
  id: string
  code: string
  name: string
  level: ProgrammeLevel
  duration: string
  eligibility: string
  minPercentage: string
  seats: string
  fees: string
  deadline: string
  description: string
  active: boolean
}

const EMPTY_FORM: FormState = {
  id: '',
  code: '',
  name: '',
  level: 'UG',
  duration: '4 years',
  eligibility: '',
  minPercentage: '50',
  seats: '60',
  fees: '100000',
  deadline: '31 Jul 2026',
  description: '',
  active: true,
}

function toForm(p: Programme): FormState {
  return {
    id: p.id,
    code: p.code,
    name: p.name,
    level: p.level,
    duration: p.duration,
    eligibility: p.eligibility,
    minPercentage: String(p.minPercentage),
    seats: String(p.seats),
    fees: String(p.fees),
    deadline: p.deadline,
    description: p.description,
    active: p.active,
  }
}

export default function AdminProgrammes() {
  const [programmes, setProgrammes] = useState<Programme[]>([])
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [backendMissing, setBackendMissing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      setProgrammes(await listProgrammes())
    } catch (e) {
      if (e instanceof BackendNotConfiguredError) setBackendMissing(true)
      else setError(e instanceof Error ? e.message : 'Could not load programmes.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  function startAdd() {
    setForm(EMPTY_FORM)
    setShowForm(true)
    setNotice('')
    setError('')
  }

  function startEdit(p: Programme) {
    setForm(toForm(p))
    setShowForm(true)
    setNotice('')
    setError('')
  }

  async function handleSave() {
    if (!form.code.trim() || !form.name.trim()) {
      setError('Programme code and name are required.')
      return
    }
    const seats = Number(form.seats)
    const fees = Number(form.fees)
    const minPercentage = Number(form.minPercentage)
    if (Number.isNaN(seats) || seats < 0 || Number.isNaN(fees) || fees < 0 || Number.isNaN(minPercentage)) {
      setError('Seats, fees and minimum percentage must be valid numbers.')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await upsertProgramme({
        ...(form.id ? { id: form.id } : {}),
        code: form.code.trim(),
        name: form.name.trim(),
        level: form.level,
        duration: form.duration.trim(),
        eligibility: form.eligibility.trim(),
        minPercentage,
        seats,
        fees,
        deadline: form.deadline.trim(),
        description: form.description.trim(),
        active: form.active,
      })
      setNotice(form.id ? `Programme ${form.code} updated.` : `Programme ${form.code} added.`)
      setShowForm(false)
      setForm(EMPTY_FORM)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the programme.')
    } finally {
      setSaving(false)
    }
  }

  if (backendMissing) return <BackendNotice context="programme management" />
  if (loading) return <Spinner />

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <PageHeader
        title="Programmes"
        subtitle="Manage the REVA University programme catalogue for Admissions 2026–27 — seats, fees, eligibility and deadlines."
        actions={
          <Button onClick={startAdd}>
            <Plus className="h-4 w-4" /> Add programme
          </Button>
        }
      />

      {error && (
        <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-error">{error}</p>
      )}
      {notice && (
        <p className="mb-4 rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-success">{notice}</p>
      )}

      {showForm && (
        <Card className="mb-6">
          <h2 className="text-lg font-bold text-navy">{form.id ? `Edit ${form.code}` : 'Add a programme'}</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Code" required>
              <input className={inputCls} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="BTECH-CSE" />
            </Field>
            <Field label="Name" required>
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="B.Tech — Computer Science & Engineering" />
            </Field>
            <Field label="Level">
              <select className={inputCls} value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value as ProgrammeLevel })}>
                {LEVELS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </Field>
            <Field label="Duration">
              <input className={inputCls} value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} placeholder="4 years" />
            </Field>
            <Field label="Minimum percentage">
              <input className={inputCls} type="number" min={0} max={100} value={form.minPercentage} onChange={(e) => setForm({ ...form, minPercentage: e.target.value })} />
            </Field>
            <Field label="Seats">
              <input className={inputCls} type="number" min={0} value={form.seats} onChange={(e) => setForm({ ...form, seats: e.target.value })} />
            </Field>
            <Field label="Annual fees (₹)">
              <input className={inputCls} type="number" min={0} value={form.fees} onChange={(e) => setForm({ ...form, fees: e.target.value })} />
            </Field>
            <Field label="Application deadline">
              <input className={inputCls} value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} placeholder="31 Jul 2026" />
            </Field>
            <Field label="Eligibility">
              <input className={inputCls} value={form.eligibility} onChange={(e) => setForm({ ...form, eligibility: e.target.value })} placeholder="Class 12 with PCM, min 60%" />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Description">
                <textarea className={inputCls} rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold text-navy">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="h-4 w-4 accent-brand-deep"
              />
              Active — visible to applicants
            </label>
          </div>
          <p className="mt-4 rounded-xl bg-warm px-3 py-2 text-xs text-gray-600">
            Eligibility, fee and deadline changes are administrator-configured here. They become
            official only after verification against the university’s published admission
            notification — please confirm with the admission office before publishing a change.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => void handleSave()} disabled={saving}>
              {saving ? 'Saving…' : form.id ? 'Save changes' : 'Add programme'}
            </Button>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
          </div>
        </Card>
      )}

      {programmes.length === 0 ? (
        <EmptyState
          title="No programmes found"
          body="Add the first programme for Admissions 2026–27 using the button above."
          action={<Button onClick={startAdd}>Add programme</Button>}
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-orange-100">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-orange-100 text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3 font-semibold">Code</th>
                <th className="px-4 py-3 font-semibold">Programme</th>
                <th className="px-4 py-3 font-semibold">Level</th>
                <th className="px-4 py-3 font-semibold">Seats</th>
                <th className="px-4 py-3 font-semibold">Filled</th>
                <th className="px-4 py-3 font-semibold">Annual fees</th>
                <th className="px-4 py-3 font-semibold">Deadline</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {programmes.map((p) => (
                <tr key={p.id} className="border-b border-orange-50 last:border-0 hover:bg-warm">
                  <td className="px-4 py-3 font-semibold text-navy">{p.code}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-navy">{p.name}</p>
                    <p className="text-xs text-gray-500">{p.duration} · {p.eligibility}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{p.level}</td>
                  <td className="px-4 py-3 text-gray-700">{p.seats}</td>
                  <td className="px-4 py-3 text-gray-700">{p.seatsFilled}</td>
                  <td className="px-4 py-3 font-medium text-navy">{formatINR(p.fees)}</td>
                  <td className="px-4 py-3 text-gray-700">{p.deadline}</td>
                  <td className="px-4 py-3">
                    <Badge tone={p.active ? 'green' : 'gray'}>{p.active ? 'Active' : 'Inactive'}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => startEdit(p)}
                      className="inline-flex items-center gap-1 font-semibold text-brand-deep hover:underline"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </motion.div>
  )
}
