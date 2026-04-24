// ✅ Browser client — uses @supabase/ssr's createBrowserClient
// This stores the session in COOKIES (not localStorage) so the server proxy can read it
import { createBrowserClient } from '@supabase/ssr'

export const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)
