import { prisma } from '@/lib/prisma'
import Header from '@/components/layout/Header'
import Link from 'next/link'
import { formatNumber, statusColors, timeAgo } from '@/lib/utils'
import { Plus, Users, CheckCircle2, XCircle, Eye } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function CampaignsPage() {
  const campaigns = await prisma.campaign.findMany({
    orderBy: { createdAt: 'desc' },
    include: { client: true, template: true, contactGroup: true },
  })

  return (
    <div className="animate-fade-in">
      <Header title="Campaigns" subtitle={`${campaigns.length} total campaigns`} />
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div />
          <Link href="/dashboard/campaigns/create" className="btn btn-primary">
            <Plus size={16} /> New Campaign
          </Link>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Campaign</th>
                <th>Client</th>
                <th>Contacts</th>
                <th>Progress</th>
                <th>Delivered</th>
                <th>Failed</th>
                <th>Status</th>
                <th>Created</th>
                <th>View</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center text-zinc-500 py-12">
                    No campaigns yet.{' '}
                    <Link href="/dashboard/campaigns/create" className="text-emerald-400 hover:underline">
                      Create your first campaign →
                    </Link>
                  </td>
                </tr>
              ) : campaigns.map(c => {
                const pct = c.totalContacts > 0 ? Math.round((c.sent / c.totalContacts) * 100) : 0
                return (
                  <tr key={c.id}>
                    <td>
                      <p className="font-medium text-white">{c.name}</p>
                      <p className="text-zinc-500 text-xs">{c.template.displayName}</p>
                    </td>
                    <td className="text-zinc-300">{c.client.businessName}</td>
                    <td>
                      <span className="flex items-center gap-1 text-zinc-300">
                        <Users size={13} className="text-zinc-500" /> {formatNumber(c.totalContacts)}
                      </span>
                    </td>
                    <td style={{ minWidth: '120px' }}>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="text-zinc-500 text-xs mt-1">{c.sent}/{c.totalContacts} sent</p>
                    </td>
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
                        {c.status === 'RUNNING' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1 animate-pulse inline-block" />}
                        {c.status}
                      </span>
                    </td>
                    <td className="text-zinc-500 text-xs">{timeAgo(c.createdAt)}</td>
                    <td>
                      <Link href={`/dashboard/campaigns/${c.id}`} className="btn btn-ghost" style={{ padding: '6px 10px', fontSize: '12px' }}>
                        <Eye size={12} /> View
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
