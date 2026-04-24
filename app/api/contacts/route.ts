import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { formatNepalPhone } from '@/lib/utils'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const groupId = searchParams.get('groupId')
  const clientId = searchParams.get('clientId')

  try {
    if (groupId) {
      const contacts = await prisma.contact.findMany({
        where: { groupId },
        orderBy: { createdAt: 'desc' },
      })
      return NextResponse.json(contacts)
    }

    if (clientId) {
      const groups = await prisma.contactGroup.findMany({
        where: { clientId },
        include: { _count: { select: { contacts: true } } },
        orderBy: { createdAt: 'desc' },
      })
      return NextResponse.json(groups)
    }

    const groups = await prisma.contactGroup.findMany({
      include: { client: true, _count: { select: { contacts: true } } },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(groups)
  } catch {
    return NextResponse.json({ error: 'Failed to fetch contacts' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // Create group if needed
    if (body.type === 'group') {
      const group = await prisma.contactGroup.create({
        data: { name: body.name, description: body.description, clientId: body.clientId },
      })
      return NextResponse.json(group, { status: 201 })
    }

    // Add single contact
    const phone = formatNepalPhone(body.phone)
    const contact = await prisma.contact.create({
      data: {
        name: body.name,
        phone,
        email: body.email || null,
        var1: body.var1 || null,
        var2: body.var2 || null,
        var3: body.var3 || null,
        groupId: body.groupId,
        addedVia: 'MANUAL',
      },
    })
    return NextResponse.json(contact, { status: 201 })
  } catch (error: unknown) {
    const err = error as { code?: string }
    if (err.code === 'P2002') return NextResponse.json({ error: 'Phone number already exists in this group' }, { status: 409 })
    return NextResponse.json({ error: 'Failed to create contact' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  const groupId = searchParams.get('groupId')

  try {
    if (groupId) {
      await prisma.contactGroup.delete({ where: { id: groupId } })
      return NextResponse.json({ success: true })
    }
    if (id) {
      await prisma.contact.delete({ where: { id } })
      return NextResponse.json({ success: true })
    }
    return NextResponse.json({ error: 'Missing id' }, { status: 400 })
  } catch {
    return NextResponse.json({ error: 'Failed to delete' }, { status: 500 })
  }
}
