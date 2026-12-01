const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } = import.meta.env

export const authConfigured = Boolean(url && key)
let clientPromise

export function loadSupabase() {
  clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(url, key, {
    auth: { flowType: 'pkce', detectSessionInUrl: false },
  }))
  return clientPromise
}

export async function loadAuth() {
  return (await loadSupabase()).auth
}
