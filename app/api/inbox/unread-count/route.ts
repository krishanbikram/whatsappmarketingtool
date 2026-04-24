import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const count = await prisma.inboxMessage.count({ where: { isRead: false } })
    return NextResponse.json({ count })
  } catch (error) {
    console.error('GET /api/inbox/unread-count error:', error)
    return NextResponse.json({ count: 0 })
  }
}
