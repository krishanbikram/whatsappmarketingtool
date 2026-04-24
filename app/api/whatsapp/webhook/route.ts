import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// Meta sends delivery updates AND incoming messages here
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const value = body.entry?.[0]?.changes?.[0]?.value

    // ─── EXISTING: Delivery status updates ───────────────────────────────────
    const statuses = value?.statuses
    if (statuses) {
      for (const status of statuses) {
        const { id: waMessageId, status: msgStatus } = status

        if (msgStatus === 'delivered') {
          const msg = await prisma.message.findFirst({ where: { waMessageId } })
          if (msg) {
            await prisma.message.update({ where: { id: msg.id }, data: { status: 'DELIVERED', deliveredAt: new Date() } })
            await prisma.campaign.update({ where: { id: msg.campaignId }, data: { delivered: { increment: 1 } } })
          }
        } else if (msgStatus === 'read') {
          const msg = await prisma.message.findFirst({ where: { waMessageId } })
          if (msg) {
            await prisma.message.update({ where: { id: msg.id }, data: { status: 'READ', readAt: new Date() } })
            await prisma.campaign.update({ where: { id: msg.campaignId }, data: { read: { increment: 1 } } })
          }
        } else if (msgStatus === 'failed') {
          await prisma.message.updateMany({ where: { waMessageId }, data: { status: 'FAILED' } })
        }
      }
    }

    // ─── NEW: Incoming reply messages from contacts ───────────────────────────
    const messages = value?.messages
    if (messages) {
      for (const msg of messages) {
        try {
          const waMessageId: string = msg.id
          const fromPhone: string = msg.from
          const msgType: string = msg.type || 'text'
          const phoneNumberId: string = value?.metadata?.phone_number_id || ''

          // Determine message text based on type
          let messageText = ''
          let mediaUrl: string | undefined
          if (msgType === 'text') {
            messageText = msg.text?.body || ''
          } else if (msgType === 'image') {
            messageText = '[Image received]'
            mediaUrl = msg.image?.id
          } else if (msgType === 'audio') {
            messageText = '[Voice message received]'
          } else if (msgType === 'video') {
            messageText = '[Video received]'
          } else if (msgType === 'document') {
            messageText = '[Document received]'
          } else {
            messageText = `[${msgType} received]`
          }

          // Avoid duplicate saves
          const existing = await prisma.inboxMessage.findUnique({ where: { waMessageId } })
          if (existing) continue

          // Look up contact by phone to get name & clientId
          const contact = await prisma.contact.findFirst({
            where: { phone: fromPhone },
            include: { group: { include: { client: true } } },
          })
          const fromName = contact?.name ?? null
          const clientId = contact?.group?.clientId ?? null

          // Identify client from the OwnerNumber that received the message
          let ownerClientId = clientId
          if (!ownerClientId && phoneNumberId) {
            const owner = await prisma.ownerNumber.findFirst({ where: { phoneNumberId } })
            if (owner) {
              // Find any client using this owner number
              const cl = await prisma.client.findFirst({ where: { ownerNumberId: owner.id } })
              ownerClientId = cl?.id ?? null
            }
          }

          // Find most recent campaign message sent to this phone to link reply
          const lastMsg = await prisma.message.findFirst({
            where: { phone: fromPhone },
            orderBy: { sentAt: 'desc' },
          })
          const campaignId = lastMsg?.campaignId ?? null

          await prisma.inboxMessage.create({
            data: {
              fromPhone,
              fromName,
              messageText,
              messageType: msgType,
              mediaUrl,
              waMessageId,
              clientId: ownerClientId,
              campaignId,
              receivedAt: new Date(parseInt(msg.timestamp) * 1000),
            },
          })
        } catch (innerErr) {
          console.error('Error saving inbox message:', innerErr)
        }
      }
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Webhook error:', error)
    return NextResponse.json({ success: true }) // Always return 200 to Meta
  }
}

// Meta verifies webhook with GET
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const mode = searchParams.get('hub.mode')
  const token = searchParams.get('hub.verify_token')
  const challenge = searchParams.get('hub.challenge')

  if (mode === 'subscribe' && token === process.env.WEBHOOK_VERIFY_TOKEN) {
    return new Response(challenge, { status: 200 })
  }
  return new Response('Forbidden', { status: 403 })
}
