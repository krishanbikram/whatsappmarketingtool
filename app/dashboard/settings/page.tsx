'use client'

import { useState, useEffect } from 'react'
import Header from '@/components/layout/Header'
import { toast } from 'sonner'
import { Plus, Trash2, Loader2, Phone, Key, Hash, Globe, CheckCircle2 } from 'lucide-react'

interface OwnerNumber {
  id: string; label: string; phoneNumber: string
  phoneNumberId: string; apiToken: string; wabaId: string; isActive: boolean
}

export default function SettingsPage() {
  const [numbers, setNumbers] = useState<OwnerNumber[]>([])
  const [loading, setLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ label: '', phoneNumber: '', phoneNumberId: '', apiToken: '', wabaId: '' })

  const webhookUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/api/whatsapp/webhook`
    : '/api/whatsapp/webhook'

  function fetchNumbers() {
    fetch('/api/settings/owner-numbers').then(r => r.json()).then(setNumbers).catch(() => {})
  }

  useEffect(() => { fetchNumbers() }, [])

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch('/api/settings/owner-numbers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (res.ok) {
        toast.success('WhatsApp number added!')
        setForm({ label: '', phoneNumber: '', phoneNumberId: '', apiToken: '', wabaId: '' })
        setShowForm(false)
        fetchNumbers()
      } else {
        const d = await res.json()
        toast.error(d.error)
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(id: string, label: string) {
    if (!confirm(`Delete "${label}"?`)) return
    await fetch(`/api/settings/owner-numbers?id=${id}`, { method: 'DELETE' })
    toast.success('Number removed')
    fetchNumbers()
  }

  return (
    <div className="animate-fade-in">
      <Header title="Settings" subtitle="Manage WhatsApp numbers and app configuration" />
      <div className="p-6 space-y-8 max-w-3xl">

        {/* Webhook Info */}
        <div className="card" style={{ borderColor: '#25d36640' }}>
          <h3 className="text-sm font-semibold text-emerald-400 mb-3">🌐 Webhook URL (set this in Meta Dashboard)</h3>
          <div className="flex gap-2 items-center">
            <code className="flex-1 text-xs p-3 rounded-lg font-mono" style={{ background: '#27272a', color: '#a1a1aa' }}>
              {webhookUrl}
            </code>
            <button
              className="btn btn-secondary"
              style={{ whiteSpace: 'nowrap', padding: '8px 12px' }}
              onClick={() => { navigator.clipboard.writeText(webhookUrl); toast.success('Copied!') }}
            >
              Copy
            </button>
          </div>
          <p className="text-zinc-600 text-xs mt-2">
            Set this URL in Meta Developer Dashboard → WhatsApp → Configuration → Webhook.
            Verify Token: <code className="text-emerald-400">WEBHOOK_VERIFY_TOKEN</code> from .env.local
          </p>
        </div>

        {/* Owner Numbers */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-white">📱 Owner WhatsApp Numbers</h2>
              <p className="text-zinc-500 text-sm">Numbers you use to send messages for clients</p>
            </div>
            <button onClick={() => setShowForm(!showForm)} className="btn btn-primary">
              <Plus size={16} /> Add Number
            </button>
          </div>

          {showForm && (
            <form onSubmit={handleAdd} className="card space-y-4 mb-4 animate-fade-in" style={{ borderColor: '#25d36640' }}>
              <h3 className="text-sm font-semibold text-white">Add New WhatsApp Number</h3>
              <div className="form-group">
                <label className="form-label">Label *</label>
                <input placeholder='e.g. "Sales Number" or "Marketing Number"' value={form.label} onChange={e => setForm(p => ({ ...p, label: e.target.value }))} required />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label"><span className="flex items-center gap-1"><Phone size={12} /> Phone Number</span></label>
                  <input placeholder="+9779841234567" value={form.phoneNumber} onChange={e => setForm(p => ({ ...p, phoneNumber: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label"><span className="flex items-center gap-1"><Hash size={12} /> Phone Number ID</span></label>
                  <input placeholder="From Meta Dashboard" value={form.phoneNumberId} onChange={e => setForm(p => ({ ...p, phoneNumberId: e.target.value }))} required />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label"><span className="flex items-center gap-1"><Key size={12} /> API Token</span></label>
                <input type="password" placeholder="EAAxxxx..." value={form.apiToken} onChange={e => setForm(p => ({ ...p, apiToken: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label"><span className="flex items-center gap-1"><Globe size={12} /> WABA ID</span></label>
                <input placeholder="WhatsApp Business Account ID" value={form.wabaId} onChange={e => setForm(p => ({ ...p, wabaId: e.target.value }))} required />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowForm(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" disabled={loading} className="btn btn-primary">
                  {loading ? <><Loader2 size={14} className="animate-spin" /> Adding...</> : 'Add Number'}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {numbers.length === 0 ? (
              <div className="card text-center py-8 text-zinc-500">
                No WhatsApp numbers added yet.
              </div>
            ) : numbers.map(n => (
              <div key={n.id} className="card flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(37,211,102,0.1)' }}>
                    <Phone size={18} className="text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-white font-medium">{n.label}</p>
                    <p className="text-zinc-400 text-sm font-mono">{n.phoneNumber}</p>
                    <p className="text-zinc-600 text-xs">Phone ID: {n.phoneNumberId}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-1 text-emerald-400 text-xs">
                    <CheckCircle2 size={12} /> Active
                  </span>
                  <button onClick={() => handleDelete(n.id, n.label)} className="btn btn-ghost" style={{ padding: '6px', color: '#ef4444' }}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  )
}
