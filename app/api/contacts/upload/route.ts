import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { formatNepalPhone } from '@/lib/utils'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { groupId, contacts } = body as {
      groupId: string
      contacts: Array<{ name: string; phone: string; var1?: string; var2?: string; var3?: string; email?: string }>
    }

    if (!groupId || !Array.isArray(contacts)) {
      return NextResponse.json({ error: 'groupId and contacts array required' }, { status: 400 })
    }

    let imported = 0
    let skipped = 0
    const errors: string[] = []

    for (const row of contacts) {
      if (!row.name || !row.phone) {
        errors.push(`Row missing name or phone: ${JSON.stringify(row)}`)
        skipped++
        continue
      }

      const phone = formatNepalPhone(String(row.phone))

      // Basic Nepal phone validation (should be 12 digits starting with 977)
      if (phone.length < 11 || phone.length > 13) {
        errors.push(`Invalid phone: ${row.phone}`)
        skipped++
        continue
      }

      try {
        await prisma.contact.create({
          data: {
            name: String(row.name),
            phone,
            email: row.email ? String(row.email) : null,
            var1: row.var1 ? String(row.var1) : null,
            var2: row.var2 ? String(row.var2) : null,
            var3: row.var3 ? String(row.var3) : null,
            groupId,
            addedVia: 'CSV',
          },
        })
        imported++
      } catch (e: unknown) {
        const err = e as { code?: string }
        if (err.code === 'P2002') {
          skipped++ // Duplicate
        } else {
          errors.push(`Failed to insert ${row.name}: ${(e as Error).message}`)
          skipped++
        }
      }
    }

    return NextResponse.json({ imported, skipped, errors: errors.slice(0, 10) })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 })
  }
}
