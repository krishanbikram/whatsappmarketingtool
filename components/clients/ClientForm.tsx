'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { slugifyTemplateName } from '@/lib/utils'
import { Loader2, Building2, Phone, Mail, MapPin, Key, Hash, Globe } from 'lucide-react'

interface OwnerNumber {
  id: string
  label: string
  phoneNumber: string
}

interface ClientFormProps {
  initialData?: {
    id: string
    businessName: string
    contactPerson: string
    email: string
    phone: string
    address?: string | null
    notes?: string | null
    apiType: 'OWNER' | 'OWN'
    ownApiToken?: string | null
    ownPhoneNumberId?: string | null
    ownWabaId?: string | null
    ownerNumberId?: string | null
    monthlyLimit?: number | null
    status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED'
  }
}

export default function ClientForm({ initialData }: ClientFormProps) {
  const router = useRouter()
  const isEdit = !!initialData
  const [loading, setLoading] = useState(false)
  const [ownerNumbers, setOwnerNumbers] = useState<OwnerNumber[]>([])

  const [form, setForm] = useState({
    businessName: initialData?.businessName || '',
    contactPerson: initialData?.contactPerson || '',
    email: initialData?.email || '',
    phone: initialData?.phone || '',
    address: initialData?.address || '',
    notes: initialData?.notes || '',
    apiType: initialData?.apiType || 'OWNER' as 'OWNER' | 'OWN',
    ownApiToken: initialData?.ownApiToken || '',
    ownPhoneNumberId: initialData?.ownPhoneNumberId || '',
    ownWabaId: initialData?.ownWabaId || '',
    ownerNumberId: initialData?.ownerNumberId || '',
    monthlyLimit: initialData?.monthlyLimit?.toString() || '',
    status: initialData?.status || 'ACTIVE' as 'ACTIVE' | 'INACTIVE' | 'SUSPENDED',
  })

  useEffect(() => {
    fetch('/api/settings/owner-numbers').then(r => r.json()).then(setOwnerNumbers).catch(() => {})
  }, [])

  function set(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    try {
      const url = isEdit ? `/api/clients/${initialData!.id}` : '/api/clients'
      const method = isEdit ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error || 'Something went wrong')
        return
      }

      toast.success(isEdit ? 'Client updated!' : 'Client created!')
      router.push('/dashboard/clients')
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-3xl">
      {/* Basic Info */}
      <div className="card space-y-5">
        <h3 className="text-base font-semibold text-white flex items-center gap-2">
          <Building2 size={18} className="text-emerald-400" /> Basic Information
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="form-group">
            <label className="form-label">Business Name *</label>
            <input placeholder="Sharma Store" value={form.businessName} onChange={e => set('businessName', e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Contact Person *</label>
            <input placeholder="Ram Sharma" value={form.contactPerson} onChange={e => set('contactPerson', e.target.value)} required />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="form-group">
            <label className="form-label">
              <span className="flex items-center gap-1"><Mail size={12} /> Email *</span>
            </label>
            <input type="email" placeholder="client@business.com" value={form.email} onChange={e => set('email', e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">
              <span className="flex items-center gap-1"><Phone size={12} /> Phone *</span>
            </label>
            <input placeholder="9841234567" value={form.phone} onChange={e => set('phone', e.target.value)} required />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">
            <span className="flex items-center gap-1"><MapPin size={12} /> Address (optional)</span>
          </label>
          <textarea rows={2} placeholder="Thamel, Kathmandu" value={form.address} onChange={e => set('address', e.target.value)} />
        </div>

        <div className="form-group">
          <label className="form-label">Internal Notes (optional)</label>
          <textarea rows={2} placeholder="Any internal notes about this client..." value={form.notes} onChange={e => set('notes', e.target.value)} />
        </div>
      </div>

      {/* API Config */}
      <div className="card space-y-5">
        <h3 className="text-base font-semibold text-white flex items-center gap-2">
          <Key size={18} className="text-emerald-400" /> API Configuration
        </h3>

        <div className="flex gap-3">
          {(['OWNER', 'OWN'] as const).map(type => (
            <button
              key={type}
              type="button"
              onClick={() => set('apiType', type)}
              className="flex-1 py-3 px-4 rounded-xl border text-sm font-medium transition-all"
              style={{
                background: form.apiType === type ? 'rgba(37,211,102,0.1)' : '#27272a',
                borderColor: form.apiType === type ? '#25d366' : '#3f3f46',
                color: form.apiType === type ? '#25d366' : '#a1a1aa',
                cursor: 'pointer',
              }}
            >
              {type === 'OWNER' ? '🏢 Use My (Owner\'s) API' : '📱 Client Has Own API'}
            </button>
          ))}
        </div>

        {form.apiType === 'OWNER' ? (
          <div className="form-group">
            <label className="form-label">Select Owner Number</label>
            <select value={form.ownerNumberId} onChange={e => set('ownerNumberId', e.target.value)}>
              <option value="">— Select a number —</option>
              {ownerNumbers.map(n => (
                <option key={n.id} value={n.id}>{n.label} ({n.phoneNumber})</option>
              ))}
            </select>
            {ownerNumbers.length === 0 && (
              <p className="form-hint">No owner numbers configured. <a href="/dashboard/settings" className="text-emerald-400">Add one in Settings →</a></p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="form-group">
              <label className="form-label"><span className="flex items-center gap-1"><Key size={12} /> API Token</span></label>
              <input type="password" placeholder="EAAxxxx..." value={form.ownApiToken} onChange={e => set('ownApiToken', e.target.value)} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="form-group">
                <label className="form-label"><span className="flex items-center gap-1"><Hash size={12} /> Phone Number ID</span></label>
                <input placeholder="1234567890" value={form.ownPhoneNumberId} onChange={e => set('ownPhoneNumberId', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label"><span className="flex items-center gap-1"><Globe size={12} /> WABA ID</span></label>
                <input placeholder="0987654321" value={form.ownWabaId} onChange={e => set('ownWabaId', e.target.value)} />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Limits & Status */}
      <div className="card space-y-5">
        <h3 className="text-base font-semibold text-white">Limits & Status</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="form-group">
            <label className="form-label">Monthly Message Limit</label>
            <input type="number" placeholder="Leave empty = unlimited" value={form.monthlyLimit} onChange={e => set('monthlyLimit', e.target.value)} min="0" />
            <p className="form-hint">Leave empty for unlimited messages</p>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select value={form.status} onChange={e => set('status', e.target.value as 'ACTIVE' | 'INACTIVE' | 'SUSPENDED')}>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>
        </div>
      </div>

      {/* Submit */}
      <div className="flex gap-3">
        <button type="button" onClick={() => router.back()} className="btn btn-secondary">
          Cancel
        </button>
        <button type="submit" disabled={loading} className="btn btn-primary">
          {loading ? <><Loader2 size={16} className="animate-spin" /> Saving...</> : isEdit ? 'Update Client' : 'Create Client'}
        </button>
      </div>
    </form>
  )
}
