import { prisma } from '@/lib/prisma'
import Header from '@/components/layout/Header'
import Link from 'next/link'
import { formatNumber, statusColors, timeAgo } from '@/lib/utils'
import { Plus, RefreshCw, Megaphone, AlertCircle } from 'lucide-react'
import TemplateSyncButton from '@/components/templates/TemplateSyncButton'

export const dynamic = 'force-dynamic'

const statusIcons: Record<string, string> = {
  APPROVED: '✅',
  PENDING: '⏳',
  REJECTED: '❌',
  PAUSED: '⏸️',
  DISABLED: '🚫',
}

export default async function TemplatesPage() {
  const templates = await prisma.template.findMany({
    include: { client: true },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div className="animate-fade-in">
      <Header title="Templates" subtitle={`${templates.length} message templates`} />
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div />
          <Link href="/dashboard/templates/create" className="btn btn-primary">
            <Plus size={16} /> Create Template
          </Link>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Template</th>
                <th>Client</th>
                <th>Category</th>
                <th>Variables</th>
                <th>Status</th>
                <th>Submitted</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {templates.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center text-zinc-500 py-12">
                    No templates yet.{' '}
                    <Link href="/dashboard/templates/create" className="text-emerald-400 hover:underline">
                      Create your first template →
                    </Link>
                  </td>
                </tr>
              ) : templates.map(t => (
                <tr key={t.id}>
                  <td>
                    <p className="font-medium text-white">{t.displayName}</p>
                    <p className="text-zinc-500 text-xs font-mono">{t.name}</p>
                  </td>
                  <td className="text-zinc-300">{t.client.businessName}</td>
                  <td>
                    <span className="badge" style={{
                      background: t.category === 'MARKETING' ? 'rgba(168,85,247,0.1)' : t.category === 'UTILITY' ? 'rgba(59,130,246,0.1)' : 'rgba(245,158,11,0.1)',
                      color: t.category === 'MARKETING' ? '#c084fc' : t.category === 'UTILITY' ? '#60a5fa' : '#fbbf24',
                    }}>
                      {t.category}
                    </span>
                  </td>
                  <td className="text-zinc-400">{t.variableCount} vars</td>
                  <td>
                    <span className={`badge ${statusColors[t.status] || ''}`}>
                      {statusIcons[t.status]} {t.status}
                    </span>
                    {t.status === 'REJECTED' && t.rejectionReason && (
                      <p className="text-red-400 text-xs mt-1 flex items-center gap-1">
                        <AlertCircle size={10} /> {t.rejectionReason.slice(0, 50)}
                      </p>
                    )}
                  </td>
                  <td className="text-zinc-500 text-xs">{t.submittedAt ? timeAgo(t.submittedAt) : '—'}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      {t.status === 'APPROVED' && (
                        <Link
                          href={`/dashboard/campaigns/create?templateId=${t.id}`}
                          className="btn btn-secondary"
                          style={{ padding: '6px 10px', fontSize: '12px' }}
                        >
                          <Megaphone size={12} /> Use
                        </Link>
                      )}
                      <TemplateSyncButton templateId={t.id} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
