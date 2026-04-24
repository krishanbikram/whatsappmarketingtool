'use client'

import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { LogOut, Bell, User } from 'lucide-react'
import { toast } from 'sonner'

interface HeaderProps {
  title: string
  subtitle?: string
}

export default function Header({ title, subtitle }: HeaderProps) {
  const router = useRouter()

  async function handleLogout() {
    await supabase.auth.signOut()
    toast.success('Logged out successfully')
    router.push('/login')
    router.refresh()
  }

  return (
    <header
      className="flex items-center justify-between px-6 py-4"
      style={{ borderBottom: '1px solid #27272a', background: '#0d0d0f' }}
    >
      <div>
        <h1 className="text-lg font-semibold text-white">{title}</h1>
        {subtitle && <p className="text-zinc-500 text-xs mt-0.5">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-3">
        {/* Notification bell */}
        <button
          className="btn btn-ghost p-2 rounded-lg"
          style={{ padding: '8px' }}
          title="Notifications"
        >
          <Bell size={18} />
        </button>

        {/* User avatar */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-zinc-800 transition-colors"
          style={{ border: '1px solid #3f3f46' }}>
          <div className="w-7 h-7 rounded-full flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #25d366, #128c7e)' }}>
            <User size={14} color="white" />
          </div>
          <span className="text-sm text-zinc-300">Admin</span>
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="btn btn-ghost p-2 rounded-lg"
          style={{ padding: '8px' }}
          title="Logout"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  )
}
