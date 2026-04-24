'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { MessageSquare, Loader2, CheckCircle2 } from 'lucide-react'

export default function SetupPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '' })

  async function handleSetup(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    try {
      const { data, error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: { data: { name: form.name } },
      })

      if (error) { toast.error(error.message); return }
      if (!data.user) { toast.error('Failed to create user'); return }

      // Create profile
      await fetch('/api/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: data.user.id, name: form.name, email: form.email }),
      })

      setDone(true)
      toast.success('Super Admin account created!')
      setTimeout(() => router.push('/login'), 2000)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(37,211,102,0.08) 0%, #09090b 60%)' }}>
      <div className="w-full max-w-md px-4 animate-fade-in">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4"
            style={{ background: 'linear-gradient(135deg, #25d366, #128c7e)' }}>
            <MessageSquare size={32} color="white" />
          </div>
          <h1 className="text-2xl font-bold text-white">First Time Setup</h1>
          <p className="text-zinc-400 text-sm mt-2">Create your Super Admin account</p>
        </div>

        {done ? (
          <div className="card text-center space-y-4">
            <CheckCircle2 size={48} className="mx-auto text-emerald-400" />
            <p className="text-white font-semibold">Account created successfully!</p>
            <p className="text-zinc-500 text-sm">Redirecting to login...</p>
          </div>
        ) : (
          <form onSubmit={handleSetup} className="card space-y-4">
            <div className="form-group">
              <label className="form-label">Your Name</label>
              <input placeholder="Admin Name" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input type="email" placeholder="admin@company.com" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input type="password" placeholder="Min. 8 characters" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required minLength={8} />
            </div>
            <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', padding: '12px' }}>
              {loading ? <><Loader2 size={16} className="animate-spin" /> Creating account...</> : 'Create Super Admin Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
