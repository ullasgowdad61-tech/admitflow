import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Database } from 'lucide-react'
import { STATUS_LABELS } from '../lib/types'
import type { ApplicationStatus } from '../lib/types'

/* ---------- Buttons / cards / fields ---------- */

export function Button({
  children,
  to,
  onClick,
  type = 'button',
  variant = 'primary',
  className = '',
  disabled = false,
}: {
  children: ReactNode
  to?: string
  onClick?: () => void
  type?: 'button' | 'submit'
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost' | 'dark'
  className?: string
  disabled?: boolean
}) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed'
  const styles: Record<string, string> = {
    primary: 'bg-brand-deep text-white hover:bg-brand shadow-sm',
    secondary: 'bg-brand-light text-brand-deep hover:bg-orange-100',
    outline: 'border border-brand text-brand-deep bg-white hover:bg-brand-light',
    danger: 'bg-error text-white hover:opacity-90',
    ghost: 'text-navy hover:bg-brand-light',
    dark: 'bg-navy text-white hover:bg-sidebar',
  }
  const cls = `${base} ${styles[variant]} ${className}`
  if (to) {
    return (
      <Link to={to} className={cls}>
        {children}
      </Link>
    )
  }
  return (
    <button type={type} onClick={onClick} className={cls} disabled={disabled}>
      {children}
    </button>
  )
}

export function Card({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-orange-100 ${className}`}>
      {children}
    </div>
  )
}

export function Badge({
  children,
  tone = 'orange',
}: {
  children: ReactNode
  tone?: 'orange' | 'green' | 'amber' | 'red' | 'navy' | 'gray'
}) {
  const tones: Record<string, string> = {
    orange: 'bg-brand-light text-brand-deep',
    green: 'bg-green-50 text-success',
    amber: 'bg-amber-50 text-warning',
    red: 'bg-red-50 text-error',
    navy: 'bg-navy text-white',
    gray: 'bg-gray-100 text-gray-600',
  }
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}
    >
      {children}
    </span>
  )
}

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  const tone: Record<ApplicationStatus, 'orange' | 'green' | 'amber' | 'red' | 'navy' | 'gray'> = {
    draft: 'gray',
    submitted: 'orange',
    under_review: 'amber',
    documents_required: 'red',
    resubmitted: 'orange',
    verified: 'green',
    approved: 'green',
    rejected: 'red',
  }
  return <Badge tone={tone[status]}>{STATUS_LABELS[status]}</Badge>
}

export function Field({
  label,
  children,
  hint,
  required = false,
}: {
  label: string
  children: ReactNode
  hint?: string
  required?: boolean
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-navy">
        {label} {required && <span className="text-error">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-gray-500">{hint}</span>}
    </label>
  )
}

export const inputCls =
  'w-full rounded-xl border border-orange-200 bg-white px-3.5 py-2.5 text-sm text-navy placeholder-gray-400 outline-none focus:border-brand focus:ring-2 focus:ring-brand/30'

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string
  subtitle?: string
  actions?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-gray-600">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function StatCard({
  label,
  value,
  sub,
  icon,
  to,
}: {
  label: string
  value: string
  sub?: string
  icon?: ReactNode
  /** When set, the whole card becomes a link to this page. */
  to?: string
}) {
  const body = (
    <div className="flex items-start justify-between gap-2">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
        <p className="mt-1 text-3xl font-extrabold text-navy">{value}</p>
        {sub && <p className="mt-1 text-xs text-gray-500">{sub}</p>}
      </div>
      {icon && (
        <div className="rounded-xl bg-brand-light p-2.5 text-brand-deep">{icon}</div>
      )}
    </div>
  )
  if (!to) return <Card>{body}</Card>
  return (
    <Link
      to={to}
      aria-label={`${label}: ${value}${sub ? ` — ${sub}` : ''}`}
      className="block rounded-2xl transition hover:-translate-y-0.5 hover:shadow-md hover:ring-2 hover:ring-brand/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      <Card>{body}</Card>
    </Link>
  )
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string
  body?: string
  action?: ReactNode
}) {
  return (
    <div className="rounded-2xl bg-white px-6 py-12 text-center shadow-sm ring-1 ring-orange-100">
      <p className="text-lg font-bold text-navy">{title}</p>
      {body && <p className="mx-auto mt-2 max-w-md text-sm text-gray-600">{body}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}

export function Spinner() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-light border-t-brand-deep" />
    </div>
  )
}

/* ---------- Backend-not-connected notice ---------- */

export function BackendNotice({ context = 'this page' }: { context?: string }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-brand bg-brand-light/60 p-6 sm:p-8">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-white p-2 text-brand-deep">
          <Database className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-navy">Backend not connected</h2>
          <p className="mt-1 max-w-2xl text-sm text-gray-700">
            AdmitFlow needs a Supabase backend for {context} — authentication, applications,
            documents and dashboards are stored there. This installation has no
            <code className="mx-1 rounded bg-white px-1.5 py-0.5 text-xs font-semibold text-brand-deep">
              VITE_SUPABASE_URL
            </code>
            or
            <code className="mx-1 rounded bg-white px-1.5 py-0.5 text-xs font-semibold text-brand-deep">
              VITE_SUPABASE_ANON_KEY
            </code>
            set, so nothing here is connected to a live database and no data is being saved.
          </p>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-gray-700">
            <li>Copy <code className="font-semibold">.env.example</code> to <code className="font-semibold">.env</code>.</li>
            <li>Create a Supabase project and run the SQL files in <code className="font-semibold">supabase/</code>.</li>
            <li>Paste the project URL and anon key into <code className="font-semibold">.env</code> and restart the app.</li>
          </ol>
          <p className="mt-3 flex items-start gap-1.5 text-sm text-gray-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            Full setup instructions are in README.md. AdmitFlow never uses a fake login — sign-in
            stays disabled until the backend is connected.
          </p>
        </div>
      </div>
    </div>
  )
}
