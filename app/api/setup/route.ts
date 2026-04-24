import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(req: NextRequest) {
  const { id, name, email } = await req.json()
  const profile = await prisma.profile.upsert({
    where: { id },
    update: { name, email },
    create: { id, name, email, role: 'SUPER_ADMIN' },
  })
  return NextResponse.json(profile)
}
