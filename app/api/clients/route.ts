import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createSupabaseServerClient } from '@/lib/supabase-server'

export async function GET() {
  try {
    const clients = await prisma.client.findMany({
      orderBy: { createdAt: 'desc' },
      include: { ownerNumber: true, _count: { select: { contactGroups: true, campaigns: true } } },
    })
    return NextResponse.json(clients)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to fetch clients' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Ensure profile exists
    await prisma.profile.upsert({
      where: { id: user.id },
      update: {},
      create: { id: user.id, name: user.email?.split('@')[0] || 'Admin', email: user.email!, role: 'SUPER_ADMIN' },
    })

    const body = await req.json()
    const client = await prisma.client.create({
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
        status: body.status || 'ACTIVE',
        profileId: user.id,
      },
    })
    return NextResponse.json(client, { status: 201 })
  } catch (error: unknown) {
    const err = error as { code?: string; message?: string }
    if (err.code === 'P2002') return NextResponse.json({ error: 'Email already exists' }, { status: 409 })
    console.error(error)
    return NextResponse.json({ error: 'Failed to create client' }, { status: 500 })
  }
}
