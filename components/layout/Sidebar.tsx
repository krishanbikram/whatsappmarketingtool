'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Users, Contact, FileText,
  Megaphone, Settings, MessageSquare, ChevronLeft,
  ChevronRight, Inbox,
} from 'lucide-react'
import { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'

export default function Sidebar() {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)

  // Poll unread count every 60 seconds
  useEffect(() => {
    async function fetchCount() {
      try {
        const res = await fetch('/api/inbox/unread-count')
        const data = await res.json()
        setUnreadCount(data.count || 0)
      } catch { /* silent */ }
    }
    fetchCount()
    const interval = setInterval(fetchCount, 60000)
    return () => clearInterval(interval)
  }, [])

  const navItems = [
    { href: '/dashboard',           icon: LayoutDashboard, label: 'Dashboard' },
    { href: '/dashboard/clients',   icon: Users,           label: 'Clients' },
    { href: '/dashboard/contacts',  icon: Contact,         label: 'Contacts' },
    { href: '/dashboard/templates', icon: FileText,        label: 'Templates' },
    { href: '/dashboard/campaigns', icon: Megaphone,       label: 'Campaigns' },
    { href: '/dashboard/inbox',     icon: Inbox,           label: 'Inbox', badge: unreadCount },
    { href: '/dashboard/settings',  icon: Settings,        label: 'Settings' },
  ]

  return (
    <aside
      className="fixed left-0 top-0 h-full z-30 flex flex-col transition-all duration-300"
      style={{
        width: collapsed ? '72px' : '240px',
        background: '#111113',
        borderRight: '1px solid #27272a',
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5" style={{ borderBottom: '1px solid #27272a' }}>
        <div
          className="flex-shrink-0 w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, #25d366, #128c7e)' }}
        >
          <MessageSquare size={18} color="white" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="text-white font-bold text-sm leading-tight">WA Marketing</p>
            <p className="text-zinc-500 text-xs">Admin Panel</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map(({ href, icon: Icon, label, badge }) => {
          const isActive = href === '/dashboard'
            ? pathname === '/dashboard'
            : pathname.startsWith(href)

          return (
            <Link
              key={href}
              href={href}
              className={cn('sidebar-link', isActive && 'active')}
              title={collapsed ? label : undefined}
            >
              <div className="relative flex-shrink-0">
                <Icon size={18} />
                {badge && badge > 0 && (
                  <span
                    className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 rounded-full text-[10px] font-bold flex items-center justify-center px-0.5"
                    style={{ background: '#ef4444', color: '#fff' }}
                  >
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </div>
              {!collapsed && <span>{label}</span>}
              {!collapsed && badge && badge > 0 ? (
                <span
                  className="ml-auto min-w-[20px] h-5 rounded-full text-[10px] font-bold flex items-center justify-center px-1"
                  style={{ background: '#ef4444', color: '#fff' }}
                >
                  {badge > 99 ? '99+' : badge}
                </span>
              ) : null}
            </Link>
          )
        })}
      </nav>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex items-center justify-center p-4 text-zinc-500 hover:text-zinc-300 transition-colors"
        style={{ borderTop: '1px solid #27272a', background: 'none', border: '1px solid #27272a', cursor: 'pointer' }}
      >
        {collapsed ? <ChevronRight size={16} /> : <><ChevronLeft size={16} /><span className="text-xs ml-2">Collapse</span></>}
      </button>
    </aside>
  )
}
