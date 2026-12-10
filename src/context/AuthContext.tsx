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
  const [loading, setLoading] = useState(true)

  const refreshProfile = useCallback(async () => {
    if (!user) return
    const p = await fetchProfile(user.id)
    setProfile(p)
  }, [user])

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }
    const client = requireSupabase()
    let cancelled = false
    client.auth.getSession().then(async ({ data }) => {
      if (cancelled) return
      const u = data.session?.user ?? null
      setUser(u)
      if (u) setProfile(await fetchProfile(u.id))
      setLoading(false)
    })
    const { data: listener } = client.auth.onAuthStateChange(async (_event, session) => {
      const u = session?.user ?? null
      setUser(u)
      if (u) setProfile(await fetchProfile(u.id))
      else setProfile(null)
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
    return { error: error ? error.message : null }
  }, [])

  const signUp = useCallback(
    async (email: string, password: string, fullName: string, phone: string) => {
      const client = requireSupabase()
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName, phone } },
      })
      if (error) return { error: error.message, needsConfirmation: false }
      // The profiles row is created by the database trigger
      // (supabase/0002_auth_profile_trigger.sql) from auth.users metadata.
      // If the trigger is not installed, fall back to an explicit insert.
      if (data.user) {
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
