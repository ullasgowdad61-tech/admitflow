import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Bell, Check } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { listNotifications, markNotificationRead } from '../../lib/db'
import { BackendNotConfiguredError } from '../../lib/supabase'
import type { NotificationItem } from '../../lib/types'
import { BackendNotice, EmptyState, PageHeader, Spinner } from '../../components/ui'

function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}

export default function NotificationsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [items, setItems] = useState<NotificationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [backendError, setBackendError] = useState(false)

  useEffect(() => {
    let cancelled = false
    if (!user) {
      setLoading(false)
      return
    }
    listNotifications(user.id)
      .then((list) => {
        if (!cancelled) setItems(list)
      })
      .catch((e: unknown) => {
        if (!cancelled && e instanceof BackendNotConfiguredError) setBackendError(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [user])

  const openNotification = async (item: NotificationItem) => {
    if (!item.read) {
      try {
        await markNotificationRead(item.id)
      } catch {
        /* marking read is best-effort — the notification still opens */
      }
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)))
    }
    if (item.link && item.link.startsWith('/')) navigate(item.link)
  }

  const unreadCount = items.filter((n) => !n.read).length

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle={
          unreadCount > 0
            ? `You have ${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}. Tap one to mark it read and open the related page.`
            : 'Application updates from the admission office appear here.'
        }
      />

      {backendError ? (
        <BackendNotice context="your notifications" />
      ) : loading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          body="When the admission office updates your application — a status change, a document verification or a correction request — you will see it here."
        />
      ) : (
        <motion.ul
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="space-y-3"
        >
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => void openNotification(item)}
                className={`flex w-full items-start gap-3 rounded-2xl p-4 text-left shadow-sm ring-1 transition hover:bg-brand-light ${
                  item.read ? 'bg-white ring-orange-100' : 'bg-brand-light/70 ring-brand'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                    item.read ? 'bg-gray-100 text-gray-500' : 'bg-brand-deep text-white'
                  }`}
                >
                  <Bell className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-navy">{item.title}</span>
                    {!item.read && (
                      <span className="rounded-full bg-brand-deep px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                        New
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-sm text-gray-600">{item.body}</span>
                  <span className="mt-1 block text-xs text-gray-400">
                    {fmtDateTime(item.createdAt)}
                    {item.read && (
                      <span className="ml-2 inline-flex items-center gap-0.5 font-medium text-gray-400">
                        <Check className="h-3 w-3" /> Read
                      </span>
                    )}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </motion.ul>
      )}
    </div>
  )
}
