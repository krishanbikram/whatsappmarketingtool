'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { MessageSquare, Mail, Lock, Eye, EyeOff, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      toast.error(error.message)
      setLoading(false)
      return
    }

    toast.success('Welcome back!')
    window.location.href = '/dashboard'
  }

  return (
    <div className="w-full max-w-md px-4 animate-fade-in">
      {/* Logo */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 pulse-green"
          style={{ background: 'linear-gradient(135deg, #25d366, #128c7e)' }}>
          <MessageSquare size={32} color="white" />
        </div>
        <h1 className="text-3xl font-bold text-white">WA Marketing</h1>
        <p className="text-zinc-400 text-sm mt-2">WhatsApp Bulk Marketing Platform</p>
      </div>

      {/* Card */}
      <div className="card" style={{ borderColor: '#3f3f46' }}>
        <h2 className="text-xl font-semibold text-white mb-6">Sign in to your account</h2>

        <form onSubmit={handleLogin} className="space-y-5">
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div className="relative">
              <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                id="email"
                type="email"
                placeholder="admin@yourcompany.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                style={{ paddingLeft: '36px' }}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div className="relative">
              <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                style={{ paddingLeft: '36px', paddingRight: '40px' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            id="login-btn"
            type="submit"
            disabled={loading}
            className="btn btn-primary w-full mt-2"
            style={{ width: '100%', padding: '12px' }}
          >
            {loading ? (
              <><Loader2 size={16} className="animate-spin" /> Signing in...</>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <div className="divider" style={{ margin: '24px 0' }} />

        <p className="text-center text-zinc-500 text-xs">
          Contact your administrator to get access.
        </p>
      </div>

      {/* Setup link */}
      <p className="text-center text-zinc-600 text-xs mt-6">
        First time?{' '}
        <a href="/setup" className="text-emerald-500 hover:text-emerald-400 transition-colors">
          Run setup
        </a>
      </p>
    </div>
  )
}
