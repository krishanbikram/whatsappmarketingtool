import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await req.json()

    const data: Record<string, unknown> = {}
    if (body.isRead     !== undefined) data.isRead     = body.isRead
    if (body.isStarred  !== undefined) data.isStarred  = body.isStarred
    if (body.status     !== undefined) data.status     = body.status
    if (body.notes      !== undefined) data.notes      = body.notes
    if (body.calledAt   !== undefined) data.calledAt   = body.calledAt ? new Date(body.calledAt) : null

    const updated = await prisma.inboxMessage.update({ where: { id }, data })
    return NextResponse.json(updated)
  } catch (error) {
    console.error('PATCH /api/inbox/[id] error:', error)
    return NextResponse.json({ error: 'Failed to update message' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await prisma.inboxMessage.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/inbox/[id] error:', error)
    return NextResponse.json({ error: 'Failed to delete message' }, { status: 500 })
  }
}
