import { formatNepalPhone } from './utils'

// ─────────────────────────────────────────
// API CONFIG SELECTOR
// ─────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getApiConfig(client: any) {
  if (client.apiType === 'OWN') {
    return {
      token: client.ownApiToken as string,
      phoneNumberId: client.ownPhoneNumberId as string,
      wabaId: client.ownWabaId as string,
    }
  }
  return {
    token: client.ownerNumber?.apiToken as string,
    phoneNumberId: client.ownerNumber?.phoneNumberId as string,
    wabaId: client.ownerNumber?.wabaId as string,
  }
}

// ─────────────────────────────────────────
// SEND SINGLE TEMPLATE MESSAGE
// ─────────────────────────────────────────
export async function sendTemplateMessage({
  to,
  templateName,
  language = 'en',
  variables,
  apiToken,
  phoneNumberId,
}: {
  to: string
  templateName: string
  language?: string
  variables: string[]
  apiToken: string
  phoneNumberId: string
}) {
  const phone = formatNepalPhone(to)

  const body: Record<string, unknown> = {
    messaging_product: 'whatsapp',
    to: phone,
    type: 'template',
    template: {
      name: templateName,
      language: { code: language },
      components:
        variables.length > 0
          ? [
              {
                type: 'body',
                parameters: variables.map((v) => ({ type: 'text', text: String(v) })),
              },
            ]
          : [],
    },
  }

  const response = await fetch(
    `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    }
  )
  return response.json()
}

// ─────────────────────────────────────────
// SUBMIT TEMPLATE TO META
// ─────────────────────────────────────────
export async function submitTemplateToMeta(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  template: any,
  apiToken: string,
  wabaId: string
) {
  const components: Record<string, unknown>[] = []

  if (template.headerType && template.headerType !== 'NONE') {
    const header: Record<string, unknown> = {
      type: 'HEADER',
      format: template.headerType,
    }
    if (template.headerType === 'TEXT') {
      header.text = template.headerContent
    }
    components.push(header)
  }

  components.push({ type: 'BODY', text: template.bodyText })

  if (template.footerText) {
    components.push({ type: 'FOOTER', text: template.footerText })
  }

  if (template.buttons && Array.isArray(template.buttons) && template.buttons.length > 0) {
    components.push({ type: 'BUTTONS', buttons: template.buttons })
  }

  const response = await fetch(
    `https://graph.facebook.com/v18.0/${wabaId}/message_templates`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: template.name,
        category: template.category,
        language: template.language,
        components,
      }),
    }
  )
  return response.json()
}

// ─────────────────────────────────────────
// SYNC TEMPLATE STATUS FROM META
// ─────────────────────────────────────────
export async function syncTemplateStatus(
  templateName: string,
  apiToken: string,
  wabaId: string
) {
  const response = await fetch(
    `https://graph.facebook.com/v18.0/${wabaId}/message_templates?name=${templateName}&fields=name,status,rejected_reason`,
    {
      headers: { Authorization: `Bearer ${apiToken}` },
    }
  )
  const data = await response.json()
  return data.data?.[0] || null
}

// ─────────────────────────────────────────
// SEND BULK MESSAGES (fire and forget)
// ─────────────────────────────────────────
export async function sendBulkMessages(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  campaign: any,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  contacts: any[],
  mapping: Record<string, string>,
  apiConfig: { token: string; phoneNumberId: string; wabaId: string }
) {
  const { prisma } = await import('./prisma')

  for (const contact of contacts) {
    try {
      const variables = Object.keys(mapping)
        .sort((a, b) => Number(a) - Number(b))
        .map((key) => String(contact[mapping[key]] || ''))

      const result = await sendTemplateMessage({
        to: contact.phone,
        templateName: campaign.template.name,
        language: campaign.template.language,
        variables,
        apiToken: apiConfig.token,
        phoneNumberId: apiConfig.phoneNumberId,
      })

      const waMessageId = result.messages?.[0]?.id

      await prisma.message.create({
        data: {
          campaignId: campaign.id,
          contactName: contact.name,
          phone: contact.phone,
          waMessageId: waMessageId || null,
          status: waMessageId ? 'SENT' : 'FAILED',
          errorMessage: result.error?.message || null,
          sentAt: waMessageId ? new Date() : null,
          finalMessage: campaign.template.bodyText,
        },
      })

      await prisma.campaign.update({
        where: { id: campaign.id },
        data: {
          sent: waMessageId ? { increment: 1 } : undefined,
          failed: !waMessageId ? { increment: 1 } : undefined,
        },
      })
    } catch (error: unknown) {
      const err = error as Error
      await prisma.message.create({
        data: {
          campaignId: campaign.id,
          contactName: contact.name,
          phone: contact.phone,
          status: 'FAILED',
          errorMessage: err.message,
          finalMessage: '',
        },
      })
      await prisma.campaign.update({
        where: { id: campaign.id },
        data: { failed: { increment: 1 } },
      })
    }

    // Rate limit: ~1 msg/sec (safe for Meta API)
    await new Promise((r) => setTimeout(r, 1100))
  }

  await prisma.campaign.update({
    where: { id: campaign.id },
    data: { status: 'COMPLETED', completedAt: new Date() },
  })
}
