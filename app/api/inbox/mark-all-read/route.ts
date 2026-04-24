import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST() {
  try {
    await prisma.inboxMessage.updateMany({
      where: { isRead: false },
      data:  { isRead: true, status: 'READ' },
    })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('POST /api/inbox/mark-all-read error:', error)
    return NextResponse.json({ error: 'Failed to mark all as read' }, { status: 500 })
  }
}
