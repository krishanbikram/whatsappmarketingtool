import { createSupabaseServerClient } from '@/lib/supabase-server'
import Header from '@/components/layout/Header'
import {
  Users, Megaphone, MessageSquare, TrendingUp, ArrowRight,
  CheckCircle2, XCircle, Clock, Phone, Inbox,
} from 'lucide-react'
import { formatNumber, statusColors, timeAgo } from '@/lib/utils'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

function formatPhone(phone: string) {
  const raw = phone.replace(/\D/g, '')
  if (raw.startsWith('977') && raw.length >= 12) {
    const local = raw.slice(3)
    return `+977 ${local.slice(0, 3)}-${local.slice(3, 6)}-${local.slice(6)}`
  }
  return `+${raw}`
}

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  let clients = 0
  let campaigns: Array<{
    id: string; name: string; status: string; sent: number; delivered: number; failed: number; createdAt: Date;
    client: { businessName: string }; template: { displayName: string }
  }> = []
  let totalSent = 0
  let deliveryRate = '0.0'
  let activeCampaigns = 0
  let dbError = false
  let recentReplies: Array<{
    id: string; fromPhone: string; fromName: string | null;
    messageText: string; receivedAt: Date;
  }> = []

  try {
    const [clientCount, recentCampaigns, messageAgg, replies] = await Promise.all([
      prisma.client.count({ where: { status: 'ACTIVE' } }),
      prisma.campaign.findMany({
        orderBy: { createdAt: 'desc' },
        take: 8,
        include: { client: true, template: true },
      }),
      prisma.campaign.aggregate({
        _sum: { sent: true, delivered: true, failed: true },
      }),
      prisma.inboxMessage.findMany({
        orderBy: { receivedAt: 'desc' },
        take: 5,
        select: { id: true, fromPhone: true, fromName: true, messageText: true, receivedAt: true },
      }),
    ])

    clients = clientCount
    campaigns = recentCampaigns
    recentReplies = replies
    totalSent = messageAgg._sum.sent ?? 0
    const totalDelivered = messageAgg._sum.delivered ?? 0
    deliveryRate = totalSent > 0 ? ((totalDelivered / totalSent) * 100).toFixed(1) : '0.0'
    activeCampaigns = campaigns.filter(c => c.status === 'RUNNING').length
  } catch (e) {
    console.error('Dashboard DB error:', e)
    dbError = true
  }

  const stats = [
    { label: 'Active Clients',    value: formatNumber(clients),         icon: Users,          color: '#25d366', bg: 'rgba(37,211,102,0.1)' },
    { label: 'Active Campaigns',  value: formatNumber(activeCampaigns), icon: Megaphone,      color: '#3b82f6', bg: 'rgba(59,130,246,0.1)' },
    { label: 'Messages Sent',     value: formatNumber(totalSent),       icon: MessageSquare,  color: '#a855f7', bg: 'rgba(168,85,247,0.1)' },
    { label: 'Avg Delivery Rate', value: `${deliveryRate}%`,            icon: TrendingUp,     color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
  ]

  return (
    <div className="animate-fade-in">
      <Header title="Dashboard" subtitle="Welcome back! Here's what's happening." />

      <div className="p-6 space-y-8">
        {dbError && (
          <div className="p-4 rounded-xl text-sm" style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', color: '#fbbf24' }}>
            ⚠️ Database connecting... refresh in a moment if stats don't appear.
          </div>
        )}

        {/* Stat Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {stats.map(({ label, value, icon: Icon, color, bg }) => (
            <div key={label} className="stat-card">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: bg }}>
                  <Icon size={20} style={{ color }} />
                </div>
              </div>
              <p className="text-3xl font-bold text-white">{value}</p>
              <p className="text-zinc-500 text-sm mt-1">{label}</p>
            </div>
          ))}
        </div>

        {/* Recent Replies */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Inbox size={18} style={{ color: '#3b82f6' }} />
              Recent Replies
            </h2>
            <Link href="/dashboard/inbox"
              className="flex items-center gap-1 text-emerald-400 text-sm hover:text-emerald-300 transition-colors">
              View all <ArrowRight size={14} />
            </Link>
          </div>

          {recentReplies.length === 0 ? (
            <div className="rounded-2xl p-6 text-center text-zinc-500 text-sm"
              style={{ background: '#18181b', border: '1px solid #27272a' }}>
              No replies received yet. When contacts reply to your campaigns, they will appear here.
            </div>
          ) : (
            <div className="space-y-2">
              {recentReplies.map(r => (
                <div key={r.id}
                  className="flex items-center gap-4 rounded-xl p-4"
                  style={{ background: '#18181b', border: '1px solid #27272a' }}>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium text-sm truncate">
                      {r.fromName || formatPhone(r.fromPhone)}
                    </p>
                    {r.fromName && (
                      <p className="text-zinc-500 text-xs">{formatPhone(r.fromPhone)}</p>
                    )}
                    <p className="text-zinc-400 text-sm mt-1 truncate max-w-sm">{r.messageText}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-zinc-600 text-xs">{timeAgo(r.receivedAt)}</span>
                    <a href={`tel:+${r.fromPhone}`}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium"
                      style={{ background: 'rgba(37,211,102,0.15)', color: '#25d366' }}>
                      <Phone size={11} /> Call
                    </a>
                    <a href={`https://wa.me/${r.fromPhone}`} target="_blank" rel="noreferrer"
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium"
                      style={{ background: 'rgba(37,211,102,0.1)', color: '#4ade80' }}>
                      <MessageSquare size={11} /> WA
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Campaigns */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Recent Campaigns</h2>
            <Link href="/dashboard/campaigns"
              className="flex items-center gap-1 text-emerald-400 text-sm hover:text-emerald-300 transition-colors">
              View all <ArrowRight size={14} />
            </Link>
          </div>

          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Campaign</th>
                  <th>Client</th>
                  <th>Sent</th>
                  <th>Delivered</th>
                  <th>Failed</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center text-zinc-500 py-12">
                      No campaigns yet.{' '}
                      <Link href="/dashboard/campaigns/create" className="text-emerald-400 hover:underline">
                        Create your first campaign →
                      </Link>
                    </td>
                  </tr>
                ) : campaigns.map(c => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/dashboard/campaigns/${c.id}`}
                        className="text-white font-medium hover:text-emerald-400 transition-colors">
                        {c.name}
                      </Link>
                      <p className="text-zinc-500 text-xs">{c.template.displayName}</p>
                    </td>
                    <td className="text-zinc-300">{c.client.businessName}</td>
                    <td className="text-zinc-300">{formatNumber(c.sent)}</td>
                    <td>
                      <span className="flex items-center gap-1 text-emerald-400">
                        <CheckCircle2 size={13} /> {formatNumber(c.delivered)}
                      </span>
                    </td>
                    <td>
                      {c.failed > 0
                        ? <span className="flex items-center gap-1 text-red-400"><XCircle size={13} /> {c.failed}</span>
                        : <span className="text-zinc-600">—</span>
                      }
                    </td>
                    <td>
                      <span className={`badge ${statusColors[c.status] || ''}`}>
                        {c.status === 'RUNNING' && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1 animate-pulse inline-block" />
                        )}
                        {c.status}
                      </span>
                    </td>
                    <td className="text-zinc-500 text-xs">
                      <span className="flex items-center gap-1">
                        <Clock size={12} />{timeAgo(c.createdAt)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-lg font-semibold text-white mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Add Client',    href: '/dashboard/clients/add',       color: '#25d366' },
              { label: 'Add Contacts',  href: '/dashboard/contacts/add',      color: '#3b82f6' },
              { label: 'New Template',  href: '/dashboard/templates/create',  color: '#a855f7' },
              { label: 'New Campaign',  href: '/dashboard/campaigns/create',  color: '#f59e0b' },
            ].map(({ label, href, color }) => (
              <Link key={href} href={href}
                className="card flex items-center justify-center gap-2 py-4 text-sm font-medium transition-all hover:scale-[1.02]"
                style={{ color, borderColor: `${color}30`, textDecoration: 'none' }}>
                {label} <ArrowRight size={14} />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
