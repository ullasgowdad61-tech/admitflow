import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { isSupabaseConfigured, requireSupabase } from '../lib/supabase'
import type { Profile, Role } from '../lib/types'

interface AuthState {
  user: User | null
  profile: Profile | null
  role: Role | null
  loading: boolean
  backendConfigured: boolean
  /** Email/password sign-in. Throws BackendNotConfiguredError when Supabase is not set up. */
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  /** Sends a password-reset email. The link returns the user to /reset-password. */
  resetPassword: (email: string) => Promise<{ error: string | null }>
  /** Student self-registration. Staff accounts are created by an administrator. */
  signUp: (
    email: string,
    password: string,
    fullName: string,
    phone: string,
  ) => Promise<{ error: string | null; needsConfirmation: boolean }>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

async function fetchProfile(userId: string): Promise<Profile | null> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('profiles')
    .select('id, email, full_name, role, phone, created_at')
    .eq('id', userId)
    .single()
  if (error || !data) return null
  return {
    id: data.id as string,
    email: data.email as string,
    fullName: data.full_name as string,
    role: data.role as Role,
    phone: (data.phone as string) ?? '',
    createdAt: data.created_at as string,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [booting, setBooting] = useState(true)
  const [profilePending, setProfilePending] = useState(0)
  // Loading stays true while a profile is being fetched after ANY auth
  // change — not just the first page load. Previously the auth listener set
  // the user without holding loading, so for ~2s after sign-in the role was
  // still null and ProtectedRoute flashed "Access denied — role (unknown)"
  // before the profile arrived.
  const loading = booting || profilePending > 0

  const refreshProfile = useCallback(async () => {
    if (!user) return
    const p = await fetchProfile(user.id)
    setProfile(p)
  }, [user])

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setBooting(false)
      return
    }
    const client = requireSupabase()
    let cancelled = false
    const load = async (u: User | null) => {
      setUser(u)
      if (!u) {
        setProfile(null)
        return
      }
      setProfilePending((n) => n + 1)
      try {
        const p = await fetchProfile(u.id)
        if (!cancelled) setProfile(p)
      } finally {
        if (!cancelled) setProfilePending((n) => n - 1)
      }
    }
    client.auth.getSession().then(async ({ data }) => {
      if (cancelled) return
      await load(data.session?.user ?? null)
      if (!cancelled) setBooting(false)
    })
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      void load(session?.user ?? null)
    })
    return () => {
      cancelled = true
      listener.subscription.unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const client = requireSupabase()
    const { error } = await client.auth.signInWithPassword({ email, password })
    return { error: error ? error.message : null }
  }, [])

  const resetPassword = useCallback(async (email: string) => {
    const client = requireSupabase()
    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: 'https://admitflow-gamma.vercel.app/reset-password',
    })
    if (error) {
      const msg = error.message ?? ''
      // Supabase's free plan allows only 2 emails per hour.
      if (/email rate limit exceeded/i.test(msg)) {
        return {
          error:
            'Too many emails were sent in the last hour. Please try again in a little while — the reset link will go through once the hourly limit clears.',
        }
      }
      return { error: msg }
    }
    return { error: null }
  }, [])

  const signUp = useCallback(
    async (email: string, password: string, fullName: string, phone: string) => {
      const client = requireSupabase()
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName, phone } },
      })
      if (error) {
        const msg = error.message ?? ''
        // Supabase's free plan allows only 2 confirmation emails per hour,
        // so this error also appears when re-registering with an email that
        // already has an account (Supabase tries to send an
        // "already registered" email and hits the cap). Say so plainly
        // instead of showing the raw error.
        if (/email rate limit exceeded/i.test(msg)) {
          return {
            error:
              'Too many confirmation emails were sent in the last hour. If you already have an account, please sign in instead — otherwise try registering again in a little while.',
            needsConfirmation: false,
          }
        }
        if (/already registered/i.test(msg)) {
          return {
            error: 'An account with this email already exists. Please sign in instead.',
            needsConfirmation: false,
          }
        }
        return { error: msg, needsConfirmation: false }
      }
      // Supabase returns the existing user with an empty identities list
      // when the email is already registered (to avoid leaking accounts).
      // Treat that as a duplicate instead of a successful signup.
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        return {
          error: 'An account with this email already exists. Please sign in instead.',
          needsConfirmation: false,
        }
      }
      // The profiles row is created by the database trigger
      // (supabase/0002_auth_profile_trigger.sql) from auth.users metadata.
      // Only upsert from the browser when the signup returned a session
      // (email confirmation off). With confirmation on there is no session
      // yet, so the upsert runs as anon and fails with a raw "permission
      // denied for table profiles" error — the trigger covers that case.
      if (data.user && data.session) {
        const { error: profileError } = await client.from('profiles').upsert({
          id: data.user.id,
          email,
          full_name: fullName,
          role: 'student',
          phone,
        })
        if (profileError) return { error: profileError.message, needsConfirmation: false }
      }
      return { error: null, needsConfirmation: !data.session }
    },
    [],
  )

  const signOut = useCallback(async () => {
    const client = requireSupabase()
    await client.auth.signOut()
    setUser(null)
    setProfile(null)
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      user,
      profile,
      role: profile?.role ?? null,
      loading,
      backendConfigured: isSupabaseConfigured,
      signIn,
      signUp,
      resetPassword,
      signOut,
      refreshProfile,
    }),
    [user, profile, loading, signIn, signUp, resetPassword, signOut, refreshProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
