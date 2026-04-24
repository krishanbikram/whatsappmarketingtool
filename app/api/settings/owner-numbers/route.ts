import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const numbers = await prisma.ownerNumber.findMany({ orderBy: { createdAt: 'desc' } })
  return NextResponse.json(numbers)
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const number = await prisma.ownerNumber.create({
    data: {
      label: body.label,
      phoneNumber: body.phoneNumber,
      phoneNumberId: body.phoneNumberId,
      apiToken: body.apiToken,
      wabaId: body.wabaId,
      isActive: true,
    },
  })
  return NextResponse.json(number, { status: 201 })
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
  await prisma.ownerNumber.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
