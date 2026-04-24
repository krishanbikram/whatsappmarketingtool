import { prisma } from '@/lib/prisma'
import Header from '@/components/layout/Header'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { formatNumber, timeAgo } from '@/lib/utils'
import { UserPlus, Upload, ArrowLeft } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function GroupDetailPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params

  const group = await prisma.contactGroup.findUnique({
    where: { id: groupId },
    include: {
      client: true,
      contacts: { orderBy: { createdAt: 'desc' } },
    },
  })

  if (!group) notFound()

  return (
    <div className="animate-fade-in">
      <Header title={group.name} subtitle={`${group.client.businessName} — ${formatNumber(group.contacts.length)} contacts`} />
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/dashboard/contacts" className="btn btn-ghost" style={{ gap: '6px' }}>
            <ArrowLeft size={14} /> Back to Groups
          </Link>
          <div className="flex gap-3">
            <Link href={`/dashboard/contacts/${groupId}/add`} className="btn btn-secondary">
              <UserPlus size={16} /> Add Contact
            </Link>
            <Link href={`/dashboard/contacts/${groupId}/upload`} className="btn btn-primary">
              <Upload size={16} /> Upload CSV
            </Link>
          </div>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Var1</th>
                <th>Var2</th>
                <th>Var3</th>
                <th>Added Via</th>
                <th>Opt-Out</th>
                <th>Added</th>
              </tr>
            </thead>
            <tbody>
              {group.contacts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center text-zinc-500 py-12">
                    No contacts yet.{' '}
                    <Link href={`/dashboard/contacts/${groupId}/add`} className="text-emerald-400 hover:underline">
                      Add a contact →
                    </Link>
                    {' or '}
                    <Link href={`/dashboard/contacts/${groupId}/upload`} className="text-emerald-400 hover:underline">
                      upload CSV →
                    </Link>
                  </td>
                </tr>
              ) : group.contacts.map(c => (
                <tr key={c.id} style={{ opacity: c.isOptOut ? 0.5 : 1 }}>
                  <td className="text-white font-medium">{c.name}</td>
                  <td className="text-zinc-300 font-mono text-xs">+{c.phone}</td>
                  <td className="text-zinc-400 text-sm">{c.email || '—'}</td>
                  <td className="text-zinc-400 text-sm">{c.var1 || '—'}</td>
                  <td className="text-zinc-400 text-sm">{c.var2 || '—'}</td>
                  <td className="text-zinc-400 text-sm">{c.var3 || '—'}</td>
                  <td>
                    <span className="badge" style={{
                      background: c.addedVia === 'CSV' ? 'rgba(59,130,246,0.1)' : 'rgba(37,211,102,0.1)',
                      color: c.addedVia === 'CSV' ? '#60a5fa' : '#25d366',
                    }}>
                      {c.addedVia}
                    </span>
                  </td>
                  <td>
                    {c.isOptOut
                      ? <span className="text-red-400 text-xs">Opted Out</span>
                      : <span className="text-zinc-600 text-xs">Active</span>
                    }
                  </td>
                  <td className="text-zinc-500 text-xs">{timeAgo(c.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
