import { prisma } from '@/lib/prisma'
import Header from '@/components/layout/Header'
import { notFound } from 'next/navigation'
import { formatNumber, statusColors, timeAgo } from '@/lib/utils'
import { CheckCircle2, XCircle, Clock, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

const msgStatusColors: Record<string, string> = {
  QUEUED: 'text-zinc-400',
  SENT: 'text-blue-400',
  DELIVERED: 'text-emerald-400',
  READ: 'text-purple-400',
  FAILED: 'text-red-400',
}

export default async function CampaignDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const campaign = await prisma.campaign.findUnique({
    where: { id },
    include: {
      client: true,
      template: true,
      contactGroup: true,
      messages: { orderBy: { createdAt: 'desc' }, take: 200 },
    },
  })
  if (!campaign) notFound()

  const pct = campaign.totalContacts > 0 ? Math.round((campaign.sent / campaign.totalContacts) * 100) : 0

  return (
    <div className="animate-fade-in">
      <Header title={campaign.name} subtitle={`${campaign.client.businessName} — ${campaign.template.displayName}`} />
      <div className="p-6 space-y-6">
        <Link href="/dashboard/campaigns" className="btn btn-ghost" style={{ gap: '6px' }}>
          <ArrowLeft size={14} /> Back to Campaigns
        </Link>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { label: 'Total', value: formatNumber(campaign.totalContacts), color: '#a1a1aa' },
            { label: 'Sent', value: formatNumber(campaign.sent), color: '#60a5fa' },
            { label: 'Delivered', value: formatNumber(campaign.delivered), color: '#25d366' },
            { label: 'Read', value: formatNumber(campaign.read), color: '#a855f7' },
            { label: 'Failed', value: formatNumber(campaign.failed), color: '#ef4444' },
          ].map(({ label, value, color }) => (
            <div key={label} className="stat-card text-center">
              <p className="text-2xl font-bold" style={{ color }}>{value}</p>
              <p className="text-zinc-500 text-xs mt-1">{label}</p>
            </div>
          ))}
        </div>

        {/* Progress */}
        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-zinc-400">Overall Progress</span>
            <div className="flex items-center gap-2">
              <span className={`badge ${statusColors[campaign.status] || ''}`}>
                {campaign.status === 'RUNNING' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1 animate-pulse inline-block" />}
                {campaign.status}
              </span>
              <span className="text-emerald-400 font-bold">{pct}%</span>
            </div>
          </div>
          <div className="progress-bar" style={{ height: '10px' }}>
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>

        {/* Message Log */}
        <div>
          <h2 className="text-lg font-semibold text-white mb-4">Message Log ({campaign.messages.length})</h2>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Contact</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Sent</th>
                  <th>Delivered</th>
                  <th>Error</th>
                </tr>
              </thead>
              <tbody>
                {campaign.messages.length === 0 ? (
                  <tr><td colSpan={6} className="text-center text-zinc-500 py-8">No messages yet. Campaign may not have started.</td></tr>
                ) : campaign.messages.map(m => (
                  <tr key={m.id}>
                    <td className="text-white font-medium">{m.contactName}</td>
                    <td className="text-zinc-400 font-mono text-xs">+{m.phone}</td>
                    <td>
                      <span className={`text-sm font-medium ${msgStatusColors[m.status] || ''}`}>
                        {m.status === 'DELIVERED' && <CheckCircle2 size={12} className="inline mr-1" />}
                        {m.status === 'FAILED' && <XCircle size={12} className="inline mr-1" />}
                        {m.status}
                      </span>
                    </td>
                    <td className="text-zinc-500 text-xs">{m.sentAt ? timeAgo(m.sentAt) : '—'}</td>
                    <td className="text-zinc-500 text-xs">{m.deliveredAt ? timeAgo(m.deliveredAt) : '—'}</td>
                    <td className="text-red-400 text-xs">{m.errorMessage || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
