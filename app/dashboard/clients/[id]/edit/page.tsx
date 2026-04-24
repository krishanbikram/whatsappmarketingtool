import { prisma } from '@/lib/prisma'
import Header from '@/components/layout/Header'
import ClientForm from '@/components/clients/ClientForm'
import { notFound } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default async function EditClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const client = await prisma.client.findUnique({ where: { id } })
  if (!client) notFound()

  return (
    <div className="animate-fade-in">
      <Header title="Edit Client" subtitle={client.businessName} />
      <div className="p-6">
        <ClientForm initialData={{
          id: client.id,
          businessName: client.businessName,
          contactPerson: client.contactPerson,
          email: client.email,
          phone: client.phone,
          address: client.address,
          notes: client.notes,
          apiType: client.apiType,
          ownApiToken: client.ownApiToken,
          ownPhoneNumberId: client.ownPhoneNumberId,
          ownWabaId: client.ownWabaId,
          ownerNumberId: client.ownerNumberId,
          monthlyLimit: client.monthlyLimit,
          status: client.status,
        }} />
      </div>
    </div>
  )
}
