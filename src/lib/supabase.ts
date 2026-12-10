import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Supabase client. Credentials come ONLY from environment variables
 * (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY). No keys are ever
 * hardcoded here, and the service-role key is never used in browser code.
 *
 * When the variables are not set, `supabase` is null and the app runs in
 * "backend not connected" mode: public catalogue pages still render from
 * the local knowledge base (src/data/content.ts), while auth, applications
 * and dashboards show a clear setup notice instead of pretending to work.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isSupabaseConfigured = Boolean(url && anonKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url as string, anonKey as string)
  : null

export class BackendNotConfiguredError extends Error {
  constructor() {
    super(
      'Backend not connected — set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file (see .env.example and README.md).',
    )
    this.name = 'BackendNotConfiguredError'
  }
}

/** Returns the client or throws BackendNotConfiguredError. Use for all DB/Auth calls. */
export function requireSupabase(): SupabaseClient {
  if (!supabase) throw new BackendNotConfiguredError()
  return supabase
}
