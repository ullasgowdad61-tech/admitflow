import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ShieldCheck } from 'lucide-react'
import { listProfiles, updateProfileRole } from '../../lib/db'
import { BackendNotConfiguredError } from '../../lib/supabase'
import type { Profile, Role } from '../../lib/types'
import {
  BackendNotice,
  Badge,
  Card,
  EmptyState,
  PageHeader,
  Spinner,
} from '../../components/ui'

function fmtDate(s: string): string {
  if (!s) return '—'
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function AdminStaff() {
  const [staff, setStaff] = useState<Profile[]>([])
  const [busyId, setBusyId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [backendMissing, setBackendMissing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      const all = await listProfiles()
      setStaff(all.filter((p) => p.role === 'officer' || p.role === 'admin'))
    } catch (e) {
      if (e instanceof BackendNotConfiguredError) setBackendMissing(true)
      else setError(e instanceof Error ? e.message : 'Could not load staff accounts.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function handleRoleChange(p: Profile, role: Role) {
    if (role === p.role) return
    setBusyId(p.id)
    setError('')
    setNotice('')
    try {
      await updateProfileRole(p.id, role)
      setNotice(`${p.fullName || p.email} is now ${role === 'admin' ? 'an administrator' : 'an admission officer'}.`)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not change the role.')
    } finally {
      setBusyId(null)
    }
  }

  if (backendMissing) return <BackendNotice context="staff management" />
  if (loading) return <Spinner />

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <PageHeader
        title="Staff"
        subtitle="Admission officers and administrators who review applications and manage admissions."
      />

      {error && (
        <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-error">{error}</p>
      )}
      {notice && (
        <p className="mb-4 rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-success">{notice}</p>
      )}

      <Card className="mb-5">
        <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
          <ShieldCheck className="h-5 w-5 text-brand-deep" /> How staff accounts are created
        </h2>
        <p className="mt-2 text-sm text-gray-600">
          Staff accounts are created in Supabase Auth — an administrator creates the account
          (sign-up) and then sets its role here. This page only changes the role of an existing
          account; it does not create Auth users from the browser, because creating a login
          account from a web page would bypass the university’s account controls.
        </p>
        <p className="mt-2 text-sm text-gray-600">
          Demo staff accounts (officer and administrator) are documented in README.md, with the
          exact sign-in steps. If a staff member cannot sign in, check that their account exists
          in Supabase Auth and that their profile row has the right role below.
        </p>
      </Card>

      {staff.length === 0 ? (
        <EmptyState
          title="No staff accounts yet"
          body="Create staff accounts in Supabase Auth first — they will appear here once their profile row exists."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-orange-100">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-orange-100 text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Phone</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Change role</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((p) => (
                <tr key={p.id} className="border-b border-orange-50 last:border-0 hover:bg-warm">
                  <td className="px-4 py-3 font-semibold text-navy">{p.fullName || '—'}</td>
                  <td className="px-4 py-3 text-gray-700">{p.email}</td>
                  <td className="px-4 py-3 text-gray-700">{p.phone || '—'}</td>
                  <td className="px-4 py-3 text-gray-700">{fmtDate(p.createdAt)}</td>
                  <td className="px-4 py-3">
                    <Badge tone={p.role === 'admin' ? 'navy' : 'orange'}>
                      {p.role === 'admin' ? 'Administrator' : 'Admission Officer'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      className="rounded-xl border border-orange-200 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-brand focus:ring-2 focus:ring-brand/30 disabled:opacity-50"
                      value={p.role}
                      disabled={busyId === p.id}
                      onChange={(e) => void handleRoleChange(p, e.target.value as Role)}
                      aria-label={`Change role for ${p.fullName || p.email}`}
                    >
                      <option value="officer">Admission Officer</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="px-4 py-3 text-xs text-gray-500">
            Changing a role takes effect on the next sign-in. Administrators can manage
            programmes, staff, applications and settings; officers review applications and
            verify documents.
          </p>
        </div>
      )}
    </motion.div>
  )
}
