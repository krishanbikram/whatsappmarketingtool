import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { submitTemplateToMeta } from '@/lib/whatsapp'
import { slugifyTemplateName } from '@/lib/utils'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const clientId = searchParams.get('clientId')
  const approvedOnly = searchParams.get('approved') === 'true'

  try {
    const templates = await prisma.template.findMany({
      where: {
        ...(clientId ? { clientId } : {}),
        ...(approvedOnly ? { status: 'APPROVED' } : {}),
      },
      include: { client: true },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(templates)
  } catch {
    return NextResponse.json({ error: 'Failed to fetch templates' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const name = slugifyTemplateName(body.displayName)

    const template = await prisma.template.create({
      data: {
        name,
        displayName: body.displayName,
        category: body.category,
        language: body.language || 'en',
        headerType: body.headerType || null,
        headerContent: body.headerContent || null,
        bodyText: body.bodyText,
        footerText: body.footerText || null,
        variableCount: body.variableCount || 0,
        variableLabels: body.variableLabels || null,
        buttons: body.buttons || null,
        clientId: body.clientId,
        status: 'PENDING',
      },
      include: { client: { include: { ownerNumber: true } } },
    })

    // Submit to Meta if requested
    if (body.submitToMeta) {
      const apiToken = template.client.apiType === 'OWN'
        ? template.client.ownApiToken!
        : template.client.ownerNumber?.apiToken!
      const wabaId = template.client.apiType === 'OWN'
        ? template.client.ownWabaId!
        : template.client.ownerNumber?.wabaId!

      if (apiToken && wabaId) {
        const metaResult = await submitTemplateToMeta(template, apiToken, wabaId)

        await prisma.template.update({
          where: { id: template.id },
          data: {
            metaTemplateId: metaResult.id || null,
            submittedAt: new Date(),
            status: metaResult.error ? 'PENDING' : 'PENDING',
          },
        })
      }
    }

    return NextResponse.json(template, { status: 201 })
  } catch (error: unknown) {
    const err = error as { code?: string }
    if (err.code === 'P2002') return NextResponse.json({ error: 'Template name already exists for this client' }, { status: 409 })
    console.error(error)
    return NextResponse.json({ error: 'Failed to create template' }, { status: 500 })
  }
}
