import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Search } from 'lucide-react'
import { listAuditLogs } from '../../lib/db'
import { BackendNotConfiguredError } from '../../lib/supabase'
import type { AuditLog } from '../../lib/types'
import {
  BackendNotice,
  EmptyState,
  Field,
  PageHeader,
  Spinner,
  inputCls,
} from '../../components/ui'

function fmtDateTime(s: string): string {
  if (!s) return '—'
  const d = new Date(s)
  return Number.isNaN(d.getTime())
    ? s
    : d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [backendMissing, setBackendMissing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      try {
        const rows = await listAuditLogs(100)
        if (!cancelled) setLogs(rows)
      } catch (e) {
        if (e instanceof BackendNotConfiguredError) setBackendMissing(true)
        else setError(e instanceof Error ? e.message : 'Could not load audit logs.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return logs
    return logs.filter((l) =>
      [l.actorName, l.action, l.entity, l.entityId, l.details].some((v) =>
        v.toLowerCase().includes(needle),
      ),
    )
  }, [logs, query])

  if (backendMissing) return <BackendNotice context="the audit log" />
  if (loading) return <Spinner />

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <PageHeader
        title="Audit Logs"
        subtitle="Every recorded staff and system action — status changes, document decisions, officer assignments. Latest 100 entries."
      />

      <div className="mb-5 max-w-md">
        <Field label="Filter">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              className={`${inputCls} pl-9`}
              placeholder="Actor, action, entity or details"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </Field>
      </div>

      {error && (
        <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-error">{error}</p>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          title="No audit entries found"
          body={logs.length === 0 ? 'No actions have been recorded yet.' : 'Try a different filter.'}
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-orange-100">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-b border-orange-100 text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Actor</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Entity</th>
                <th className="px-4 py-3 font-semibold">Entity ID</th>
                <th className="px-4 py-3 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((l) => (
                <tr key={l.id} className="border-b border-orange-50 align-top last:border-0 hover:bg-warm">
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700">{fmtDateTime(l.createdAt)}</td>
                  <td className="px-4 py-3 font-medium text-navy">{l.actorName || '—'}</td>
                  <td className="px-4 py-3">
                    <code className="rounded bg-brand-light px-1.5 py-0.5 text-xs font-semibold text-brand-deep">{l.action}</code>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{l.entity}</td>
                  <td className="max-w-[140px] truncate px-4 py-3 font-mono text-xs text-gray-600" title={l.entityId}>
                    {l.entityId}
                  </td>
                  <td className="max-w-[320px] break-words px-4 py-3 font-mono text-xs text-gray-600">{l.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="px-4 py-3 text-xs text-gray-500">
            Showing {filtered.length} of {logs.length} entries.
          </p>
        </div>
      )}
    </motion.div>
  )
}
