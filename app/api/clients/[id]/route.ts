import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const client = await prisma.client.findUnique({
      where: { id },
      include: {
        ownerNumber: true,
        contactGroups: { include: { _count: { select: { contacts: true } } } },
        campaigns: { orderBy: { createdAt: 'desc' }, take: 5 },
        _count: { select: { campaigns: true, contactGroups: true } },
      },
    })
    if (!client) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json(client)
  } catch {
    return NextResponse.json({ error: 'Failed to fetch client' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const body = await req.json()
    const client = await prisma.client.update({
      where: { id },
      data: {
        businessName: body.businessName,
        contactPerson: body.contactPerson,
        email: body.email,
        phone: body.phone,
        address: body.address || null,
        notes: body.notes || null,
        apiType: body.apiType,
        ownApiToken: body.ownApiToken || null,
        ownPhoneNumberId: body.ownPhoneNumberId || null,
        ownWabaId: body.ownWabaId || null,
        ownerNumberId: body.ownerNumberId || null,
        monthlyLimit: body.monthlyLimit ? parseInt(body.monthlyLimit) : null,
        status: body.status,
      },
    })
    return NextResponse.json(client)
  } catch (error: unknown) {
    const err = error as { code?: string }
    if (err.code === 'P2025') return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ error: 'Failed to update client' }, { status: 500 })
  }
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    await prisma.client.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Failed to delete client' }, { status: 500 })
  }
}
