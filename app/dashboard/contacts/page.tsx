import { prisma } from '@/lib/prisma'
import Header from '@/components/layout/Header'
import Link from 'next/link'
import { formatNumber, timeAgo } from '@/lib/utils'
import { Plus, Users, ArrowRight, Upload } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function ContactsPage() {
  const groups = await prisma.contactGroup.findMany({
    include: { client: true, _count: { select: { contacts: true } } },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div className="animate-fade-in">
      <Header title="Contacts" subtitle={`${groups.length} contact groups`} />
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div />
          <div className="flex gap-3">
            <Link href="/dashboard/contacts/add" className="btn btn-secondary">
              <Plus size={16} /> Add Contact
            </Link>
            <Link href="/dashboard/contacts/upload" className="btn btn-primary">
              <Upload size={16} /> Bulk Upload CSV
            </Link>
          </div>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Group Name</th>
                <th>Client</th>
                <th>Contacts</th>
                <th>Description</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {groups.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-zinc-500 py-12">
                    No contact groups yet.{' '}
                    <Link href="/dashboard/contacts/add" className="text-emerald-400 hover:underline">
                      Add your first contact →
                    </Link>
                  </td>
                </tr>
              ) : groups.map(group => (
                <tr key={group.id}>
                  <td>
                    <p className="font-medium text-white">{group.name}</p>
                  </td>
                  <td className="text-zinc-300">{group.client.businessName}</td>
                  <td>
                    <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                      <Users size={13} /> {formatNumber(group._count.contacts)}
                    </span>
                  </td>
                  <td className="text-zinc-500 text-sm">{group.description || '—'}</td>
                  <td className="text-zinc-500 text-xs">{timeAgo(group.createdAt)}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <Link href={`/dashboard/contacts/${group.id}`} className="btn btn-ghost" style={{ padding: '6px 10px', fontSize: '12px' }}>
                        View <ArrowRight size={12} />
                      </Link>
                      <Link href={`/dashboard/contacts/${group.id}/upload`} className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: '12px' }}>
                        <Upload size={12} /> CSV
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
