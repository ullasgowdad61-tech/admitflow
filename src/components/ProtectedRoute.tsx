import type { ReactNode } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { BackendNotice, Button, Card, Spinner } from './ui'
import type { Role } from '../lib/types'

/**
 * Role guard. Rules, in order:
 * 1. No Supabase configured → show the "backend not connected" notice.
 *    There is deliberately NO demo/fake login — sign-in stays impossible.
 * 2. Not signed in → redirect to the right login page.
 * 3. Signed in with the wrong role → access-denied card (no silent redirect).
 */
export default function ProtectedRoute({
  roles,
  children,
}: {
  roles: Role[]
  children: ReactNode
}) {
  const { user, role, loading, backendConfigured, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  if (!backendConfigured) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <BackendNotice context="role-protected pages" />
      </div>
    )
  }
  if (loading) return <Spinner />
  if (!user) {
    const loginPath = roles.some((r) => r === 'officer' || r === 'admin') ? '/staff-login' : '/login'
    return <Navigate to={loginPath} state={{ from: location.pathname }} replace />
  }
  if (!role || !roles.includes(role)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Card>
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-red-50 p-2 text-error">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-navy">Access denied</h1>
              <p className="mt-1 text-sm text-gray-600">
                Your account role ({role ?? 'unknown'}) does not have permission to open this
                page. If you believe this is a mistake, contact the admission office — access is
                enforced by the database, not just by this page.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  onClick={() => {
                    void navigate('/')
                  }}
                >
                  Go to home
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    void signOut().then(() => navigate('/login'))
                  }}
                >
                  Sign out
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    )
  }
  return <>{children}</>
}
