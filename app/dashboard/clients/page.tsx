import { prisma } from '@/lib/prisma'
import Header from '@/components/layout/Header'
import Link from 'next/link'
import { formatNumber, statusColors, timeAgo } from '@/lib/utils'
import { Plus, Users, Megaphone, ArrowRight } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function ClientsPage() {
  const clients = await prisma.client.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      ownerNumber: true,
      _count: { select: { contactGroups: true, campaigns: true } },
    },
  })

  return (
    <div className="animate-fade-in">
      <Header title="Clients" subtitle={`${clients.length} registered clients`} />
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div />
          <Link href="/dashboard/clients/add" className="btn btn-primary">
            <Plus size={16} /> Add Client
          </Link>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Business</th>
                <th>Contact</th>
                <th>API Type</th>
                <th>Groups</th>
                <th>Campaigns</th>
                <th>Status</th>
                <th>Added</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {clients.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center text-zinc-500 py-12">
                    No clients yet.{' '}
                    <Link href="/dashboard/clients/add" className="text-emerald-400 hover:underline">
                      Add your first client →
                    </Link>
                  </td>
                </tr>
              ) : clients.map(client => (
                <tr key={client.id}>
                  <td>
                    <p className="font-medium text-white">{client.businessName}</p>
                    <p className="text-zinc-500 text-xs">{client.email}</p>
                  </td>
                  <td>
                    <p className="text-zinc-300">{client.contactPerson}</p>
                    <p className="text-zinc-500 text-xs">{client.phone}</p>
                  </td>
                  <td>
                    {client.apiType === 'OWNER' ? (
                      <span className="badge" style={{ background: 'rgba(59,130,246,0.1)', color: '#60a5fa' }}>
                        🏢 {client.ownerNumber?.label || 'Owner'}
                      </span>
                    ) : (
                      <span className="badge" style={{ background: 'rgba(168,85,247,0.1)', color: '#c084fc' }}>
                        📱 Own API
                      </span>
                    )}
                  </td>
                  <td>
                    <span className="flex items-center gap-1 text-zinc-300">
                      <Users size={13} className="text-zinc-500" /> {client._count.contactGroups}
                    </span>
                  </td>
                  <td>
                    <span className="flex items-center gap-1 text-zinc-300">
                      <Megaphone size={13} className="text-zinc-500" /> {client._count.campaigns}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${statusColors[client.status] || ''}`}>
                      {client.status}
                    </span>
                  </td>
                  <td className="text-zinc-500 text-xs">{timeAgo(client.createdAt)}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <Link href={`/dashboard/clients/${client.id}`} className="btn btn-ghost" style={{ padding: '6px 10px', fontSize: '12px' }}>
                        View <ArrowRight size={12} />
                      </Link>
                      <Link href={`/dashboard/clients/${client.id}/edit`} className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: '12px' }}>
                        Edit
                      </Link>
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
