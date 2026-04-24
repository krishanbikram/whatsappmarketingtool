import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const clientId    = searchParams.get('clientId') || undefined
    const status      = searchParams.get('status') || undefined
    const unreadOnly  = searchParams.get('unreadOnly') === 'true'
    const isStarred   = searchParams.get('isStarred') === 'true'
    const page        = Math.max(1, parseInt(searchParams.get('page') || '1'))
    const pageSize    = 20
    const skip        = (page - 1) * pageSize

    const where: Record<string, unknown> = {}
    if (clientId)   where.clientId = clientId
    if (status)     where.status   = status
    if (unreadOnly) where.isRead   = false
    if (isStarred)  where.isStarred = true

    const [messages, total, unreadCount] = await Promise.all([
      prisma.inboxMessage.findMany({
        where,
        orderBy: { receivedAt: 'desc' },
        skip,
        take: pageSize,
        include: {
          campaign: { select: { id: true, name: true } },
          client:   { select: { id: true, businessName: true } },
        },
      }),
      prisma.inboxMessage.count({ where }),
      prisma.inboxMessage.count({ where: { isRead: false } }),
    ])

    return NextResponse.json({ messages, total, unreadCount, page, pageSize })
  } catch (error) {
    console.error('GET /api/inbox error:', error)
    return NextResponse.json({ error: 'Failed to fetch inbox' }, { status: 500 })
  }
}
