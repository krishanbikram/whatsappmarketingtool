'use client'

import { useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { toast } from 'sonner'
import { formatNepalPhone } from '@/lib/utils'
import { Loader2, UserPlus, Phone, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export default function AddContactToGroupPage() {
  const router = useRouter()
  const params = useParams()
  const groupId = params.groupId as string

  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', email: '', var1: '', var2: '', var3: '' })

  function set(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch('/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, phone: formatNepalPhone(form.phone), groupId }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error); return }
      toast.success('Contact added!')
      setForm({ name: '', phone: '', email: '', var1: '', var2: '', var3: '' })
    } finally {
      setLoading(false)
    }
  }

  const phonePreview = form.phone ? formatNepalPhone(form.phone) : ''

  return (
    <div className="animate-fade-in">
      <div style={{ borderBottom: '1px solid #27272a', background: '#0d0d0f' }} className="px-6 py-4">
        <h1 className="text-lg font-semibold text-white">Add Contact to Group</h1>
      </div>
      <div className="p-6 max-w-2xl">
        <Link href={`/dashboard/contacts/${groupId}`} className="btn btn-ghost mb-6" style={{ gap: '6px' }}>
          <ArrowLeft size={14} /> Back to Group
        </Link>

        <form onSubmit={handleSubmit} className="card space-y-4">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <UserPlus size={16} className="text-emerald-400" /> Contact Details
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input placeholder="John Doe" value={form.name} onChange={e => set('name', e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label"><span className="flex items-center gap-1"><Phone size={12} /> Phone *</span></label>
              <input placeholder="9841234567" value={form.phone} onChange={e => set('phone', e.target.value)} required />
              {phonePreview && <p className="form-hint">Saved as: <span className="text-emerald-400">{phonePreview}</span></p>}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email (optional)</label>
            <input type="email" placeholder="john@email.com" value={form.email} onChange={e => set('email', e.target.value)} />
          </div>

          <div className="grid grid-cols-3 gap-3">
            {['var1', 'var2', 'var3'].map((f, i) => (
              <div key={f} className="form-group">
                <label className="form-label">Custom Field {i + 1}</label>
                <input placeholder={i === 0 ? 'e.g. City' : i === 1 ? 'e.g. Tier' : 'e.g. Discount'} value={form[f as 'var1' | 'var2' | 'var3']} onChange={e => set(f, e.target.value)} />
              </div>
            ))}
          </div>

          <div className="flex gap-3">
            <button type="button" onClick={() => router.back()} className="btn btn-secondary">Cancel</button>
            <button type="submit" disabled={loading} className="btn btn-primary">
              {loading ? <><Loader2 size={16} className="animate-spin" /> Adding...</> : 'Add Contact'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
