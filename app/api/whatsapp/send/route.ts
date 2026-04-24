import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getApiConfig, sendBulkMessages } from '@/lib/whatsapp'

export async function POST(req: NextRequest) {
  const { campaignId } = await req.json()

  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: {
      template: true,
      contactGroup: { include: { contacts: { where: { isOptOut: false } } } },
      client: { include: { ownerNumber: true } },
    },
  })

  if (!campaign) return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })

  const apiConfig = getApiConfig(campaign.client)
  const contacts = campaign.contactGroup.contacts
  const mapping = campaign.variableMapping as Record<string, string>

  await prisma.campaign.update({
    where: { id: campaignId },
    data: { status: 'RUNNING', startedAt: new Date(), totalContacts: contacts.length },
  })

  // Fire-and-forget
  sendBulkMessages(campaign, contacts, mapping, apiConfig).catch(console.error)

  return NextResponse.json({ success: true, totalContacts: contacts.length })
}
