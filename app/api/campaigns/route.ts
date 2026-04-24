import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const campaigns = await prisma.campaign.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        client: true,
        template: true,
        contactGroup: true,
      },
    })
    return NextResponse.json(campaigns)
  } catch {
    return NextResponse.json({ error: 'Failed to fetch campaigns' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    const group = await prisma.contactGroup.findUnique({
      where: { id: body.groupId },
      include: { _count: { select: { contacts: { where: { isOptOut: false } } } } },
    })

    const campaign = await prisma.campaign.create({
      data: {
        name: body.name,
        clientId: body.clientId,
        templateId: body.templateId,
        groupId: body.groupId,
        variableMapping: body.variableMapping,
        status: body.scheduledAt ? 'QUEUED' : 'DRAFT',
        scheduledAt: body.scheduledAt || null,
        totalContacts: group?._count.contacts || 0,
      },
    })

    return NextResponse.json(campaign, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to create campaign' }, { status: 500 })
  }
}
