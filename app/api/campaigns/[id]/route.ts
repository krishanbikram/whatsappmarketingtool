import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const campaign = await prisma.campaign.findUnique({
      where: { id },
      include: {
        client: { include: { ownerNumber: true } },
        template: true,
        contactGroup: true,
        messages: { orderBy: { createdAt: 'desc' }, take: 100 },
      },
    })
    if (!campaign) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json(campaign)
  } catch {
    return NextResponse.json({ error: 'Failed to fetch campaign' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const body = await req.json()
    const updated = await prisma.campaign.update({
      where: { id },
      data: { status: body.status },
    })
    return NextResponse.json(updated)
  } catch {
    return NextResponse.json({ error: 'Failed to update campaign' }, { status: 500 })
  }
}
