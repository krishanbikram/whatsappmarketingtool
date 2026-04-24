import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { syncTemplateStatus } from '@/lib/whatsapp'

export async function POST(req: NextRequest) {
  try {
    const { templateId } = await req.json()
    if (!templateId) return NextResponse.json({ error: 'templateId required' }, { status: 400 })

    const template = await prisma.template.findUnique({
      where: { id: templateId },
      include: { client: { include: { ownerNumber: true } } },
    })
    if (!template) return NextResponse.json({ error: 'Template not found' }, { status: 404 })

    const apiToken = template.client.apiType === 'OWN'
      ? template.client.ownApiToken!
      : template.client.ownerNumber?.apiToken!
    const wabaId = template.client.apiType === 'OWN'
      ? template.client.ownWabaId!
      : template.client.ownerNumber?.wabaId!

    if (!apiToken || !wabaId) {
      return NextResponse.json({ error: 'API credentials not configured' }, { status: 400 })
    }

    const metaStatus = await syncTemplateStatus(template.name, apiToken, wabaId)
    if (!metaStatus) return NextResponse.json({ error: 'Template not found on Meta' }, { status: 404 })

    const statusMap: Record<string, string> = {
      APPROVED: 'APPROVED',
      REJECTED: 'REJECTED',
      PENDING: 'PENDING',
      PAUSED: 'PAUSED',
      DISABLED: 'DISABLED',
    }

    const updated = await prisma.template.update({
      where: { id: templateId },
      data: {
        status: (statusMap[metaStatus.status] || 'PENDING') as 'PENDING' | 'APPROVED' | 'REJECTED' | 'PAUSED' | 'DISABLED',
        rejectionReason: metaStatus.rejected_reason || null,
        approvedAt: metaStatus.status === 'APPROVED' ? new Date() : undefined,
      },
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Sync failed' }, { status: 500 })
  }
}
