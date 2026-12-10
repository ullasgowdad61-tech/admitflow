import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Download } from 'lucide-react'
import { listAllApplications } from '../../lib/db'
import { requireSupabase, BackendNotConfiguredError } from '../../lib/supabase'
import type { Application } from '../../lib/types'
import { APPLICATION_STATUSES, STATUS_LABELS } from '../../lib/types'
import {
  BackendNotice,
  Button,
  Card,
  PageHeader,
  Spinner,
  StatCard,
} from '../../components/ui'

function barRows(entries: [string, number][], max: number) {
  return entries.map(([label, count]) => (
    <li key={label}>
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="truncate font-medium text-navy">{label}</span>
        <span className="shrink-0 font-bold text-navy">{count}</span>
      </div>
      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-brand-light">
        <div
          className="h-full rounded-full bg-brand"
          style={{ width: `${max === 0 ? 0 : Math.max(4, (count / max) * 100)}%` }}
        />
      </div>
    </li>
  ))
}

function csvCell(v: string): string {
  return `"${v.replace(/"/g, '""')}"`
}

export default function AdminReports() {
  const [apps, setApps] = useState<Application[]>([])
  const [docStats, setDocStats] = useState({ verified: 0, pending: 0, rejected: 0 })
  const [loading, setLoading] = useState(true)
  const [backendMissing, setBackendMissing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      try {
        const rows = await listAllApplications()
        if (cancelled) return
        setApps(rows)
        try {
          const client = requireSupabase()
          const { data } = await client.from('application_documents').select('status')
          const docs = (data ?? []) as { status?: string }[]
          setDocStats({
            verified: docs.filter((d) => d.status === 'verified').length,
            pending: docs.filter((d) => d.status === 'pending').length,
            rejected: docs.filter((d) => d.status === 'rejected').length,
          })
        } catch {
          setDocStats({ verified: 0, pending: 0, rejected: 0 })
        }
      } catch (e) {
        if (e instanceof BackendNotConfiguredError) setBackendMissing(true)
        else setError(e instanceof Error ? e.message : 'Could not load reports.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const byStatus = useMemo(() => {
    return APPLICATION_STATUSES.map(
      (s) => [STATUS_LABELS[s], apps.filter((a) => a.status === s).length] as [string, number],
    ).filter(([, n]) => n > 0)
  }, [apps])

  const byProgramme = useMemo(() => {
    const map = new Map<string, number>()
    for (const a of apps) {
      const key = a.programName || 'Programme not selected'
      map.set(key, (map.get(key) ?? 0) + 1)
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1])
  }, [apps])

  const daily = useMemo(() => {
    const days: [string, number][] = []
    const now = new Date()
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now)
      d.setDate(now.getDate() - i)
      const key = d.toISOString().slice(0, 10)
      const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
      days.push([label, apps.filter((a) => (a.createdAt ?? '').slice(0, 10) === key).length])
    }
    return days
  }, [apps])

  const monthly = useMemo(() => {
    const map = new Map<string, number>()
    for (const a of apps) {
      const key = (a.createdAt ?? '').slice(0, 7)
      if (!key) continue
      map.set(key, (map.get(key) ?? 0) + 1)
    }
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([key, count]) => {
        const [y, m] = key.split('-')
        const label = new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
        return [label, count] as [string, number]
      })
  }, [apps])

  function exportCsv() {
    const header = ['Application Number', 'Student Name', 'Student Email', 'Programme', 'Status', 'Fee Paid', 'Submitted At', 'Created At']
    const lines = apps.map((a) =>
      [
        a.applicationNumber,
        a.studentName,
        a.studentEmail,
        a.programName,
        STATUS_LABELS[a.status],
        a.feePaid ? 'Yes' : 'No',
        a.submittedAt ?? '',
        a.createdAt,
      ]
        .map(csvCell)
        .join(','),
    )
    const csv = [header.map(csvCell).join(','), ...lines].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'admitflow-applications.csv'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  if (backendMissing) return <BackendNotice context="reports and analytics" />
  if (loading) return <Spinner />

  const maxStatus = byStatus.length > 0 ? Math.max(...byStatus.map(([, n]) => n)) : 0
  const maxProgramme = byProgramme.length > 0 ? Math.max(...byProgramme.map(([, n]) => n)) : 0
  const maxDaily = daily.length > 0 ? Math.max(...daily.map(([, n]) => n)) : 0
  const maxMonthly = monthly.length > 0 ? Math.max(...monthly.map(([, n]) => n)) : 0
  const totalDocs = docStats.verified + docStats.pending + docStats.rejected

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <PageHeader
        title="Reports & Analytics"
        subtitle="AdmitFlow · REVA University, Admissions 2026–27 — application trends and document verification."
        actions={
          <Button onClick={exportCsv} disabled={apps.length === 0}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        }
      />

      {error && (
        <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-error">{error}</p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total applications" value={String(apps.length)} sub="All time" />
        <StatCard label="Fee paid" value={String(apps.filter((a) => a.feePaid).length)} sub="Applications with fee paid" />
        <StatCard label="Approved" value={String(apps.filter((a) => a.status === 'approved').length)} sub="Final approvals" />
        <StatCard label="Documents" value={String(totalDocs)} sub={`${docStats.verified} verified · ${docStats.pending} pending`} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-bold text-navy">Applications by status</h2>
          {byStatus.length === 0 ? (
            <p className="mt-3 text-sm text-gray-600">No applications yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">{barRows(byStatus, maxStatus)}</ul>
          )}
        </Card>
        <Card>
          <h2 className="text-lg font-bold text-navy">Applications by programme</h2>
          {byProgramme.length === 0 ? (
            <p className="mt-3 text-sm text-gray-600">No applications yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">{barRows(byProgramme, maxProgramme)}</ul>
          )}
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-bold text-navy">Daily trend — last 14 days</h2>
          <p className="mt-1 text-xs text-gray-500">Applications created per day.</p>
          <ul className="mt-4 space-y-3">{barRows(daily, maxDaily)}</ul>
        </Card>
        <Card>
          <h2 className="text-lg font-bold text-navy">Monthly trend</h2>
          <p className="mt-1 text-xs text-gray-500">Applications created per month.</p>
          {monthly.length === 0 ? (
            <p className="mt-3 text-sm text-gray-600">No applications yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">{barRows(monthly, maxMonthly)}</ul>
          )}
        </Card>
      </div>

      <Card className="mt-6">
        <h2 className="text-lg font-bold text-navy">Document verification</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-green-50 px-4 py-3">
            <p className="text-2xl font-extrabold text-success">{docStats.verified}</p>
            <p className="text-sm font-medium text-navy">Verified documents</p>
          </div>
          <div className="rounded-xl bg-amber-50 px-4 py-3">
            <p className="text-2xl font-extrabold text-warning">{docStats.pending}</p>
            <p className="text-sm font-medium text-navy">Pending verification</p>
          </div>
          <div className="rounded-xl bg-red-50 px-4 py-3">
            <p className="text-2xl font-extrabold text-error">{docStats.rejected}</p>
            <p className="text-sm font-medium text-navy">Rejected documents</p>
          </div>
        </div>
        <p className="mt-3 text-xs text-gray-500">
          Export CSV downloads all {apps.length} application{apps.length === 1 ? '' : 's'} as a
          spreadsheet file (application number, student, programme, status, fee and dates).
        </p>
      </Card>
    </motion.div>
  )
}
